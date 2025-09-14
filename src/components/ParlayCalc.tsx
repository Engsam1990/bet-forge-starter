import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface BetLeg {
  outcomeId: string;
  odd: number;
  label: string;
  marketLabel: string;
  gameInfo: string;
}

interface ParlayCalcProps {
  legs: BetLeg[];
}

export default function ParlayCalc({ legs }: ParlayCalcProps) {
  const combinedOdds = legs.reduce((acc, leg) => acc * leg.odd, 1);
  
  // Common stake amounts for quick calculation
  const stakes = [10, 25, 50, 100];

  if (legs.length === 0) {
    return (
      <Card className="w-80">
        <CardHeader>
          <CardTitle>Parlay Calculator</CardTitle>
        </CardHeader>
        <CardContent className="text-center py-6">
          <div className="text-muted-foreground">
            Add selections to see potential payouts
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-80">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Parlay Calculator
          <Badge variant="outline" className="text-xs">
            {legs.length} legs
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex justify-between">
            <span>Legs:</span>
            <span className="font-medium">{legs.length}</span>
          </div>
          
          <div className="flex justify-between">
            <span>Combined odds:</span>
            <span className="font-medium">{combinedOdds.toFixed(3)}</span>
          </div>
        </div>
        
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Quick Payouts</h4>
          <div className="grid grid-cols-2 gap-2">
            {stakes.map((stake) => {
              const payout = combinedOdds * stake;
              return (
                <div key={stake} className="p-2 bg-muted/50 rounded text-xs">
                  <div className="font-medium">${stake}</div>
                  <div className="text-primary font-bold">${payout.toFixed(2)}</div>
                </div>
              );
            })}
          </div>
        </div>

        {legs.length > 1 && (
          <div className="p-2 bg-muted rounded text-xs text-muted-foreground">
            <div className="font-medium mb-1">Parlay Strategy:</div>
            <div>Higher risk, higher reward. All selections must win.</div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}