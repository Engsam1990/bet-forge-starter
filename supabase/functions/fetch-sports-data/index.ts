import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const oddsApiKey = Deno.env.get('ODDS_API_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Fetching sports data from The Odds API...');

    // Fetch upcoming games from The Odds API
    const response = await fetch(
      `https://api.the-odds-api.com/v4/sports/upcoming/odds?apiKey=${oddsApiKey}&regions=us&markets=h2h&oddsFormat=decimal&bookmakers=draftkings`,
      {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Odds API error: ${response.status} ${response.statusText}`);
    }

    const gamesData: OddsApiGame[] = await response.json();
    console.log(`Fetched ${gamesData.length} games from API`);

    // Process and store games in database
    for (const apiGame of gamesData.slice(0, 10)) { // Limit to 10 games for demo
      try {
        // Check if game already exists
        const { data: existingGame } = await supabase
          .from('games')
          .select('id')
          .eq('provider_id', apiGame.id)
          .single();

        let gameId;

        if (existingGame) {
          gameId = existingGame.id;
        } else {
          // Create new game
          const { data: newGame, error: gameError } = await supabase
            .from('games')
            .insert({
              provider_id: apiGame.id,
              sport: apiGame.sport_title,
              league: apiGame.sport_key.replace(/^[^_]*_/, '').toUpperCase(),
              home_team: apiGame.home_team,
              away_team: apiGame.away_team,
              starts_at: apiGame.commence_time,
            })
            .select()
            .single();

          if (gameError) {
            console.error('Error creating game:', gameError);
            continue;
          }
          gameId = newGame.id;
        }

        // Process bookmaker data (using first available bookmaker)
        const bookmaker = apiGame.bookmakers[0];
        if (!bookmaker) continue;

        const h2hMarket = bookmaker.markets.find(m => m.key === 'h2h');
        if (!h2hMarket) continue;

        // Check if market already exists
        const { data: existingMarket } = await supabase
          .from('markets')
          .select('id')
          .eq('game_id', gameId)
          .eq('key', 'h2h')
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
              key: 'h2h',
              label: 'Head to Head',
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
        for (const outcome of h2hMarket.outcomes) {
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

      } catch (gameError) {
        console.error('Error processing game:', apiGame.id, gameError);
        continue;
      }
    }

    console.log('Successfully updated sports data');

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Processed ${gamesData.length} games`,
        gamesProcessed: Math.min(gamesData.length, 10)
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