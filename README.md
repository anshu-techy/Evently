# EventHub - Event Ticketing & RSVP System

A full-stack event ticketing platform built with React, Node.js, Express, PostgreSQL, Prisma, and Stripe Connect.

## Features

- **Three user roles**: Admin, Organizer, Attendee
- **JWT authentication** with refresh tokens, email verification, password reset
- **Event management** with venues, ticket tiers, FAQs, galleries
- **Interactive SVG seat map** with real-time updates via Socket.io
- **Stripe Connect** payments with multi-party payouts and refunds
- **Encrypted QR code tickets** with camera scanner validation
- **Dynamic pricing** based on capacity sold
- **Group booking discounts** (5/10/15 tickets)
- **Promo codes** and discount engine
- **Waitlist** with automatic promotion and 15-minute holds
- **Analytics dashboards** with Recharts
- **Email notifications** (Nodemailer) and SMS (Twilio)
- **Dark/light theme** with Framer Motion animations

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React, Vite, Tailwind CSS, Framer Motion, React Query, Recharts |
| Backend | Node.js, Express, Prisma, Socket.io |
| Database | PostgreSQL |
| Payments | Stripe Connect |
| Auth | JWT + bcrypt |

## Project Structure

```
event-ticketing/
├── backend/
│   ├── prisma/schema.prisma    # Database models
│   ├── src/
│   │   ├── controllers/        # Route handlers
│   │   ├── services/           # Business logic
│   │   ├── middleware/         # Auth, validation, upload
│   │   ├── routes/             # API routes
│   │   └── index.js            # Server entry
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   ├── pages/              # Route pages
│   │   ├── context/            # Auth & theme providers
│   │   └── lib/                # API & socket clients
│   └── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Stripe account (for payments)
- SMTP credentials (for emails, optional)
- Twilio account (for SMS, optional)

### 1. Database Setup

```bash
# Create PostgreSQL database
createdb event_ticketing
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT secrets, Stripe keys

npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Backend runs at `http://localhost:5000`

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`

## Seed Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@eventhub.com | Password123! |
| Organizer | organizer@eventhub.com | Password123! |
| Attendee | attendee@eventhub.com | Password123! |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/forgot-password` - Request reset
- `POST /api/auth/reset-password` - Reset password
- `GET /api/auth/me` - Current user

### Events
- `GET /api/events` - List events (search, filter, paginate)
- `GET /api/events/:id` - Event details
- `POST /api/events` - Create event (Organizer)
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Bookings & Tickets
- `POST /api/bookings` - Create booking
- `GET /api/bookings/my` - User bookings
- `GET /api/tickets/wallet` - Ticket wallet
- `POST /api/tickets/scan` - QR validation
- `GET /api/tickets/:id/pdf` - Download PDF ticket

### Seats
- `GET /api/tickets/events/:eventId/seats` - Get seats
- `POST /api/tickets/events/:eventId/seats/reserve` - Reserve seats

### Admin
- `GET /api/admin/users` - Manage users
- `PATCH /api/admin/users/:id/verify` - Verify organizer
- `GET /api/admin/revenue` - Platform revenue

## Environment Variables

See `backend/.env.example` and `frontend/.env.example` for all required variables.

### Stripe Webhook

For local development, use the Stripe CLI:

```bash
stripe listen --forward-to localhost:5000/api/payments/webhook
```

## Deployment

### Backend
- Deploy to Railway, Render, or AWS
- Set all environment variables
- Run `npx prisma migrate deploy`
- Run `npm run db:seed` for initial data

### Frontend
- Build: `npm run build`
- Deploy `dist/` to Vercel, Netlify, or any static host
- Set `VITE_API_URL` to your backend URL

## License

MIT
