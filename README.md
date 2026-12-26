# Move — Transport System

A lightweight, installable PWA for digital payments on existing transport journeys. This is a separate project from InMalete.

## Current status
- Passenger dashboard and navigation
- Wallet preview (no real funds or deposits)
- QR / short-code payment entry interface
- Activity history using clearly illustrative demo data
- Driver-mode preview
- PWA manifest, app icon and basic offline app-shell caching

## Stack
- React + TypeScript + Vite
- Supabase (planned authentication, database and secure Edge Functions)
- Web platform APIs for installability and camera access

## Run locally
```bash
npm install
npm run dev
```

## Environment
Copy `.env.example` to `.env.local` and add the Supabase project URL and publishable key when connecting the backend. Never put a Supabase service-role or secret key in browser code.

## Important
This is a UI prototype. Payment initiation, wallet deposits, ledger operations, driver settlements, real QR scanning, authentication and admin tools are not live. Do not use demo balances or transactions as evidence of real payments.
