export interface DemoOutcome {
  id: string;
  label: string;
  odd: number;
}

export interface DemoMarket {
  id: string;
  key: 'h2h' | 'spreads' | 'totals';
  label: string;
  outcomes: DemoOutcome[];
}

export interface DemoGame {
  id: string;
  sport: string;
  league: string;
  home_team: string;
  away_team: string;
  starts_at: string;
  markets: DemoMarket[];
}

const pad = (value: number) => String(value).padStart(2, '0');

const localDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function getStartTime(selectedDate: string, index: number) {
  const now = new Date();
  if (!selectedDate || selectedDate === localDateKey(now)) {
    const offsets = [1, 2.5, 4, 6, 8];
    return new Date(now.getTime() + offsets[index % offsets.length] * 60 * 60 * 1000).toISOString();
  }

  const date = new Date(`${selectedDate}T00:00:00`);
  date.setHours(15 + index * 2, index % 2 === 0 ? 0 : 30, 0, 0);
  return date.toISOString();
}

const templates: Omit<DemoGame, 'starts_at'>[] = [
  {
    id: 'demo-epl-arsenal-liverpool',
    sport: 'soccer_epl',
    league: 'Premier League',
    home_team: 'Arsenal',
    away_team: 'Liverpool',
    markets: [
      {
        id: 'demo-epl-1-h2h',
        key: 'h2h',
        label: 'Match Winner',
        outcomes: [
          { id: 'demo-epl-1-home', label: 'Arsenal', odd: 2.45 },
          { id: 'demo-epl-1-draw', label: 'Draw', odd: 3.4 },
          { id: 'demo-epl-1-away', label: 'Liverpool', odd: 2.8 },
        ],
      },
      {
        id: 'demo-epl-1-spreads',
        key: 'spreads',
        label: 'Handicap',
        outcomes: [
          { id: 'demo-epl-1-spread-home', label: 'Arsenal -0.5', odd: 2.05 },
          { id: 'demo-epl-1-spread-away', label: 'Liverpool +0.5', odd: 1.8 },
        ],
      },
      {
        id: 'demo-epl-1-totals',
        key: 'totals',
        label: 'Total Goals',
        outcomes: [
          { id: 'demo-epl-1-over', label: 'Over 2.5', odd: 1.9 },
          { id: 'demo-epl-1-under', label: 'Under 2.5', odd: 1.95 },
        ],
      },
    ],
  },
  {
    id: 'demo-nba-lakers-celtics',
    sport: 'basketball_nba',
    league: 'NBA',
    home_team: 'LA Lakers',
    away_team: 'Boston Celtics',
    markets: [
      {
        id: 'demo-nba-1-h2h',
        key: 'h2h',
        label: 'Moneyline',
        outcomes: [
          { id: 'demo-nba-1-home', label: 'LA Lakers', odd: 2.1 },
          { id: 'demo-nba-1-away', label: 'Boston Celtics', odd: 1.78 },
        ],
      },
      {
        id: 'demo-nba-1-spreads',
        key: 'spreads',
        label: 'Point Spread',
        outcomes: [
          { id: 'demo-nba-1-spread-home', label: 'Lakers +3.5', odd: 1.92 },
          { id: 'demo-nba-1-spread-away', label: 'Celtics -3.5', odd: 1.92 },
        ],
      },
      {
        id: 'demo-nba-1-totals',
        key: 'totals',
        label: 'Total Points',
        outcomes: [
          { id: 'demo-nba-1-over', label: 'Over 221.5', odd: 1.9 },
          { id: 'demo-nba-1-under', label: 'Under 221.5', odd: 1.9 },
        ],
      },
    ],
  },
  {
    id: 'demo-nfl-chiefs-bills',
    sport: 'americanfootball_nfl',
    league: 'NFL',
    home_team: 'Kansas City Chiefs',
    away_team: 'Buffalo Bills',
    markets: [
      {
        id: 'demo-nfl-1-h2h',
        key: 'h2h',
        label: 'Moneyline',
        outcomes: [
          { id: 'demo-nfl-1-home', label: 'Chiefs', odd: 1.72 },
          { id: 'demo-nfl-1-away', label: 'Bills', odd: 2.15 },
        ],
      },
      {
        id: 'demo-nfl-1-spreads',
        key: 'spreads',
        label: 'Point Spread',
        outcomes: [
          { id: 'demo-nfl-1-spread-home', label: 'Chiefs -2.5', odd: 1.95 },
          { id: 'demo-nfl-1-spread-away', label: 'Bills +2.5', odd: 1.9 },
        ],
      },
      {
        id: 'demo-nfl-1-totals',
        key: 'totals',
        label: 'Total Points',
        outcomes: [
          { id: 'demo-nfl-1-over', label: 'Over 48.5', odd: 1.91 },
          { id: 'demo-nfl-1-under', label: 'Under 48.5', odd: 1.91 },
        ],
      },
    ],
  },
  {
    id: 'demo-ucl-real-bayern',
    sport: 'soccer_uefa_champs_league',
    league: 'Champions League',
    home_team: 'Real Madrid',
    away_team: 'Bayern Munich',
    markets: [
      {
        id: 'demo-ucl-1-h2h',
        key: 'h2h',
        label: 'Match Winner',
        outcomes: [
          { id: 'demo-ucl-1-home', label: 'Real Madrid', odd: 2.2 },
          { id: 'demo-ucl-1-draw', label: 'Draw', odd: 3.55 },
          { id: 'demo-ucl-1-away', label: 'Bayern Munich', odd: 3.0 },
        ],
      },
      {
        id: 'demo-ucl-1-spreads',
        key: 'spreads',
        label: 'Handicap',
        outcomes: [
          { id: 'demo-ucl-1-spread-home', label: 'Real Madrid -0.25', odd: 1.95 },
          { id: 'demo-ucl-1-spread-away', label: 'Bayern Munich +0.25', odd: 1.9 },
        ],
      },
      {
        id: 'demo-ucl-1-totals',
        key: 'totals',
        label: 'Total Goals',
        outcomes: [
          { id: 'demo-ucl-1-over', label: 'Over 3.5', odd: 2.05 },
          { id: 'demo-ucl-1-under', label: 'Under 3.5', odd: 1.8 },
        ],
      },
    ],
  },
];

export function getDemoGames(selectedSport = 'all', selectedDate = ''): DemoGame[] {
  return templates
    .filter((game) => selectedSport === 'all' || game.sport === selectedSport)
    .map((game, index) => ({
      ...game,
      starts_at: getStartTime(selectedDate, index),
    }));
}
