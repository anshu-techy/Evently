# Event Ticketing Backend - Implementation Checklist

## 1) Project setup & folder restructuring
- [ ] Create `server/` folder structure (prisma, src/{config,controllers,middleware,routes,services,utils}, uploads)
- [ ] Add `server/package.json` scripts and dependencies
- [ ] Add `server/src/server.js` (http + socket.io) and `server/src/app.js` (express app)

## 2) Prisma schema
- [ ] Move/update `schema.prisma` to `server/prisma/schema.prisma`
- [ ] Add/ensure SCANNER role support in schema
- [ ] Ensure QR security fields (ticketId/bookingId/eventId/userId/uniqueToken) and check-in constraints
- [ ] Ensure seat/booking models support row-level locking and seat release

## 3) Database connection + config
- [ ] Implement `src/config/db.js` (Prisma client)
- [ ] Implement `src/config/stripe.js` (Stripe Connect)
- [ ] Implement `src/config/index.js` (env validation)

## 4) Authentication + User management
- [ ] Auth controller: register/login/logout/refresh/forgot/reset/verify-email
- [ ] JWT + refresh token storage model + rotation (as applicable)
- [ ] Role middleware + authorize middleware
- [ ] User controller: profile/get/update/upload/change-password

## 5) Event module
- [ ] Organizer CRUD: create/update/delete/publish/cancel
- [ ] Venue/banner/gallery uploads with Multer

## 6) Ticket/Seat modules
- [ ] Ticket types CRUD + sales window
- [ ] Seat map SVG management + seat CRUD/status transitions

## 7) Booking module
- [ ] Transactional booking + PostgreSQL row-level locking
- [ ] Promo codes + discount engine + dynamic pricing
- [ ] Stripe Checkout session creation
- [ ] Payment success: generate QR tickets + send email
- [ ] Payment failure/expiry: seat release

## 8) QR module + Scanner module
- [ ] Encrypted/signed QR payload generation
- [ ] QR scan API with one-time check-in validation
- [ ] Scanner-only protected routes

## 9) Waitlist
- [ ] Join waitlist (position/hold expiry)
- [ ] Auto promotion on seat release
- [ ] Auto release on expiry

## 10) Refunds
- [ ] Refund endpoint enforcing refund policies
- [ ] Update seats + waitlist promotion

## 11) Analytics
- [ ] Revenue/attendance/daily+monthly sales
- [ ] Ticket category metrics + check-in heatmap

## 12) Production artifacts
- [ ] Swagger/OpenAPI docs
- [ ] Postman collection
- [ ] Prisma migrations + seed (Admin/Organizer/Attendee)
- [ ] Deployment steps for Render/Railway
- [ ] Environment variables list
- [ ] Testing instructions
- [ ] Production checklist

