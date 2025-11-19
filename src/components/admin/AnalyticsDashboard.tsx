import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, TrendingDown, DollarSign, Users, BarChart3, Target } from 'lucide-react';
import { Badge } from "@/components/ui/badge";

interface AnalyticsData {
  date: string;
  total_bets: number;
  won_bets: number;
  lost_bets: number;
  pending_bets: number;
  total_stake: number;
  total_payout: number;
  net_profit: number;
}

export default function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData[]>([]);
  const [popularMarkets, setPopularMarkets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
    fetchPopularMarkets();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const { data, error } = await supabase
        .from('bet_analytics')
        .select('*')
        .limit(30);

      if (error) throw error;
      setAnalytics(data || []);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPopularMarkets = async () => {
    try {
      const { data, error } = await supabase
        .from('popular_markets')
        .select('*')
        .limit(10);

      if (error) throw error;
      setPopularMarkets(data || []);
    } catch (error) {
      console.error('Error fetching popular markets:', error);
    }
  };

  // Calculate totals
  const totalStats = analytics.reduce((acc, day) => ({
    total_bets: acc.total_bets + (day.total_bets || 0),
    won_bets: acc.won_bets + (day.won_bets || 0),
    lost_bets: acc.lost_bets + (day.lost_bets || 0),
    pending_bets: acc.pending_bets + (day.pending_bets || 0),
    total_stake: acc.total_stake + (day.total_stake || 0),
    total_payout: acc.total_payout + (day.total_payout || 0),
    net_profit: acc.net_profit + (day.net_profit || 0),
  }), {
    total_bets: 0,
    won_bets: 0,
    lost_bets: 0,
    pending_bets: 0,
    total_stake: 0,
    total_payout: 0,
    net_profit: 0,
  });

  const winRate = totalStats.total_bets > 0 
    ? ((totalStats.won_bets / (totalStats.won_bets + totalStats.lost_bets)) * 100).toFixed(1)
    : 0;

  if (loading) {
    return <div className="text-center py-8">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Bets
            </CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStats.total_bets}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalStats.pending_bets} pending
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Win Rate
            </CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{winRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalStats.won_bets}W / {totalStats.lost_bets}L
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Wagered
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${totalStats.total_stake.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Payouts: ${totalStats.total_payout.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Net Profit
            </CardTitle>
            {totalStats.net_profit >= 0 ? (
              <TrendingUp className="h-4 w-4 text-success" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${
              totalStats.net_profit >= 0 ? 'text-success' : 'text-destructive'
            }`}>
              ${totalStats.net_profit.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalStats.net_profit >= 0 ? 'House profit' : 'House loss'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Popular Markets */}
      <Card>
        <CardHeader>
          <CardTitle>Popular Markets (Last 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {popularMarkets.map((market, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="font-mono">
                    #{index + 1}
                  </Badge>
                  <div>
                    <p className="font-medium">{market.market_label}</p>
                    <p className="text-sm text-muted-foreground">
                      {market.bet_count} bets · Avg odds: @{Number(market.avg_odds).toFixed(2)}
                    </p>
                  </div>
                </div>
                <BarChart3 className="h-5 w-5 text-muted-foreground" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Daily Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Statistics (Last 7 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {analytics.slice(0, 7).map((day, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div>
                  <p className="font-medium">
                    {new Date(day.date).toLocaleDateString('en-US', { 
                      weekday: 'short', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {day.total_bets} bets · {day.won_bets}W/{day.lost_bets}L
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${
                    (day.net_profit || 0) >= 0 ? 'text-success' : 'text-destructive'
                  }`}>
                    {(day.net_profit || 0) >= 0 ? '+' : ''}${(day.net_profit || 0).toFixed(2)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    ${(day.total_stake || 0).toFixed(2)} staked
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
