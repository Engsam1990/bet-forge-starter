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
  const gameTime = new Date(game.starts_at).getTime();
  const now = Date.now();
  const threeHoursAgo = now - (3 * 60 * 60 * 1000);
  const isLive = gameTime < now && gameTime > threeHoursAgo;
  
  return (
    <Card className="group hover:shadow-lg transition-all duration-200">
      <CardHeader className="pb-3 space-y-3">
        {/* Header Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">{getSportIcon(game.sport)}</span>
            <Badge variant="outline" className="text-xs">
              {game.league}
            </Badge>
            {isLive && (
              <Badge variant="destructive" className="text-xs">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                  LIVE
                </span>
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock size={12} />
            {formatGameTime(game.starts_at)}
          </div>
        </div>
        
        {/* Teams */}
        <CardTitle className="text-base leading-tight">
          <div className="flex items-center justify-between gap-2">
            <span className="flex-1 font-semibold">{game.home_team}</span>
            <span className="text-muted-foreground font-normal text-sm">vs</span>
            <span className="flex-1 text-right font-semibold">{game.away_team}</span>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="pt-0">
        {mainMarket && mainMarket.outcomes && mainMarket.outcomes.length > 0 ? (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">
              {mainMarket.label}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {mainMarket.outcomes.map((outcome) => (
                <Button
                  key={outcome.id}
                  variant={isSelected(outcome.id) ? "default" : "outline"}
                  size="sm"
                  onClick={() => onToggleLeg(outcome, mainMarket, game)}
                  className="justify-between h-auto py-2.5 px-3"
                >
                  <span className="text-xs font-medium truncate">
                    {outcome.label}
                  </span>
                  <span className="text-sm font-bold ml-2 tabular-nums">
                    {outcome.odd.toFixed(2)}
                  </span>
                </Button>
              ))}
            </div>
            
            {game.markets && game.markets.length > 1 && (
              <Button variant="ghost" size="sm" className="w-full text-xs h-8">
                +{game.markets.length - 1} more markets
              </Button>
            )}
          </div>
        ) : (
          <div className="text-center text-muted-foreground text-xs py-4 bg-muted/30 rounded">
            No markets available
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
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-md mx-auto">
          <div className="text-7xl mb-6 animate-fade-in">🏟️</div>
          <h3 className="text-2xl font-bold mb-3 animate-fade-in">No Games Available</h3>
          <p className="text-muted-foreground mb-6 animate-fade-in">
            There are no games matching your current filters. Try adjusting your sport or date selection, or check back soon for new events.
          </p>
          <Button 
            variant="default" 
            size="lg"
            onClick={() => window.location.reload()}
            className="shadow-glow animate-fade-in"
          >
            Refresh Page
          </Button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-8">
      {today.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="text-primary" size={20} />
              <h2 className="text-lg font-semibold">Today's Games</h2>
            </div>
            <Badge variant="secondary" className="text-xs">
              {today.length}
            </Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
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
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MapPin className="text-muted-foreground" size={20} />
              <h2 className="text-lg font-semibold">Upcoming</h2>
            </div>
            <Badge variant="outline" className="text-xs">
              {upcoming.length}
            </Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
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