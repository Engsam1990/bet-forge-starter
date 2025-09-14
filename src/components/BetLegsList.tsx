import React, { useEffect, useState } from 'react';
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";

interface BetLeg {
  id: string;
  outcome_label: string;
  market_label: string;
  game_info: string;
  odd: number;
}

interface BetLegsListProps {
  betId: string;
  className?: string;
}

export default function BetLegsList({ betId, className }: BetLegsListProps) {
  const [legs, setLegs] = useState<BetLeg[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBetLegs = async () => {
      try {
        const { data, error } = await supabase
          .from('bet_legs')
          .select('*')
          .eq('bet_id', betId)
          .order('created_at', { ascending: true });

        if (error) throw error;
        setLegs(data || []);
      } catch (error) {
        console.error('Error fetching bet legs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBetLegs();
  }, [betId]);

  if (loading) {
    return (
      <div className={`text-sm text-muted-foreground ${className}`}>
        Loading bet details...
      </div>
    );
  }

  if (legs.length === 0) {
    return (
      <div className={`text-sm text-muted-foreground ${className}`}>
        No bet legs found
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm font-medium">Selections</span>
        <Badge variant="outline" className="text-xs">
          {legs.length} leg{legs.length === 1 ? '' : 's'}
        </Badge>
      </div>
      
      <div className="space-y-2">
        {legs.map((leg, index) => (
          <div key={leg.id}>
            <div className="p-2 bg-muted/30 rounded text-xs">
              <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-foreground truncate">
                    {leg.outcome_label}
                  </div>
                  <div className="text-muted-foreground truncate">
                    {leg.market_label}
                  </div>
                  <div className="text-muted-foreground truncate">
                    {leg.game_info}
                  </div>
                </div>
                <div className="text-primary font-bold ml-2">
                  @{leg.odd.toFixed(2)}
                </div>
              </div>
            </div>
            {index < legs.length - 1 && <Separator />}
          </div>
        ))}
      </div>
    </div>
  );
}