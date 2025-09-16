import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { X, Trash2 } from "lucide-react";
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
  onRemoveLeg: (outcomeId: string) => void;
  userId?: string;
}

export default function Betslip({ legs, onClearBets, onRemoveLeg, userId }: BetslipProps) {
  const [stake, setStake] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const { toast } = useToast();

  const combinedOdds = legs.reduce((acc, leg) => acc * leg.odd, 1);
  const stakeNumber = parseFloat(stake) || 0;
  const potentialPayout = combinedOdds * stakeNumber;

  const generateIdempotencyKey = () => {
    return `${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const placeBet = async () => {
    if (!userId) {
      toast({
        title: "Login Required",
        description: "Please login to place your bet. Your selections will be saved.",
        variant: "destructive",
      });
      return;
    }

    if (legs.length === 0) {
      toast({
        title: "No Selections",
        description: "Please add at least one selection to your betslip.",
        variant: "destructive",
      });
      return;
    }

    if (stakeNumber <= 0) {
      toast({
        title: "Invalid Stake",
        description: "Please enter a valid stake amount greater than 0.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setShowConfirmDialog(false);
    
    try {
      const idempotencyKey = generateIdempotencyKey();
      
      const { data, error } = await supabase.rpc('place_bet_v2', {
        user_id_param: userId,
        stake_param: stakeNumber,
        legs: legs.map(leg => ({
          outcomeId: leg.outcomeId,
          odd: leg.odd
        })),
        idempotency_key: idempotencyKey
      });

      if (error) {
        throw error;
      }

      const result = data as { success: boolean; message?: string; new_balance?: number; bet_id?: string };

      if (result.success) {
        toast({
          title: "Bet Placed Successfully!",
          description: result.message || `Your ${legs.length}-leg parlay has been placed. New balance: $${result.new_balance}`,
        });

        // Clear the betslip and stake
        onClearBets();
        setStake('');
      } else {
        throw new Error(result.message || 'Failed to place bet');
      }
    } catch (error: any) {
      let errorMessage = "An error occurred while placing your bet.";
      
      if (error.message.includes('Insufficient funds')) {
        errorMessage = "Insufficient funds. Please check your balance.";
      } else if (error.message.includes('Odds have changed')) {
        errorMessage = "Odds have changed since selection. Please refresh and try again.";
      } else if (error.message.includes('Outcome') && error.message.includes('not found')) {
        errorMessage = "One or more selections are no longer available.";
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: "Bet Placement Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveLeg = (outcomeId: string) => {
    onRemoveLeg(outcomeId);
    toast({
      title: "Selection Removed",
      description: "Selection has been removed from your betslip.",
    });
  };

  return (
    <Card className="w-80">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-base font-semibold">Betslip</CardTitle>
        {legs.length > 0 && (
          <Badge variant="secondary" className="text-xs">
            {legs.length} selection{legs.length === 1 ? '' : 's'}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {legs.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-muted-foreground mb-2">Your betslip is empty</div>
            <div className="text-sm text-muted-foreground">Click on odds to add selections</div>
          </div>
        ) : (
          <>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {legs.map((leg, index) => (
                <div key={`${leg.outcomeId}-${index}`} className="group p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{leg.label}</div>
                      <div className="text-xs text-muted-foreground truncate">{leg.marketLabel}</div>
                      <div className="text-xs text-muted-foreground truncate">{leg.gameInfo}</div>
                    </div>
                    <div className="flex items-center gap-2 ml-2">
                      <div className="text-sm font-bold text-primary">@{leg.odd.toFixed(2)}</div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0"
                        onClick={() => handleRemoveLeg(leg.outcomeId)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Total selections:</span>
                <span className="font-medium">{legs.length}</span>
              </div>
              
              <div className="flex justify-between text-sm">
                <span>Combined odds:</span>
                <span className="font-medium">{combinedOdds.toFixed(3)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Stake Amount ($)</label>
              <Input
                type="number"
                placeholder="0.00"
                value={stake}
                onChange={(e) => setStake(e.target.value)}
                min="0"
                step="0.01"
                className="text-right"
              />
            </div>

            {stakeNumber > 0 && (
              <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Potential payout:</span>
                  <span className="text-lg font-bold text-primary">
                    ${potentialPayout.toFixed(2)}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Potential profit: ${(potentialPayout - stakeNumber).toFixed(2)}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="w-full"
                    disabled={loading || legs.length === 0 || stakeNumber <= 0}
                  >
                    {loading ? "Placing Bet..." : `Place Bet - $${stakeNumber.toFixed(2)}`}
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Confirm Your Bet</DialogTitle>
                    <DialogDescription>
                      Please review your bet details before placing.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3">
                    <div className="text-sm">
                      <div className="font-medium">Selections: {legs.length}</div>
                      <div>Stake: ${stakeNumber.toFixed(2)}</div>
                      <div>Combined Odds: {combinedOdds.toFixed(3)}</div>
                      <div className="font-medium text-primary">Potential Payout: ${potentialPayout.toFixed(2)}</div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      By placing this bet, you agree that all selections must win for the bet to pay out.
                    </div>
                  </div>
                  <DialogFooter className="flex-col sm:flex-row gap-2">
                    <Button variant="outline" onClick={() => setShowConfirmDialog(false)} className="w-full sm:w-auto">
                      Cancel
                    </Button>
                    <Button onClick={placeBet} disabled={loading} className="w-full sm:w-auto">
                      {loading ? "Placing..." : "Confirm Bet"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              
              <Button 
                variant="outline" 
                onClick={onClearBets} 
                className="w-full"
                disabled={loading}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Clear All
              </Button>
            </div>

            {legs.length > 1 && (
              <div className="text-xs text-muted-foreground p-2 bg-muted/50 rounded">
                <strong>Parlay Bet:</strong> All selections must win for the bet to pay out. Higher risk, higher reward.
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}