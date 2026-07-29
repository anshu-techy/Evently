# EventHub Backend API

Production-ready Event Ticketing & RSVP System built with Node.js, Express, PostgreSQL, and Prisma.

## Tech Stack

- **Runtime:** Node.js + Express.js
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT (access + refresh tokens), bcrypt
- **Payments:** Stripe (Checkout, Webhooks, Refunds, Connect split payments)
- **Security:** Helmet, CORS, Rate Limiting, Express Validator
- **Real-time:** Socket.io (seat updates, booking notifications)
- **Email:** Nodemailer | **QR:** Signed encrypted tokens

## Quick Start

```bash
cd backend
cp .env.example .env
# Edit DATABASE_URL and secrets in .env

npm install
npx prisma generate
npx prisma migrate dev
npm run seed
npm run dev
```

API runs at `http://localhost:5000`  
Swagger docs at `http://localhost:5000/api/docs`

## Seed Users

| Role      | Email                    | Password      |
|-----------|--------------------------|---------------|
| Admin     | admin@eventhub.com       | Admin@123     |
| Organizer | organizer@eventhub.com   | Organizer@123 |
| Attendee  | user@eventhub.com        | User@123      |
| Scanner   | scanner@eventhub.com     | Scanner@123   |

## Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma      # Database models
│   └── seed.js            # Seed data
├── src/
│   ├── config/            # Database, Stripe, Mail, Swagger
│   ├── controllers/       # Request handlers (MVC)
│   ├── middleware/        # Auth, roles, errors, upload
│   ├── routes/            # API route definitions
│   ├── services/          # Business logic layer
│   ├── utils/             # Helpers, JWT, passwords
│   ├── validations/       # Input validation rules
│   ├── app.js             # Express application
│   └── server.js          # HTTP + Socket.io server
├── uploads/               # Uploaded files
└── postman/               # Postman collection
```

## API Routes

| Prefix              | Description                          |
|---------------------|--------------------------------------|
| `/api/auth`         | Register, login, refresh, password   |
| `/api/users`        | Profile, favorites, notifications    |
| `/api/events`       | Event CRUD, seats, publish/cancel    |
| `/api/bookings`     | Book tickets, promo codes, wallet    |
| `/api/payments`     | Payment history                      |
| `/api/qr`           | Scan tickets, QR download (Scanner)  |
| `/api/waitlist`     | Join waitlist, auto-promotion        |
| `/api/refunds`      | Request and manage refunds           |
| `/api/analytics`    | Dashboard, revenue, check-in stats   |

## Roles & Permissions

- **ADMIN** — Full platform access, user management, analytics
- **ORGANIZER** — Create/manage events, view analytics, approve refunds
- **ATTENDEE** — Browse events, book tickets, manage bookings
- **SCANNER** — Scan QR codes at event entry (check-in only)

## Environment Variables

See `.env.example` for all required variables.

## Scripts

| Command              | Description                |
|----------------------|----------------------------|
| `npm run dev`        | Start dev server (nodemon) |
| `npm start`          | Start production server    |
| `npm run seed`       | Seed database              |
| `npx prisma studio`  | Open Prisma Studio         |

## Production Checklist

- [ ] Set strong `JWT_SECRET`, `JWT_REFRESH_SECRET`, `QR_ENCRYPTION_KEY`
- [ ] Configure PostgreSQL with SSL
- [ ] Set up Stripe webhook endpoint: `POST /api/payments/webhook`
- [ ] Configure SMTP for transactional emails
- [ ] Set `NODE_ENV=production`
- [ ] Use reverse proxy (nginx) with HTTPS
- [ ] Enable database connection pooling

## Deployment

Compatible with Render, Railway, Fly.io, or any Node.js host. Set environment variables and run:

```bash
npm install
npx prisma migrate deploy
npm run seed
npm start
```
