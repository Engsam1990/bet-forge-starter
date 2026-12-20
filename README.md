# Bet Forge Starter

A React + TypeScript starter for a sports-betting odds dashboard. It includes a
multi-market betslip, parlay calculator, live game states, Supabase-backed auth,
and admin views for user management and settlement.

![Bet Forge dashboard](docs/preview.png)

## Demo mode

When Supabase has no upcoming games, the dashboard loads clearly labeled sample
fixtures across the Premier League, NBA, NFL, and Champions League. Live games
replace the demo set automatically as soon as the `games` table returns data.

## Features

- Multi-market odds cards with live indicators and countdown timers
- Betslip, single and multi-leg selections, and parlay calculator
- Bet history, user profiles, and password-strength feedback
- Game filters, status badges, and skeleton loading states
- Admin analytics, user management, and settlement workflow screens
- Responsive UI built with shadcn/ui and Tailwind CSS

## Stack

- React 18, TypeScript, Vite
- Tailwind CSS, shadcn/ui, Radix UI
- TanStack Query, React Router
- Supabase

## Getting started

Requires Node.js 18+ and npm.

```bash
git clone https://github.com/Engsam1990/bet-forge-starter.git
cd bet-forge-starter
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

## Available scripts

```bash
npm run dev       # start the Vite development server
npm run build     # create a production build
npm run preview   # preview the production build
npm run lint      # run ESLint
```

## Supabase configuration

Copy `.env.example` to `.env` and set:

- `VITE_SUPABASE_PROJECT_ID`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The browser client in `src/integrations/supabase/client.ts` reads the URL and
publishable key from Vite environment variables. Only use the Supabase
publishable/anon key in a Vite client; never place a service-role key in
frontend code.

## Project structure

```text
src/
  components/          betslip, odds, filters, history, profiles, admin views
  components/ui/       shadcn/ui primitives
  hooks/               shared React hooks
  integrations/        Supabase client and generated types
  pages/               dashboard and admin routes
  lib/                 utilities
```

## Notes

This repository is a frontend starter. Real-money betting requires a licensed
odds/data provider, server-side validation, responsible-gambling controls, and
jurisdiction-specific compliance.
