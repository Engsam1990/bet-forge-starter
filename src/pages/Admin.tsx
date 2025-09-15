import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import BetLegsList from "@/components/BetLegsList";

export default function Admin() {
  const [form, setForm] = useState({
    sport: 'soccer',
    league: '',
    homeTeam: '',
    awayTeam: '',
    startsAt: ''
  });
  const [loading, setLoading] = useState(false);
  const [bets, setBets] = useState<any[]>([]);
  const [outcomes, setOutcomes] = useState<any[]>([]);
  const [settleLoading, setSettleLoading] = useState<string | null>(null);
  const [oddsLoading, setOddsLoading] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchPendingBets();
    fetchOutcomes();
  }, []);

  const fetchPendingBets = async () => {
    try {
      const { data, error } = await supabase
        .from('bets')
        .select(`
          id,
          user_id,
          stake,
          odds,
          potential_payout,
          status,
          created_at,
          users (email)
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBets(data || []);
    } catch (error: any) {
      console.error('Error fetching bets:', error);
    }
  };

  const fetchOutcomes = async () => {
    try {
      const { data, error } = await supabase
        .from('outcomes')
        .select(`
          id,
          label,
          odd,
          markets (
            label,
            games (
              home_team,
              away_team
            )
          )
        `)
        .order('odd', { ascending: true });

      if (error) throw error;
      setOutcomes(data || []);
    } catch (error: any) {
      console.error('Error fetching outcomes:', error);
    }
  };

  const settleBet = async (betId: string, isWin: boolean) => {
    setSettleLoading(betId);
    try {
      const idempotencyKey = `settle_${betId}_${Date.now()}`;
      const { data, error } = await supabase.rpc('settle_bet', {
        bet_id_param: betId,
        is_win: isWin,
        idempotency_key: idempotencyKey
      });

      if (error) throw error;

      toast({
        title: "Success!",
        description: `Bet ${isWin ? 'won' : 'lost'} - ${(data as any).status}`,
      });

      fetchPendingBets();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to settle bet",
        variant: "destructive"
      });
    } finally {
      setSettleLoading(null);
    }
  };

  const updateOdds = async (outcomeId: string, newOdd: number) => {
    setOddsLoading(outcomeId);
    try {
      const { data, error } = await supabase.rpc('update_outcome_odds', {
        outcome_id_param: outcomeId,
        new_odd: newOdd
      });

      if (error) throw error;

      toast({
        title: "Odds Updated!",
        description: `Updated from ${(data as any).old_odd} to ${(data as any).new_odd}`,
      });

      fetchOutcomes();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update odds",
        variant: "destructive"
      });
    } finally {
      setOddsLoading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.homeTeam || !form.awayTeam || !form.startsAt) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      // Insert game
      const { data: game, error: gameError } = await supabase
        .from('games')
        .insert({
          sport: form.sport,
          league: form.league || null,
          home_team: form.homeTeam,
          away_team: form.awayTeam,
          starts_at: new Date(form.startsAt).toISOString()
        })
        .select()
        .single();

      if (gameError) throw gameError;

      // Add default markets
      const { data: markets, error: marketError } = await supabase
        .from('markets')
        .insert([
          {
            game_id: game.id,
            key: 'match_winner',
            label: 'Match Winner'
          },
          {
            game_id: game.id,
            key: 'total',
            label: 'Total Points/Goals'
          }
        ])
        .select();

      if (marketError) throw marketError;

      // Add default outcomes for match winner
      const matchWinnerMarket = markets.find(m => m.key === 'match_winner');
      if (matchWinnerMarket) {
        await supabase
          .from('outcomes')
          .insert([
            {
              market_id: matchWinnerMarket.id,
              label: form.homeTeam,
              odd: 2.10
            },
            {
              market_id: matchWinnerMarket.id,
              label: 'Draw',
              odd: 3.20
            },
            {
              market_id: matchWinnerMarket.id,
              label: form.awayTeam,
              odd: 1.85
            }
          ]);
      }

      // Add default outcomes for total
      const totalMarket = markets.find(m => m.key === 'total');
      if (totalMarket) {
        await supabase
          .from('outcomes')
          .insert([
            {
              market_id: totalMarket.id,
              label: 'Over 2.5',
              odd: 1.75
            },
            {
              market_id: totalMarket.id,
              label: 'Under 2.5',
              odd: 2.05
            }
          ]);
      }

      toast({
        title: "Success!",
        description: "Game added successfully with default markets",
      });

      // Reset form
      setForm({
        sport: 'soccer',
        league: '',
        homeTeam: '',
        awayTeam: '',
        startsAt: ''
      });

    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add game",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Admin Panel</h1>
        <p className="text-muted-foreground">Manage games, bets, and odds</p>
      </div>

      <Tabs defaultValue="games" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="games">Games</TabsTrigger>
          <TabsTrigger value="bets">Pending Bets</TabsTrigger>
          <TabsTrigger value="odds">Odds Management</TabsTrigger>
        </TabsList>

        <TabsContent value="games">
          <Card>
            <CardHeader>
              <CardTitle>Add New Game</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Sport</label>
              <Select value={form.sport} onValueChange={(value) => setForm({ ...form, sport: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="soccer">Soccer</SelectItem>
                  <SelectItem value="basketball">Basketball</SelectItem>
                  <SelectItem value="football">American Football</SelectItem>
                  <SelectItem value="tennis">Tennis</SelectItem>
                  <SelectItem value="baseball">Baseball</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">League (Optional)</label>
              <Input
                value={form.league}
                onChange={(e) => setForm({ ...form, league: e.target.value })}
                placeholder="e.g., Premier League, NBA"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Home Team *</label>
              <Input
                value={form.homeTeam}
                onChange={(e) => setForm({ ...form, homeTeam: e.target.value })}
                placeholder="Enter home team name"
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium">Away Team *</label>
              <Input
                value={form.awayTeam}
                onChange={(e) => setForm({ ...form, awayTeam: e.target.value })}
                placeholder="Enter away team name"
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium">Start Time *</label>
              <Input
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                required
              />
            </div>

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "Adding Game..." : "Add Game"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bets">
          <Card>
            <CardHeader>
              <CardTitle>Pending Bets ({bets.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {bets.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No pending bets to settle
                  </p>
                ) : (
                  bets.map((bet) => (
                    <Card key={bet.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline">#{bet.id.slice(0, 8)}</Badge>
                              <Badge>{bet.users?.email}</Badge>
                            </div>
                            <div className="text-sm">
                              <div>Stake: <span className="font-medium">${bet.stake}</span></div>
                              <div>Odds: <span className="font-medium">{bet.odds.toFixed(3)}</span></div>
                              <div>Potential: <span className="font-medium text-primary">${bet.potential_payout}</span></div>
                            </div>
                            <div className="pt-2">
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm">View Selections</Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Bet Selections</DialogTitle>
                                  </DialogHeader>
                                  <BetLegsList betId={bet.id} />
                                </DialogContent>
                              </Dialog>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => settleBet(bet.id, true)}
                              disabled={settleLoading === bet.id}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              {settleLoading === bet.id ? "Settling..." : "Win"}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => settleBet(bet.id, false)}
                              disabled={settleLoading === bet.id}
                            >
                              {settleLoading === bet.id ? "Settling..." : "Lose"}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="odds">
          <Card>
            <CardHeader>
              <CardTitle>Odds Management ({outcomes.length} outcomes)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {outcomes.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No outcomes available
                  </p>
                ) : (
                  outcomes.map((outcome) => (
                    <Card key={outcome.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="font-medium">{outcome.label}</div>
                            <div className="text-sm text-muted-foreground">
                              {outcome.markets?.games?.home_team} vs {outcome.markets?.games?.away_team}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {outcome.markets?.label}
                            </div>
                            <div className="text-lg font-bold text-primary">
                              @{outcome.odd.toFixed(2)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              step="0.01"
                              min="1.01"
                              defaultValue={outcome.odd}
                              className="w-20"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  const newOdd = parseFloat((e.target as HTMLInputElement).value);
                                  if (newOdd && newOdd >= 1.01) {
                                    updateOdds(outcome.id, newOdd);
                                  }
                                }
                              }}
                            />
                            <Button
                              size="sm"
                              disabled={oddsLoading === outcome.id}
                              onClick={(e) => {
                                const input = (e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement);
                                const newOdd = parseFloat(input.value);
                                if (newOdd && newOdd >= 1.01) {
                                  updateOdds(outcome.id, newOdd);
                                }
                              }}
                            >
                              {oddsLoading === outcome.id ? "Updating..." : "Update"}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}