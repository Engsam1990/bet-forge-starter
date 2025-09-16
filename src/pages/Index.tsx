import { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import Betslip from "../components/Betslip";
import ParlayCalc from "../components/ParlayCalc";
import AuthForm from "../components/AuthForm";
import UserProfile from "../components/UserProfile";
import BetHistory from "../components/BetHistory";
import AnonymousUserProfile from "../components/AnonymousUserProfile";
import OddsDisplay from "../components/OddsDisplay";
import { Link } from "react-router-dom";

interface BetLeg {
  outcomeId: string;
  odd: number;
  label: string;
  marketLabel: string;
  gameInfo: string;
}

interface Outcome {
  id: string;
  label: string;
  odd: number;
}

interface Market {
  id: string;
  key: string;
  label: string;
  outcomes: Outcome[];
}

interface Game {
  id: string;
  sport: string;
  league: string;
  home_team: string;
  away_team: string;
  starts_at: string;
  markets: Market[];
}

const Index = () => {
  const [games, setGames] = useState<Game[]>([]);
  const [selectedLegs, setSelectedLegs] = useState<BetLeg[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showBetHistory, setShowBetHistory] = useState(false);

  useEffect(() => {
    // Check for authenticated user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    initializeSportsData();
    
    // Set up realtime subscriptions
    const channel = supabase
      .channel('odds-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'outcomes'
        },
        (payload) => {
          // Update odds in real-time
          setGames(prevGames => 
            prevGames.map(game => ({
              ...game,
              markets: game.markets.map(market => ({
                ...market,
                outcomes: market.outcomes.map(outcome => 
                  outcome.id === payload.new.id 
                    ? { ...outcome, odd: payload.new.odd }
                    : outcome
                )
              }))
            }))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      subscription.unsubscribe();
    };
  }, []);

  const initializeSportsData = async () => {
    // First try to fetch existing games
    await fetchGames();
    
    // If no games found, fetch fresh data from API
    const { data: existingGames } = await supabase
      .from('games')
      .select('id')
      .gte('starts_at', new Date().toISOString())
      .limit(1);

    if (!existingGames || existingGames.length === 0) {
      console.log('No recent games found, fetching fresh data...');
      try {
        await supabase.functions.invoke('fetch-sports-data');
        // Fetch games again after API call
        setTimeout(() => fetchGames(), 2000);
      } catch (error) {
        console.error('Error fetching fresh sports data:', error);
        setLoading(false);
      }
    }
  };

  const fetchGames = async () => {
    try {
      const { data: gamesData, error } = await supabase
        .from('games')
        .select(`
          id,
          sport,
          league,
          home_team,
          away_team,
          starts_at,
          markets (
            id,
            key,
            label,
            outcomes (
              id,
              label,
              odd
            )
          )
        `)
        .gte('starts_at', new Date().toISOString())
        .order('starts_at', { ascending: true })
        .limit(20);

      if (error) throw error;
      setGames(gamesData || []);
    } catch (error) {
      console.error('Error fetching games:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleLeg = (outcome: Outcome, market: Market, game: Game) => {
    const legId = outcome.id;
    const exists = selectedLegs.find(leg => leg.outcomeId === legId);
    
    if (exists) {
      setSelectedLegs(selectedLegs.filter(leg => leg.outcomeId !== legId));
    } else {
      const newLeg: BetLeg = {
        outcomeId: outcome.id,
        odd: outcome.odd,
        label: outcome.label,
        marketLabel: market.label,
        gameInfo: `${game.home_team} vs ${game.away_team}`
      };
      setSelectedLegs([...selectedLegs, newLeg]);
    }
  };

  const clearBets = () => {
    setSelectedLegs([]);
  };

  const removeLeg = (outcomeId: string) => {
    setSelectedLegs(selectedLegs.filter(leg => leg.outcomeId !== outcomeId));
  };

  const isSelected = (outcomeId: string) => {
    return selectedLegs.some(leg => leg.outcomeId === outcomeId);
  };

  const handleAuthSuccess = () => {
    // Auth state will be updated via the auth listener
  };

  const handleSignOut = () => {
    setUser(null);
    setSelectedLegs([]);
    setShowBetHistory(false);
  };

  // Allow anonymous browsing - authentication only required for betting

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div>Loading games...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Live Sports Betting</h1>
          <div className="flex gap-2">
            <Button 
              onClick={() => supabase.functions.invoke('fetch-sports-data').then(() => setTimeout(fetchGames, 2000))}
              variant="outline"
              size="sm"
            >
              🔄 Refresh Data
            </Button>
            <Link to="/admin">
              <Button variant="outline" size="sm">Admin Panel</Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto p-4 flex gap-6">
        <main className="flex-1">
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-4">Upcoming Games</h2>
            
            {games.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <p className="text-muted-foreground">No upcoming games available</p>
                  <Link to="/admin">
                    <Button className="mt-4">Add Games</Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {games.map((game) => (
                  <Card key={game.id}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">
                            {game.home_team} vs {game.away_team}
                          </CardTitle>
                          <div className="flex gap-2 mt-2">
                            <Badge variant="secondary">{game.sport}</Badge>
                            {game.league && <Badge variant="outline">{game.league}</Badge>}
                          </div>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(game.starts_at).toLocaleString()}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {game.markets?.map((market) => (
                          <div key={market.id}>
                            <h4 className="font-medium mb-2">{market.label}</h4>
                            <div className="flex gap-2 flex-wrap">
                              {market.outcomes.map((outcome) => (
                                <Button
                                  key={outcome.id}
                                  variant={isSelected(outcome.id) ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => toggleLeg(outcome, market, game)}
                                  className="min-w-[80px]"
                                >
                                  <div className="text-center">
                                    <div className="text-xs">{outcome.label}</div>
                                    <OddsDisplay 
                                      initialOdd={outcome.odd} 
                                      outcomeId={outcome.id}
                                      className="text-xs"
                                    />
                                  </div>
                                </Button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </main>

        <aside className="w-80 space-y-4">
          {user ? (
            showBetHistory ? (
              <BetHistory 
                userId={user.id} 
                onBack={() => setShowBetHistory(false)} 
              />
            ) : (
              <UserProfile 
                userId={user.id} 
                onSignOut={handleSignOut}
                onShowBetHistory={() => setShowBetHistory(true)}
              />
            )
          ) : (
            <AnonymousUserProfile onAuthSuccess={handleAuthSuccess} />
          )}
          <Betslip legs={selectedLegs} onClearBets={clearBets} onRemoveLeg={removeLeg} userId={user?.id} />
          <ParlayCalc legs={selectedLegs} />
        </aside>
      </div>
    </div>
  );
};

export default Index;
