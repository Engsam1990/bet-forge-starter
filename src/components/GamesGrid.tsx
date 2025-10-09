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
  const isLive = new Date(game.starts_at).getTime() < Date.now();
  
  return (
    <Card className="hover:shadow-elevated transition-all duration-300 shadow-card hover:scale-[1.02] animate-fade-in">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{getSportIcon(game.sport)}</span>
            <Badge variant="outline" className="text-xs font-semibold">
              {game.league}
            </Badge>
            {isLive && (
              <Badge className="bg-destructive text-destructive-foreground animate-pulse-glow text-xs">
                <span className="flex items-center gap-1">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                  </span>
                  LIVE
                </span>
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground font-medium">
            <Clock size={14} />
            {formatGameTime(game.starts_at)}
          </div>
        </div>
        
        <CardTitle className="text-lg leading-tight mt-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex-1 font-bold">{game.home_team}</span>
            <span className="mx-2 text-muted-foreground font-normal">vs</span>
            <span className="flex-1 text-right font-bold">{game.away_team}</span>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="pt-0">
        {mainMarket && mainMarket.outcomes && mainMarket.outcomes.length > 0 ? (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              {mainMarket.label}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {mainMarket.outcomes.map((outcome) => (
                <Button
                  key={outcome.id}
                  variant={isSelected(outcome.id) ? "default" : "outline"}
                  size="sm"
                  onClick={() => onToggleLeg(outcome, mainMarket, game)}
                  className={`justify-between h-auto py-3 px-3 transition-all duration-200 ${
                    isSelected(outcome.id) 
                      ? 'shadow-glow scale-105' 
                      : 'hover:scale-105 hover:border-primary'
                  }`}
                >
                  <span className="text-xs font-semibold truncate">
                    {outcome.label}
                  </span>
                  <span className="text-base font-bold ml-2 tabular-nums">
                    {outcome.odd.toFixed(2)}
                  </span>
                </Button>
              ))}
            </div>
            
            {game.markets && game.markets.length > 1 && (
              <div className="text-center pt-1">
                <Button variant="ghost" size="sm" className="text-xs font-medium hover:text-primary">
                  +{game.markets.length - 1} more markets →
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-muted-foreground text-sm py-6 bg-muted/30 rounded-md">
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
    <div className="container mx-auto px-4 py-6 space-y-10">
      {today.length > 0 && (
        <section className="animate-fade-in">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-primary/10">
              <Trophy className="text-primary" size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Today's Games</h2>
              <p className="text-sm text-muted-foreground">Live and upcoming matches</p>
            </div>
            <Badge variant="secondary" className="ml-auto text-sm px-3 py-1">
              {today.length} {today.length === 1 ? 'game' : 'games'}
            </Badge>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {today.map((game, index) => (
              <div key={game.id} style={{ animationDelay: `${index * 50}ms` }}>
                <GameCard
                  game={game}
                  selectedLegs={selectedLegs}
                  onToggleLeg={onToggleLeg}
                  isSelected={isSelected}
                />
              </div>
            ))}
          </div>
        </section>
      )}
      
      {upcoming.length > 0 && (
        <section className="animate-fade-in" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-muted">
              <MapPin className="text-muted-foreground" size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Upcoming Games</h2>
              <p className="text-sm text-muted-foreground">Future scheduled matches</p>
            </div>
            <Badge variant="outline" className="ml-auto text-sm px-3 py-1">
              {upcoming.length} {upcoming.length === 1 ? 'game' : 'games'}
            </Badge>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((game, index) => (
              <div key={game.id} style={{ animationDelay: `${index * 50}ms` }}>
                <GameCard
                  game={game}
                  selectedLegs={selectedLegs}
                  onToggleLeg={onToggleLeg}
                  isSelected={isSelected}
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}