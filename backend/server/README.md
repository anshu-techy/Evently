# Event Ticketing & RSVP Backend

## Quick start

### 1) Environment
Copy `.env.example` to `.env`.

### 2) Install
```bash
cd server
npm install
```

### 3) DB
```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

### 4) Run
```bash
npm run dev
```

## Notes
This project uses Prisma + PostgreSQL and exposes REST APIs under `/api`.
Socket.io emits seat/waitlist updates.
Stripe webhook endpoint is `/api/payment/webhook`.

