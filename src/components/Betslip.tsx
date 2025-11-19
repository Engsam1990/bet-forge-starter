import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { X, Trash2, AlertCircle, DollarSign } from "lucide-react";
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
  const [betType, setBetType] = useState<'single' | 'parlay' | 'system'>('parlay');
  const [loading, setLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const { toast } = useToast();
  
  const quickStakes = [10, 25, 50, 100];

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
      description: "The selection has been removed from your betslip.",
    });
  };

  return (
    <Card className="sticky top-4">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl">Betslip</CardTitle>
          {legs.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearBets}
              className="text-muted-foreground hover:text-foreground"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Clear All
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {legs.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground space-y-2">
            <AlertCircle className="h-12 w-12 mx-auto opacity-50" />
            <p className="font-medium">Your betslip is empty</p>
            <p className="text-sm">Click on odds to add selections</p>
          </div>
        ) : (
          <>
            {/* Bet Type Selection */}
            {legs.length > 1 && (
              <Tabs value={betType} onValueChange={(v) => setBetType(v as any)} className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="single" disabled>Single</TabsTrigger>
                  <TabsTrigger value="parlay">Parlay</TabsTrigger>
                  <TabsTrigger value="system" disabled>System</TabsTrigger>
                </TabsList>
              </Tabs>
            )}

            {/* Bet Legs */}
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
              {legs.map((leg) => (
                <div
                  key={leg.outcomeId}
                  className="bg-muted/50 p-3 rounded-lg relative group hover:bg-muted transition-colors"
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveLeg(leg.outcomeId)}
                    className="absolute top-2 right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-4 w-4" />
                  </Button>

                  <div className="pr-6 space-y-2">
                    <div className="text-xs text-muted-foreground font-medium">
                      {leg.gameInfo}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-xs text-muted-foreground">{leg.marketLabel}</span>
                        <span className="text-sm font-semibold">{leg.label}</span>
                      </div>
                      <Badge className="font-bold">@{leg.odd.toFixed(2)}</Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bet Summary */}
            <Separator />
            
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Selections:</span>
                <span className="font-medium">{legs.length}</span>
              </div>
              
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Combined Odds:</span>
                <Badge variant="outline" className="font-bold text-primary">
                  @{combinedOdds.toFixed(2)}
                </Badge>
              </div>

              <div className="space-y-2">
                <Label htmlFor="stake" className="text-base">Stake Amount</Label>
                
                {/* Quick Stake Buttons */}
                <div className="grid grid-cols-4 gap-2">
                  {quickStakes.map((amount) => (
                    <Button
                      key={amount}
                      variant={stake === amount.toString() ? "default" : "outline"}
                      size="sm"
                      onClick={() => setStake(amount.toString())}
                      className="text-xs"
                    >
                      ${amount}
                    </Button>
                  ))}
                </div>

                <Input
                  id="stake"
                  type="number"
                  placeholder="Enter custom amount"
                  value={stake}
                  onChange={(e) => setStake(e.target.value)}
                  min="0"
                  step="0.01"
                  className="text-base"
                />
              </div>

              {stake && parseFloat(stake) > 0 && (
                <div className="bg-success/10 border border-success/20 p-4 rounded-lg space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Stake:</span>
                    <span className="font-medium">${parseFloat(stake).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Potential Profit:</span>
                    <span className="font-semibold text-success">
                      +${(potentialPayout - parseFloat(stake)).toFixed(2)}
                    </span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between items-center">
                    <span className="text-base font-medium">Total Payout:</span>
                    <span className="text-2xl font-bold text-success flex items-center gap-1">
                      <DollarSign className="h-5 w-5" />
                      {potentialPayout.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              {/* Place Bet Button */}
              <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="w-full" 
                    size="lg"
                    disabled={!stake || stakeNumber <= 0 || loading}
                  >
                    {loading ? 'Placing Bet...' : 'Place Bet'}
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm Your Bet</DialogTitle>
                    <DialogDescription>
                      Review your bet details before confirming.
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Selections:</span>
                      <span className="font-medium">{legs.length} legs</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Combined Odds:</span>
                      <span className="font-bold">@{combinedOdds.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Stake:</span>
                      <span className="font-bold">${stakeNumber.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="font-semibold">Potential Payout:</span>
                      <span className="text-xl font-bold text-primary">
                        ${potentialPayout.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={placeBet} disabled={loading}>
                      {loading ? 'Processing...' : 'Confirm Bet'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {legs.length > 1 && (
                <p className="text-xs text-muted-foreground text-center">
                  💡 You've selected a {legs.length}-leg parlay bet. All selections must win.
                </p>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
