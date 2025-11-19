import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Outcome {
  id: string;
  label: string;
  odd: number;
}

interface Market {
  id: string;
  key: string;
  label: string;
  outcomes?: Outcome[];
}

interface Game {
  id: string;
  sport: string;
  league: string;
  home_team: string;
  away_team: string;
  starts_at: string;
  markets?: Market[];
}

interface MultiMarketCardProps {
  game: Game;
  onToggleLeg: (outcome: Outcome, market: Market, game: Game) => void;
  isSelected: (outcomeId: string) => boolean;
}

export default function MultiMarketCard({ game, onToggleLeg, isSelected }: MultiMarketCardProps) {
  const markets = game.markets || [];
  const moneyline = markets.find(m => m.key === 'h2h');
  const spreads = markets.find(m => m.key === 'spreads');
  const totals = markets.find(m => m.key === 'totals');

  if (markets.length === 0) {
    return null;
  }

  return (
    <Tabs defaultValue={moneyline ? "moneyline" : spreads ? "spreads" : "totals"} className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="moneyline" disabled={!moneyline}>
          Moneyline
        </TabsTrigger>
        <TabsTrigger value="spreads" disabled={!spreads}>
          Spreads
        </TabsTrigger>
        <TabsTrigger value="totals" disabled={!totals}>
          Over/Under
        </TabsTrigger>
      </TabsList>

      {moneyline && (
        <TabsContent value="moneyline" className="mt-3">
          <div className="grid grid-cols-2 gap-2">
            {moneyline.outcomes?.map((outcome) => {
              const selected = isSelected(outcome.id);
              return (
                <Button
                  key={outcome.id}
                  variant={selected ? "default" : "outline"}
                  size="sm"
                  className={`flex flex-col items-center justify-center h-auto py-2.5 transition-all ${
                    selected ? 'ring-2 ring-primary ring-offset-2' : 'hover:bg-accent'
                  }`}
                  onClick={() => onToggleLeg(outcome, moneyline, game)}
                >
                  <span className="text-xs font-medium mb-0.5 truncate max-w-full">
                    {outcome.label}
                  </span>
                  <span className="text-sm font-bold">@{outcome.odd.toFixed(2)}</span>
                </Button>
              );
            })}
          </div>
        </TabsContent>
      )}

      {spreads && (
        <TabsContent value="spreads" className="mt-3">
          <div className="grid grid-cols-2 gap-2">
            {spreads.outcomes?.map((outcome) => {
              const selected = isSelected(outcome.id);
              return (
                <Button
                  key={outcome.id}
                  variant={selected ? "default" : "outline"}
                  size="sm"
                  className={`flex flex-col items-center justify-center h-auto py-2.5 transition-all ${
                    selected ? 'ring-2 ring-primary ring-offset-2' : 'hover:bg-accent'
                  }`}
                  onClick={() => onToggleLeg(outcome, spreads, game)}
                >
                  <span className="text-xs font-medium mb-0.5 truncate max-w-full">
                    {outcome.label}
                  </span>
                  <span className="text-sm font-bold">@{outcome.odd.toFixed(2)}</span>
                </Button>
              );
            })}
          </div>
        </TabsContent>
      )}

      {totals && (
        <TabsContent value="totals" className="mt-3">
          <div className="grid grid-cols-2 gap-2">
            {totals.outcomes?.map((outcome) => {
              const selected = isSelected(outcome.id);
              return (
                <Button
                  key={outcome.id}
                  variant={selected ? "default" : "outline"}
                  size="sm"
                  className={`flex flex-col items-center justify-center h-auto py-2.5 transition-all ${
                    selected ? 'ring-2 ring-primary ring-offset-2' : 'hover:bg-accent'
                  }`}
                  onClick={() => onToggleLeg(outcome, totals, game)}
                >
                  <span className="text-xs font-medium mb-0.5 truncate max-w-full">
                    {outcome.label}
                  </span>
                  <span className="text-sm font-bold">@{outcome.odd.toFixed(2)}</span>
                </Button>
              );
            })}
          </div>
        </TabsContent>
      )}
    </Tabs>
  );
}
