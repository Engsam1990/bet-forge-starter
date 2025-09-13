import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Calendar, DollarSign } from "lucide-react";

interface BetHistoryProps {
  userId: string;
  onBack: () => void;
}

interface Bet {
  id: string;
  stake: number;
  odds: number;
  potential_payout: number;
  status: string;
  created_at: string;
}

export default function BetHistory({ userId, onBack }: BetHistoryProps) {
  const [bets, setBets] = useState<Bet[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchBetHistory();
  }, [userId]);

  const fetchBetHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('bets')
        .select('id, stake, odds, potential_payout, status, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setBets(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load bet history",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'won':
        return 'default';
      case 'lost':
        return 'destructive';
      case 'pending':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  if (loading) {
    return (
      <Card className="w-80">
        <CardContent className="p-6">
          <div>Loading bet history...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-80">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft size={16} />
          </Button>
          <CardTitle>Bet History</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {bets.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            No bets placed yet
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {bets.map((bet) => (
              <div key={bet.id} className="p-3 border rounded-lg space-y-2">
                <div className="flex justify-between items-start">
                  <Badge variant={getStatusColor(bet.status)}>
                    {bet.status.toUpperCase()}
                  </Badge>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar size={12} />
                    {new Date(bet.created_at).toLocaleDateString()}
                  </div>
                </div>
                
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Stake:</span>
                    <span className="font-medium">${bet.stake.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Odds:</span>
                    <span className="font-medium">{bet.odds.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Potential:</span>
                    <span className="font-medium text-green-600">
                      ${bet.potential_payout.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}