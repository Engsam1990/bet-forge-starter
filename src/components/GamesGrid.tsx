import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, RefreshCw } from "lucide-react";
import { format, isToday, isTomorrow, parseISO } from "date-fns";
import GameStatusBadge from './GameStatusBadge';
import CountdownTimer from './CountdownTimer';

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
  onRefresh?: () => void;
  isRefreshing?: boolean;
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
    <Card className="group hover:shadow-lg transition-all duration-200 border-border/50">
      <CardHeader className="pb-3 space-y-3">
        {/* Header Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{getSportIcon(game.sport)}</span>
            <Badge variant="outline" className="text-xs">
              {game.league}
            </Badge>
            <GameStatusBadge startsAt={game.starts_at} />
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock size={12} />
              {formatGameTime(game.starts_at)}
            </div>
            <CountdownTimer startsAt={game.starts_at} className="text-xs" />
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
          <div>
            <div className="text-xs text-muted-foreground mb-2 font-medium">
              {mainMarket.label}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {mainMarket.outcomes.map((outcome) => {
                const selected = isSelected(outcome.id);
                
                return (
                  <Button
                    key={outcome.id}
                    variant={selected ? "default" : "outline"}
                    size="sm"
                    className={`
                      flex flex-col items-center justify-center h-auto py-2.5 transition-all
                      ${selected ? 'ring-2 ring-primary ring-offset-2' : 'hover:bg-accent'}
                    `}
                    onClick={() => onToggleLeg(outcome, mainMarket, game)}
                  >
                    <span className="text-xs font-medium mb-0.5 truncate max-w-full">
                      {outcome.label}
                    </span>
                    <span className="text-sm font-bold">
                      @{outcome.odd.toFixed(2)}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-muted-foreground text-sm">
            No odds available
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function GamesGrid({ 
  games, 
  selectedLegs, 
  onToggleLeg, 
  isSelected,
  onRefresh,
  isRefreshing = false
}: GamesGridProps) {
  const { today, upcoming } = groupGamesByDate(games);

  if (games.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent className="space-y-4">
          <div>
            <p className="text-muted-foreground text-lg font-medium">No games available</p>
            <p className="text-muted-foreground text-sm mt-2">
              Check back later for upcoming matches or refresh to fetch new games
            </p>
          </div>
          {onRefresh && (
            <Button 
              onClick={onRefresh} 
              disabled={isRefreshing}
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh Games'}
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      {today.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <span>Today's Games</span>
              <Badge variant="secondary">{today.length}</Badge>
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {today.map(game => (
              <GameCard 
                key={game.id} 
                game={game} 
                selectedLegs={selectedLegs}
                onToggleLeg={onToggleLeg}
                isSelected={isSelected}
              />
            ))}
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <span>Upcoming Games</span>
              <Badge variant="secondary">{upcoming.length}</Badge>
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcoming.map(game => (
              <GameCard 
                key={game.id} 
                game={game} 
                selectedLegs={selectedLegs}
                onToggleLeg={onToggleLeg}
                isSelected={isSelected}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
