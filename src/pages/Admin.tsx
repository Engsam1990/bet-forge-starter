import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const [form, setForm] = useState({
    sport: 'soccer',
    league: '',
    homeTeam: '',
    awayTeam: '',
    startsAt: ''
  });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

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
    <div className="container mx-auto p-6 max-w-2xl">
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
    </div>
  );
}