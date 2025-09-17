import React from 'react';
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar, Filter, RefreshCw } from "lucide-react";
import { format, addDays } from "date-fns";

interface GameFiltersProps {
  selectedSport: string;
  selectedDate: string;
  onSportChange: (sport: string) => void;
  onDateChange: (date: string) => void;
  onRefresh: () => void;
  gamesCount: number;
  isLoading?: boolean;
}

const SPORTS_OPTIONS = [
  { value: 'all', label: 'All Sports', icon: '🏟️' },
  { value: 'americanfootball_nfl', label: 'NFL', icon: '🏈' },
  { value: 'basketball_nba', label: 'NBA', icon: '🏀' },
  { value: 'icehockey_nhl', label: 'NHL', icon: '🏒' },
  { value: 'baseball_mlb', label: 'MLB', icon: '⚾' },
  { value: 'soccer_epl', label: 'Premier League', icon: '⚽' },
  { value: 'soccer_uefa_champs_league', label: 'Champions League', icon: '🏆' },
];

const getDateOptions = () => {
  const today = new Date();
  const options = [];
  
  for (let i = 0; i < 7; i++) {
    const date = addDays(today, i);
    const dateStr = format(date, 'yyyy-MM-dd');
    const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : format(date, 'EEE, MMM d');
    options.push({ value: dateStr, label });
  }
  
  return options;
};

export default function GameFilters({ 
  selectedSport, 
  selectedDate, 
  onSportChange, 
  onDateChange, 
  onRefresh, 
  gamesCount,
  isLoading = false 
}: GameFiltersProps) {
  const dateOptions = getDateOptions();
  const selectedSportData = SPORTS_OPTIONS.find(s => s.value === selectedSport);

  return (
    <div className="bg-card border-b sticky top-0 z-10">
      <div className="container mx-auto px-4 py-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex items-center gap-2">
              <Filter size={18} />
              <span className="font-medium">Filters:</span>
            </div>
            
            <div className="flex flex-wrap gap-3">
              <Select value={selectedSport} onValueChange={onSportChange}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue>
                    <div className="flex items-center gap-2">
                      <span>{selectedSportData?.icon}</span>
                      <span>{selectedSportData?.label}</span>
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SPORTS_OPTIONS.map((sport) => (
                    <SelectItem key={sport.value} value={sport.value}>
                      <div className="flex items-center gap-2">
                        <span>{sport.icon}</span>
                        <span>{sport.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedDate} onValueChange={onDateChange}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue>
                    <div className="flex items-center gap-2">
                      <Calendar size={16} />
                      <span>{dateOptions.find(d => d.value === selectedDate)?.label}</span>
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {dateOptions.map((date) => (
                    <SelectItem key={date.value} value={date.value}>
                      {date.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="text-sm">
              {gamesCount} games
            </Badge>
            
            <Button 
              onClick={onRefresh}
              variant="outline"
              size="sm"
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}