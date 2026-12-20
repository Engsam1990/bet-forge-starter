import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import ParlayCalc from "../components/ParlayCalc";
import Betslip from "../components/Betslip";
import AuthForm from "../components/AuthForm";
import UserProfile from "../components/UserProfile";
import BetHistory from "../components/BetHistory";
import AnonymousUserProfile from "../components/AnonymousUserProfile";
import OddsDisplay from "../components/OddsDisplay";
import GameFilters from "../components/GameFilters";
import GamesGrid from "../components/GamesGrid";
import { getDemoGames } from "@/data/demoGames";
import { Link } from "react-router-dom";
import { format } from "date-fns";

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

export default function Index() {
  const [games, setGames] = useState<Game[]>([]);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedLegs, setSelectedLegs] = useState<BetLeg[]>([]);
  const [showBetHistory, setShowBetHistory] = useState(false);
  const [selectedSport, setSelectedSport] = useState('all');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchGames();
    
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Set up realtime subscriptions for odds updates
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
  }, [selectedSport, selectedDate]);

  const fetchGames = async () => {
    setLoading(true);
    try {
      // Check if there are any recent games (live or upcoming)
      const threeHoursAgo = new Date();
      threeHoursAgo.setHours(threeHoursAgo.getHours() - 3);
      
      const { data: recentGames } = await supabase
        .from('games')
        .select('id')
        .gte('starts_at', threeHoursAgo.toISOString())
        .limit(1);

      // If no recent games, try to fetch from API
      if (!recentGames || recentGames.length === 0) {
        console.log('No recent games found, fetching fresh data...');
        try {
          await supabase.functions.invoke('fetch-sports-data');
          // Wait a bit for the data to be processed
          await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (apiError) {
          console.log('API fetch failed, continuing with existing data:', apiError);
        }
      }

      // Build query based on filters - show live games (last 3 hours) and upcoming games
      const startTime = new Date();
      startTime.setHours(startTime.getHours() - 3);
      
      let query = supabase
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
        .gte('starts_at', startTime.toISOString())
        .order('starts_at', { ascending: true });

      // Apply sport filter
      if (selectedSport !== 'all') {
        query = query.eq('sport', selectedSport);
      }

      // Apply date filter - show games for the entire selected date
      if (selectedDate !== format(new Date(), 'yyyy-MM-dd')) {
        const startOfDay = new Date(selectedDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(selectedDate);
        endOfDay.setHours(23, 59, 59, 999);
        
        query = query
          .gte('starts_at', startOfDay.toISOString())
          .lte('starts_at', endOfDay.toISOString());
      }

      const { data: gamesData, error } = await query;

      if (error) throw error;

      if (gamesData && gamesData.length > 0) {
        setGames(gamesData as Game[]);
        setUsingDemoData(false);
      } else {
        setGames(getDemoGames(selectedSport, selectedDate) as Game[]);
        setUsingDemoData(true);
      }
    } catch (error) {
      console.error('Error fetching games:', error);
      setGames(getDemoGames(selectedSport, selectedDate) as Game[]);
      setUsingDemoData(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshData = async () => {
    setRefreshing(true);
    try {
      await supabase.functions.invoke('fetch-sports-data');
      // Wait a bit for the data to be processed
      await new Promise(resolve => setTimeout(resolve, 3000));
      await fetchGames();
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-primary/5">
        <div className="text-center animate-fade-in">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
          </div>
          <div className="text-2xl font-bold mb-2 primary-gradient bg-clip-text text-transparent">Loading games...</div>
          <div className="text-muted-foreground">Fetching the latest odds and matches from multiple providers</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Clean Header */}
      <header className="border-b bg-card sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-xl">🏆</span>
            </div>
            <div>
              <h1 className="text-xl font-bold">Elite Sports Betting</h1>
              <p className="text-xs text-muted-foreground">Live Odds & Markets</p>
            </div>
          </div>
          <Link to="/admin">
            <Button variant="ghost" size="sm">
              Admin
            </Button>
          </Link>
        </div>
      </header>

      {/* Filters */}
      <GameFilters
        selectedSport={selectedSport}
        selectedDate={selectedDate}
        onSportChange={setSelectedSport}
        onDateChange={setSelectedDate}
        onRefresh={handleRefreshData}
        gamesCount={games.length}
        isLoading={refreshing}
      />

      {/* Main Content */}
      <div className="container mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
          {/* Games Grid */}
          <main>
          {usingDemoData && (
            <div className="mb-4 flex items-start gap-3 rounded-lg border bg-muted/40 px-4 py-3 text-sm">
              <Badge variant="secondary" className="mt-0.5">Demo data</Badge>
              <p className="text-muted-foreground">
                Showing sample matches while live sports data is unavailable. Connect the
                sports-data function and seed Supabase to replace them.
              </p>
            </div>
          )}
          <GamesGrid
            games={games}
            selectedLegs={selectedLegs}
            onToggleLeg={toggleLeg}
            isSelected={isSelected}
            onRefresh={handleRefreshData}
            isRefreshing={refreshing}
          />
          </main>

          {/* Sidebar */}
          <aside className="space-y-4">
            <div className="sticky top-24 space-y-4">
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
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}