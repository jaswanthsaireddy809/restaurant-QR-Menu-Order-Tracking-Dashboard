# Restaurant Automation Suite

An end-to-end restaurant ordering system: customers scan a table QR code to browse the live menu and check out (Dine-in / Takeaway / Delivery), while a connected live dashboard lets staff monitor incoming orders in real time. Orders flow through n8n via webhooks, with Google Sheets used as a live order log alongside the app's own database.

This repository contains both halves of the system:

| Project | Description | Live Demo |
|---|---|---|
| [`qr-menu-ordering-platform`](./qr-menu-ordering-platform) | Customer-facing QR menu, cart & checkout, and admin panel for managing menu items | https://deepdevine.space-z.ai |
| [`live-orders-tracking-dashboard`](./live-orders-tracking-dashboard) | Real-time dashboard for staff to track and manage incoming orders | https://qrdashboard.space-z.ai |

## How it works

1. A customer scans the table QR code (see [`assets/deepdevine-menu-qr-code.png`](./assets/deepdevine-menu-qr-code.png)), which opens the ordering website.
2. The customer browses the menu and checks out with an order type: **Dine-in**, **Takeaway**, or **Delivery**.
3. The order is sent via a **webhook to n8n**, which logs it to **Google Sheets** and syncs it to the app database.
4. The **Live Orders Tracking Dashboard** polls/reads the same order data in real time so staff always see current orders without refreshing manually.
5. Restaurant admins manage the menu (add/update items) through the admin panel in the ordering platform.

## Tech stack

- **Frontend/Framework:** Next.js, TypeScript, Tailwind CSS, shadcn/ui
- **Backend/Data:** Prisma ORM, SQLite, Next.js API routes
- **Automation:** n8n, Webhooks, Google Sheets
- **Auth:** NextAuth (admin panel)
- **Deployment:** Caddy

## Repository structure

```
restaurant-automation-suite/
├── qr-menu-ordering-platform/       # Customer ordering site + admin panel
├── live-orders-tracking-dashboard/  # Staff order-monitoring dashboard
└── assets/                          # QR code and shared assets
```

Each subproject has its own README with setup instructions.

## Setup

Both projects use environment variables — copy `.env.example` to `.env` in each subfolder and fill in your own values before running locally:

```bash
cd qr-menu-ordering-platform && cp .env.example .env
cd ../live-orders-tracking-dashboard && cp .env.example .env
```

Then, inside each project folder:

```bash
npm install
npx prisma generate
npm run dev
```
