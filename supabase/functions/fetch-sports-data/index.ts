import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// API Keys
const oddsApiKey = Deno.env.get('ODDS_API_KEY')!;
const oddsJamApiKey = Deno.env.get('ODDSJAM_API_KEY');
const betradarApiKey = Deno.env.get('BETRADAR_API_KEY');
const sportMonksApiKey = Deno.env.get('SPORTMONKS_API_KEY');
const pinnacleApiKey = Deno.env.get('PINNACLE_API_KEY');
const betfairApiKey = Deno.env.get('BETFAIR_API_KEY');

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Common interface for normalized game data
interface NormalizedGame {
  id: string;
  sport: string;
  league: string;
  home_team: string;
  away_team: string;
  starts_at: string;
  provider: string;
  markets: Array<{
    key: string;
    label: string;
    outcomes: Array<{
      name: string;
      price: number;
    }>;
  }>;
}

// The Odds API interface
interface OddsApiGame {
  id: string;
  sport_key: string;
  sport_title: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: Array<{
    key: string;
    title: string;
    markets: Array<{
      key: string;
      outcomes: Array<{
        name: string;
        price: number;
      }>;
    }>;
  }>;
}

// OddsJam API interface
interface OddsJamGame {
  id: string;
  league: string;
  sport: string;
  start_date: string;
  home_team: string;
  away_team: string;
  odds: Array<{
    sportsbook: string;
    market_name: string;
    selections: Array<{
      name: string;
      odds: number;
    }>;
  }>;
}

// SportMonks API interface
interface SportMonksFixture {
  id: number;
  name: string;
  starting_at: string;
  participants: Array<{
    name: string;
    meta: { location: string };
  }>;
  league: { name: string };
  sport: { name: string };
  odds?: Array<{
    bookmaker: { name: string };
    markets: Array<{
      name: string;
      selections: Array<{
        name: string;
        odds: number;
      }>;
    }>;
  }>;
}

// Fetch functions for each provider
async function fetchFromOddsAPI(): Promise<NormalizedGame[]> {
  if (!oddsApiKey) return [];
  
  try {
    // Include multiple market types: h2h (moneyline), spreads, totals
    const response = await fetch(
      `https://api.the-odds-api.com/v4/sports/upcoming/odds?apiKey=${oddsApiKey}&regions=us&markets=h2h,spreads,totals&oddsFormat=decimal&bookmakers=draftkings`,
      { headers: { 'Accept': 'application/json' } }
    );
    
    if (!response.ok) throw new Error(`Odds API error: ${response.status}`);
    
    const games: OddsApiGame[] = await response.json();
    return games.map(game => ({
      id: `odds-api-${game.id}`,
      sport: game.sport_title,
      league: game.sport_key.replace(/^[^_]*_/, '').toUpperCase(),
      home_team: game.home_team,
      away_team: game.away_team,
      starts_at: game.commence_time,
      provider: 'odds-api',
      markets: game.bookmakers[0]?.markets.map(market => ({
        key: market.key,
        label: market.key === 'h2h' ? 'Moneyline' : 
               market.key === 'spreads' ? 'Point Spread' :
               market.key === 'totals' ? 'Over/Under' : market.key,
        outcomes: market.outcomes
      })) || []
    }));
  } catch (error) {
    console.error('Error fetching from Odds API:', error);
    return [];
  }
}

async function fetchFromOddsJam(): Promise<NormalizedGame[]> {
  if (!oddsJamApiKey) return [];
  
  try {
    // OddsJam API endpoint (example - adjust based on actual API documentation)
    const response = await fetch(
      'https://api.oddsjam.com/api/v2/game-odds',
      {
        headers: {
          'X-API-KEY': oddsJamApiKey,
          'Accept': 'application/json'
        }
      }
    );
    
    if (!response.ok) throw new Error(`OddsJam API error: ${response.status}`);
    
    const games: OddsJamGame[] = await response.json();
    return games.map(game => ({
      id: `oddsjam-${game.id}`,
      sport: game.sport,
      league: game.league,
      home_team: game.home_team,
      away_team: game.away_team,
      starts_at: game.start_date,
      provider: 'oddsjam',
      markets: game.odds.map(odd => ({
        key: odd.market_name.toLowerCase().replace(/\s+/g, '_'),
        label: odd.market_name,
        outcomes: odd.selections.map(selection => ({
          name: selection.name,
          price: selection.odds
        }))
      }))
    }));
  } catch (error) {
    console.error('Error fetching from OddsJam:', error);
    return [];
  }
}

