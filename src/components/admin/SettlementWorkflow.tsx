import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, Clock, DollarSign } from 'lucide-react';
import BetLegsList from '../BetLegsList';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Bet {
  id: string;
  user_id: string;
  stake: number;
  odds: number;
  potential_payout: number;
  status: string;
  created_at: string;
  users: { email: string };
}

export default function SettlementWorkflow() {
  const [pendingBets, setPendingBets] = useState<Bet[]>([]);
  const [settlingBet, setSettlingBet] = useState<string | null>(null);
  const [selectedBet, setSelectedBet] = useState<Bet | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchPendingBets();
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
      setPendingBets(data || []);
    } catch (error) {
      console.error('Error fetching bets:', error);
    } finally {
      setLoading(false);
    }
  };

  const settleBet = async (betId: string, isWin: boolean) => {
    setSettlingBet(betId);
    try {
      const idempotencyKey = `settle_${betId}_${Date.now()}`;
      const { data, error } = await supabase.rpc('settle_bet', {
        bet_id_param: betId,
        is_win: isWin,
        idempotency_key: idempotencyKey
      });

      if (error) throw error;

      toast({
        title: "Bet Settled",
        description: `Bet marked as ${isWin ? 'WON' : 'LOST'}`,
      });

      fetchPendingBets();
      setSelectedBet(null);
    } catch (error: any) {
      toast({
        title: "Settlement Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSettlingBet(null);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading pending bets...</div>;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Settlement Workflow</span>
            <Badge variant="outline">
              <Clock className="h-3 w-3 mr-1" />
              {pendingBets.length} pending
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingBets.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CheckCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No pending bets to settle</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingBets.map((bet) => (
                <Card key={bet.id} className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary" className="text-xs">
                          {bet.users.email}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {new Date(bet.created_at).toLocaleString()}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Stake</p>
                          <p className="font-medium flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            {bet.stake.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Odds</p>
                          <p className="font-medium">@{bet.odds.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Potential Win</p>
                          <p className="font-medium text-success">
                            ${bet.potential_payout.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Bet Details</DialogTitle>
                            <DialogDescription>
                              Review bet selections before settling
                            </DialogDescription>
                          </DialogHeader>

                          <div className="py-4">
                            <BetLegsList betId={bet.id} />
                          </div>

                          <DialogFooter className="gap-2">
                            <Button
                              variant="outline"
                              onClick={() => settleBet(bet.id, false)}
                              disabled={settlingBet === bet.id}
                              className="gap-2"
                            >
                              <XCircle className="h-4 w-4" />
                              Mark Lost
                            </Button>
                            <Button
                              onClick={() => settleBet(bet.id, true)}
                              disabled={settlingBet === bet.id}
                              className="gap-2"
                            >
                              <CheckCircle className="h-4 w-4" />
                              Mark Won
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>

                      <div className="flex gap-2">
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => settleBet(bet.id, false)}
                          disabled={settlingBet === bet.id}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => settleBet(bet.id, true)}
                          disabled={settlingBet === bet.id}
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
