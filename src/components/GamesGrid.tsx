import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, MapPin, Trophy } from "lucide-react";
import { format, isToday, isTomorrow, parseISO } from "date-fns";

interface Game {
  id: string;
  sport: string;
  league: string;
  home_team: string;
  away_team: string;
  starts_at: string;
  markets?: Market[];
}

interface Market {
  id: string;
  key: string;
  label: string;
  outcomes?: Outcome[];
}

interface Outcome {
  id: string;
  label: string;
  odd: number;
}

interface GamesGridProps {
  games: Game[];
  selectedLegs: any[];
  onToggleLeg: (outcome: Outcome, market: Market, game: Game) => void;
  isSelected: (outcomeId: string) => boolean;
}

const getSportIcon = (sport: string) => {
  const icons: { [key: string]: string } = {
    'americanfootball_nfl': '🏈',
    'basketball_nba': '🏀',
    'icehockey_nhl': '🏒',
    'baseball_mlb': '⚾',
    'soccer_epl': '⚽',
    'soccer_uefa_champs_league': '🏆',
  };
  return icons[sport] || '🏟️';
};

const formatGameTime = (dateStr: string) => {
  const date = parseISO(dateStr);
  
  if (isToday(date)) {
    return `Today ${format(date, 'HH:mm')}`;
  } else if (isTomorrow(date)) {
    return `Tomorrow ${format(date, 'HH:mm')}`;
  } else {
    return format(date, 'EEE MMM d, HH:mm');
  }
};

const groupGamesByDate = (games: Game[]) => {
  const today: Game[] = [];
  const upcoming: Game[] = [];
  
  games.forEach(game => {
    const gameDate = parseISO(game.starts_at);
    if (isToday(gameDate)) {
      today.push(game);
    } else {
      upcoming.push(game);
    }
  });
  
  return { today, upcoming };
};

function GameCard({ game, selectedLegs, onToggleLeg, isSelected }: {
  game: Game;
  selectedLegs: any[];
  onToggleLeg: (outcome: Outcome, market: Market, game: Game) => void;
  isSelected: (outcomeId: string) => boolean;
}) {
  const mainMarket = game.markets?.find(m => m.key === 'h2h') || game.markets?.[0];
  
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">{getSportIcon(game.sport)}</span>
            <Badge variant="outline" className="text-xs">
              {game.league}
            </Badge>
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock size={14} />
            {formatGameTime(game.starts_at)}
          </div>
        </div>
        
        <CardTitle className="text-lg leading-tight">
          <div className="flex items-center justify-between">
            <span className="flex-1">{game.home_team}</span>
            <span className="mx-2 text-muted-foreground">vs</span>
            <span className="flex-1 text-right">{game.away_team}</span>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="pt-0">
        {mainMarket && mainMarket.outcomes && mainMarket.outcomes.length > 0 ? (
          <div className="space-y-3">
            <div className="text-sm font-medium text-muted-foreground">
              {mainMarket.label}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {mainMarket.outcomes.map((outcome) => (
                <Button
                  key={outcome.id}
                  variant={isSelected(outcome.id) ? "default" : "outline"}
                  size="sm"
                  onClick={() => onToggleLeg(outcome, mainMarket, game)}
                  className="justify-between h-auto py-2 px-3"
                >
                  <span className="text-xs font-medium truncate">
                    {outcome.label}
                  </span>
                  <span className="text-sm font-bold ml-2">
                    {outcome.odd.toFixed(2)}
                  </span>
                </Button>
              ))}
            </div>
            
            {game.markets && game.markets.length > 1 && (
              <div className="text-center">
                <Button variant="ghost" size="sm" className="text-xs">
                  +{game.markets.length - 1} more markets
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-muted-foreground text-sm py-4">
            No betting markets available
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function GamesGrid({ games, selectedLegs, onToggleLeg, isSelected }: GamesGridProps) {
  const { today, upcoming } = groupGamesByDate(games);
  
  if (games.length === 0) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="text-center">
          <div className="text-6xl mb-4">🏟️</div>
          <h3 className="text-xl font-semibold mb-2">No Games Available</h3>
          <p className="text-muted-foreground mb-4">
            There are no games matching your current filters. Try adjusting your sport or date selection.
          </p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Refresh Page
          </Button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto px-4 py-6 space-y-8">
      {today.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="text-primary" size={20} />
            <h2 className="text-xl font-bold">Today's Games</h2>
            <Badge variant="secondary">{today.length}</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {today.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                selectedLegs={selectedLegs}
                onToggleLeg={onToggleLeg}
                isSelected={isSelected}
              />
            ))}
          </div>
        </section>
      )}
      
      {upcoming.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="text-muted-foreground" size={20} />
            <h2 className="text-xl font-bold">Upcoming Games</h2>
            <Badge variant="outline">{upcoming.length}</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                selectedLegs={selectedLegs}
                onToggleLeg={onToggleLeg}
                isSelected={isSelected}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}