async function fetchFromSportMonks(): Promise<NormalizedGame[]> {
  if (!sportMonksApiKey) return [];
  
  try {
    const response = await fetch(
      `https://api.sportmonks.com/v3/football/fixtures?api_token=${sportMonksApiKey}&include=participants,league,sport,odds`,
      { headers: { 'Accept': 'application/json' } }
    );
    
    if (!response.ok) throw new Error(`SportMonks API error: ${response.status}`);
    
    const data = await response.json();
    const fixtures: SportMonksFixture[] = data.data || [];
    
    return fixtures.map(fixture => {
      const homeTeam = fixture.participants.find(p => p.meta.location === 'home')?.name || '';
      const awayTeam = fixture.participants.find(p => p.meta.location === 'away')?.name || '';
      
      return {
        id: `sportmonks-${fixture.id}`,
        sport: fixture.sport.name,
        league: fixture.league.name,
        home_team: homeTeam,
        away_team: awayTeam,
        starts_at: fixture.starting_at,
        provider: 'sportmonks',
        markets: fixture.odds?.[0]?.markets.map(market => ({
          key: market.name.toLowerCase().replace(/\s+/g, '_'),
          label: market.name,
          outcomes: market.selections.map(selection => ({
            name: selection.name,
            price: selection.odds
          }))
        })) || []
      };
    });
  } catch (error) {
    console.error('Error fetching from SportMonks:', error);
    return [];
  }
}

async function fetchFromPinnacle(): Promise<NormalizedGame[]> {
  if (!pinnacleApiKey) return [];
  
  try {
    // Pinnacle API requires basic auth
    const credentials = btoa(pinnacleApiKey);
    const response = await fetch(
      'https://api.pinnacle.com/v2/fixtures',
      {
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Accept': 'application/json'
        }
      }
    );
    
    if (!response.ok) throw new Error(`Pinnacle API error: ${response.status}`);
    
    const games = await response.json();
    // Transform Pinnacle data format (adjust based on actual API response)
    return games.map((game: any) => ({
      id: `pinnacle-${game.id}`,
      sport: game.sport || 'Unknown',
      league: game.league || 'Unknown',
      home_team: game.home || '',
      away_team: game.away || '',
      starts_at: game.starts || '',
      provider: 'pinnacle',
      markets: game.markets || []
    }));
  } catch (error) {
    console.error('Error fetching from Pinnacle:', error);
    return [];
  }
}

