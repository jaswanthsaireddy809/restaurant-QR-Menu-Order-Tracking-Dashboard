# Live Orders Tracking Dashboard

Real-time dashboard for restaurant staff to monitor incoming orders as they're placed on the [QR Menu & Ordering Platform](../qr-menu-ordering-platform), pulling live order data synced via n8n/Google Sheets.

**Live demo:** https://qrdashboard.space-z.ai

## Features

- Real-time order feed (polling-based live updates)
- Order status and analytics view
- Background notifications for new orders

## Tech stack

Next.js · TypeScript · Tailwind CSS · shadcn/ui · Prisma · SQLite

## Getting started

```bash
cp .env.example .env
npm install
npx prisma generate
npm run dev
```
