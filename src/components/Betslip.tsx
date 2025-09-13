import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface BetLeg {
  outcomeId: string;
  odd: number;
  label: string;
  marketLabel: string;
  gameInfo: string;
}

interface BetslipProps {
  legs: BetLeg[];
  onClearBets: () => void;
  userId?: string;
}

export default function Betslip({ legs, onClearBets, userId }: BetslipProps) {
  const [stake, setStake] = useState('10');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const combinedOdds = legs.reduce((acc, leg) => acc * leg.odd, 1);
  const potentialPayout = combinedOdds * parseFloat(stake || '0');

  const placeBet = async () => {
    if (legs.length === 0) {
      toast({
        title: "Error",
        description: "Pick at least one selection",
        variant: "destructive"
      });
      return;
    }

    if (!stake || parseFloat(stake) <= 0) {
      toast({
        title: "Error", 
        description: "Enter a valid stake amount",
        variant: "destructive"
      });
      return;
    }

    if (!userId) {
      toast({
        title: "Error",
        description: "Please sign in to place bets",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.rpc('place_bet', {
        user_id_param: userId,
        stake_param: parseFloat(stake),
        legs: legs.map(leg => ({ outcome_id: leg.outcomeId, odd: leg.odd }))
      });

      if (error) throw error;

      const result = data as { bet_id: string; new_balance: number; combined_odds: number; potential_payout: number; };

      toast({
        title: "Success!",
        description: `Bet placed! New balance: $${result.new_balance}`,
      });

      onClearBets();
      setStake('10');
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to place bet",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (legs.length === 0) {
    return (
      <Card className="w-80">
        <CardHeader>
          <CardTitle>Betslip</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No selections added</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-80">
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          Betslip
          <Button variant="ghost" size="sm" onClick={onClearBets}>
            Clear
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          {legs.map((leg, index) => (
            <div key={index} className="p-2 bg-muted rounded text-sm">
              <div className="font-medium">{leg.gameInfo}</div>
              <div className="text-muted-foreground">{leg.marketLabel}</div>
              <div className="flex justify-between">
                <span>{leg.label}</span>
                <span className="font-medium">{leg.odd.toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between">
            <span>Selections:</span>
            <span>{legs.length}</span>
          </div>
          <div className="flex justify-between">
            <span>Combined odds:</span>
            <span className="font-medium">{combinedOdds.toFixed(6)}</span>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Stake ($)</label>
          <Input
            type="number"
            value={stake}
            onChange={(e) => setStake(e.target.value)}
            placeholder="Enter stake"
            min="0"
            step="0.01"
          />
        </div>

        <div className="p-2 bg-primary/10 rounded">
          <div className="flex justify-between font-medium">
            <span>Potential Payout:</span>
            <span>${potentialPayout.toFixed(2)}</span>
          </div>
        </div>

        <Button 
          onClick={placeBet} 
          disabled={loading || legs.length === 0}
          className="w-full"
        >
          {loading ? "Placing Bet..." : "Place Bet"}
        </Button>
      </CardContent>
    </Card>
  );
}