async function fetchFromBetfair(): Promise<NormalizedGame[]> {
  if (!betfairApiKey) return [];
  
  try {
    // Betfair requires session token - this is a simplified example
    const response = await fetch(
      'https://api.betfair.com/exchange/betting/rest/v1.0/listEvents/',
      {
        headers: {
          'X-Application': betfairApiKey,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        method: 'POST',
        body: JSON.stringify({ filter: {} })
      }
    );
    
    if (!response.ok) throw new Error(`Betfair API error: ${response.status}`);
    
    const events = await response.json();
    // Transform Betfair data format (adjust based on actual API response)
    return events.map((event: any) => ({
      id: `betfair-${event.event.id}`,
      sport: event.event.name || 'Unknown',
      league: 'Betfair',
      home_team: event.event.name?.split(' v ')[0] || '',
      away_team: event.event.name?.split(' v ')[1] || '',
      starts_at: event.event.openDate || '',
      provider: 'betfair',
      markets: []
    }));
  } catch (error) {
    console.error('Error fetching from Betfair:', error);
    return [];
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Fetching sports data from multiple providers...');

    // Fetch data from all available providers in parallel
    const [
      oddsApiGames,
      oddsJamGames, 
      sportMonksGames,
      pinnacleGames,
      betfairGames
    ] = await Promise.allSettled([
      fetchFromOddsAPI(),
      fetchFromOddsJam(),
      fetchFromSportMonks(),
      fetchFromPinnacle(),
      fetchFromBetfair()
    ]);

    // Combine all successful results
    const allGames: NormalizedGame[] = [];
    
    if (oddsApiGames.status === 'fulfilled') allGames.push(...oddsApiGames.value);
    if (oddsJamGames.status === 'fulfilled') allGames.push(...oddsJamGames.value);
    if (sportMonksGames.status === 'fulfilled') allGames.push(...sportMonksGames.value);
    if (pinnacleGames.status === 'fulfilled') allGames.push(...pinnacleGames.value);
    if (betfairGames.status === 'fulfilled') allGames.push(...betfairGames.value);

    console.log(`Fetched ${allGames.length} total games from all providers`);

    // Process and store games in database (process up to 100 games per fetch)
    let processedCount = 0;
    const gamesToProcess = allGames.slice(0, 100);
    
    console.log(`Processing ${gamesToProcess.length} games...`);
    
    for (const game of gamesToProcess) {
      try {
        // Check if game already exists
        const { data: existingGame } = await supabase
          .from('games')
          .select('id')
          .eq('provider_id', game.id)
          .single();

        let gameId;

        if (existingGame) {
          gameId = existingGame.id;
        } else {
          // Create new game
          const { data: newGame, error: gameError } = await supabase
            .from('games')
            .insert({
              provider_id: game.id,
              sport: game.sport,
              league: game.league,
              home_team: game.home_team,
              away_team: game.away_team,
              starts_at: game.starts_at,
            })
            .select()
            .single();

          if (gameError) {
            console.error('Error creating game:', gameError);
            continue;
          }
          gameId = newGame.id;
        }

        // Process markets for this game
        for (const market of game.markets) {
          // Check if market already exists
          const { data: existingMarket } = await supabase
            .from('markets')
            .select('id')
            .eq('game_id', gameId)
            .eq('key', market.key)
            .single();

          let marketId;

          if (existingMarket) {
            marketId = existingMarket.id;
          } else {
            // Create market
            const { data: newMarket, error: marketError } = await supabase
              .from('markets')
              .insert({
                game_id: gameId,
                key: market.key,
                label: market.label,
              })
              .select()
              .single();

            if (marketError) {
              console.error('Error creating market:', marketError);
              continue;
            }
            marketId = newMarket.id;
          }

          // Create or update outcomes
          for (const outcome of market.outcomes) {
            const { data: existingOutcome } = await supabase
              .from('outcomes')
              .select('id')
              .eq('market_id', marketId)
              .eq('label', outcome.name)
              .single();

            if (existingOutcome) {
              // Update existing outcome odds
              await supabase
                .from('outcomes')
                .update({ 
                  odd: outcome.price,
                  updated_at: new Date().toISOString()
                })
                .eq('id', existingOutcome.id);
            } else {
              // Create new outcome
              await supabase
                .from('outcomes')
                .insert({
                  market_id: marketId,
                  label: outcome.name,
                  odd: outcome.price,
                });
            }
          }
        }
        
        processedCount++;
      } catch (gameError) {
        console.error('Error processing game:', game.id, gameError);
        continue;
      }
    }

    console.log('Successfully updated sports data from multiple providers');

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Processed ${processedCount} games from multiple providers`,
        totalGamesFound: allGames.length,
        gamesProcessed: processedCount,
        providers: {
          oddsApi: oddsApiGames.status === 'fulfilled' ? oddsApiGames.value.length : 0,
          oddsJam: oddsJamGames.status === 'fulfilled' ? oddsJamGames.value.length : 0,
          sportMonks: sportMonksGames.status === 'fulfilled' ? sportMonksGames.value.length : 0,
          pinnacle: pinnacleGames.status === 'fulfilled' ? pinnacleGames.value.length : 0,
          betfair: betfairGames.status === 'fulfilled' ? betfairGames.value.length : 0
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error in fetch-sports-data function:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});