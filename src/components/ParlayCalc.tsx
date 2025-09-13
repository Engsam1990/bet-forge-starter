import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
  const returnFor100 = combinedOdds * 100;

  return (
    <Card className="w-80 mt-4">
      <CardHeader>
        <CardTitle>Parlay Calculator</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between">
          <span>Legs:</span>
          <span className="font-medium">{legs.length}</span>
        </div>
        
        <div className="flex justify-between">
          <span>Combined odds:</span>
          <span className="font-medium">{combinedOdds.toFixed(6)}</span>
        </div>
        
        <div className="p-2 bg-muted rounded">
          <div className="text-sm text-muted-foreground">Potential return for $100:</div>
          <div className="text-lg font-bold text-primary">
            ${returnFor100.toFixed(2)}
          </div>
        </div>

        {legs.length > 0 && (
          <div className="text-xs text-muted-foreground">
            <p>Parlay bets require all selections to win for the bet to pay out.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}