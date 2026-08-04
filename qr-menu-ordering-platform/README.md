# QR Menu & Ordering Platform

Customer-facing web app opened by scanning a table QR code. Customers browse the live menu and check out with **Dine-in**, **Takeaway**, or **Delivery**. Includes an admin panel for managing menu items.

**Live demo:** https://deepdevine.space-z.ai

## Features

- QR-code entry point — no app download required
- Live digital menu with categories and images
- Checkout flow supporting Dine-in / Takeaway / Delivery
- Admin panel to add, edit, and remove menu items
- Orders pushed to **n8n via webhook**, logged to **Google Sheets** in real time
- Admin authentication (NextAuth)

## Tech stack

Next.js · TypeScript · Tailwind CSS · shadcn/ui · Prisma · SQLite

## Getting started

```bash
cp .env.example .env   # fill in your own values, especially NEXTAUTH_SECRET
npm install
npx prisma generate
npm run dev
```

> Generate a `NEXTAUTH_SECRET` with `openssl rand -base64 32` — do not reuse example/placeholder values in production.
