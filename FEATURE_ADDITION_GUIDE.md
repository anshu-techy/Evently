# Feature Addition Guide — EventHub

A comprehensive guide for adding new features to the EventHub event ticketing platform.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Feature Addition Pipeline (8 Steps)](#2-feature-addition-pipeline-8-steps)
3. [Code Templates](#3-code-templates)
4. [Best Practices](#4-best-practices)
5. [Reliability & Scalability Checklist](#5-reliability--scalability-checklist)
6. [Testing Guide](#6-testing-guide)
7. [Deployment Checklist](#7-deployment-checklist)

---

## 1. Architecture Overview

### Backend (Node.js + Express)

```
backend/server/
├── prisma/
│   └── schema.prisma          # Database models, enums, indexes
├── src/
│   ├── config/
│   │   ├── index.js           # Environment config + validation
│   │   ├── db.js              # Prisma client singleton
│   │   ├── stripe.js          # Stripe SDK client
│   │   └── swagger.js         # OpenAPI spec generation
│   ├── controllers/           # HTTP request handlers (thin — call services)
│   ├── middleware/             # Auth, roles, validation, logging, rate-limit
│   ├── routes/                # Express Router definitions
│   ├── services/              # Business logic layer (pure functions)
│   │   ├── cache.service.js   # Redis caching helpers
│   │   ├── queue.service.js   # BullMQ async task queues
│   │   ├── email.service.js   # Nodemailer transport
│   │   └── qr.service.js     # AES-256-GCM QR encryption
│   ├── utils/                 # Helpers (JWT, response, AppError, logger)
│   └── validations/           # express-validator rules
├── uploads/                   # Multer file uploads
└── logs/                      # Winston log files (auto-created)
```

### Frontend (React + Vite)

```
frontend/src/
├── components/                # Reusable UI components
├── pages/                     # Route-level page components
├── context/                   # AuthContext, ThemeContext
├── lib/
│   ├── api.js                 # Axios instance with interceptors
│   └── socket.js              # Socket.io client
└── hooks/                     # Custom React hooks
```

### Data Flow

```
HTTP Request
    → Express Router (routes/)
        → Middleware chain (auth, validation, rate-limit)
            → Controller (controllers/)
                → Service (services/) [business logic]
                    → Prisma ORM → PostgreSQL
                    → Redis cache
                    → BullMQ queues (async)
                    → Stripe API
                ← Response
        ← Error Handler (errorHandler)
```

---

## 2. Feature Addition Pipeline (8 Steps)

### Step 1: Database Schema (`prisma/schema.prisma`)

Define your models, enums, relations, and indexes.

**Rules:**
- Always add `@@index()` for frequently queried fields
- Use `@default(uuid())` for IDs
- Use `@db.Text` for large string fields
- Set `onDelete: Cascade` for child relations
- Add `@@unique([field1, field2])` for composite unique constraints

```prisma
enum DiscountType {
  PERCENTAGE
  FIXED
  EARLY_BIRD
  GROUP
}

model PromoCode {
  id            String       @id @default(uuid())
  eventId       String?
  code          String       @unique
  discountType  DiscountType
  discountValue Float
  maxUses       Int?
  usedCount     Int          @default(0)
  minTickets    Int          @default(1)
  validFrom     DateTime
  validUntil    DateTime
  isActive      Boolean      @default(true)
  createdAt     DateTime     @default(now())

  event         Event?       @relation(fields: [eventId], references: [id], onDelete: Cascade)
  bookings      Booking[]

  @@index([code])
  @@index([eventId])
}
```

### Step 2: Environment Config (`src/config/index.js`)

Add new env vars with `required()` or `optional()` helpers.

```js
newFeature: {
  apiKey: optional('NEW_FEATURE_API_KEY', ''),
  endpoint: optional('NEW_FEATURE_ENDPOINT', 'https://api.example.com'),
  timeout: Number(optional('NEW_FEATURE_TIMEOUT_MS', 5000)),
},
```

Update `.env.example` with the new variables.

### Step 3: Service Layer (`src/services/`)

Business logic goes here. Services are pure JavaScript modules that:
- Accept plain data, return plain data
- Use Prisma for database operations
- Throw `AppError` for business rule violations
- Use cache service for frequently accessed data
- Use queue service for async processing

**Template:**
```js
// src/services/example.service.js
const prisma = require('../config/db');
const cache = require('./cache.service');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

/**
 * Create a new resource.
 * @param {Object} data - Input data
 * @param {string} userId - Creator user ID
 * @returns {Promise<Object>} Created resource
 */
async function create(data, userId) {
  // 1. Validate business rules
  if (!data.name) {
    throw new AppError('Name is required', 400);
  }

  // 2. Check for duplicates
  const existing = await prisma.example.findUnique({ where: { name: data.name } });
  if (existing) {
    throw new AppError('Resource with this name already exists', 409);
  }

  // 3. Create in database
  const resource = await prisma.example.create({
    data: {
      ...data,
      createdById: userId,
    },
  });

  // 4. Invalidate related cache
  await cache.clearPattern('examples:*');

  // 5. Enqueue async job if needed
  // const { sendNotificationJob } = require('./queue.service');
  // await sendNotificationJob({ userId, type: 'EXAMPLE_CREATED', title: 'New Example', message });

  logger.info('Example created', { id: resource.id, userId });

  return resource;
}

/**
 * Get resource by ID (with caching).
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function getById(id) {
  // Try cache first
  const cacheKey = `example:${id}`;
  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  // Query database
  const resource = await prisma.example.findUnique({
    where: { id },
    include: { creator: { select: { id: true, firstName: true, lastName: true } } },
  });

  if (!resource) {
    throw new AppError('Example not found', 404);
  }

  // Cache for 5 minutes
  await cache.set(cacheKey, resource, 300);

  return resource;
}

/**
 * List resources with pagination and filters.
 * @param {Object} filters - { search, status, page, limit }
 * @returns {Promise<{data: Array, pagination: Object}>}
 */
async function list(filters = {}) {
  const { search, status, page = 1, limit = 20 } = filters;
  const skip = (page - 1) * limit;

  const where = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (status) where.status = status;

  const [data, total] = await Promise.all([
    prisma.example.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.example.count({ where }),
  ]);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

/**
 * Update resource.
 */
async function update(id, data, userId) {
  const resource = await prisma.example.update({
    where: { id },
    data: { ...data, updatedById: userId },
  });

  await cache.del(`example:${id}`);
  await cache.clearPattern('examples:*');

  return resource;
}

/**
 * Delete resource.
 */
async function remove(id) {
  await prisma.example.delete({ where: { id } });
  await cache.del(`example:${id}`);
  await cache.clearPattern('examples:*');
}

module.exports = {
  create,
  getById,
  list,
  update,
  remove,
};
```

### Step 4: Controller Layer (`src/controllers/`)

Controllers are **thin wrappers** that:
- Extract data from `req` (body, params, query, user)
- Call service functions
- Send response via `response.js` helpers (`ok`, `fail`)
- Pass errors to `next(err)`

**Template:**
```js
// src/controllers/example.controller.js
const exampleService = require('../services/example.service');
const { ok } = require('../utils/response');

async function create(req, res, next) {
  try {
    const data = await exampleService.create(req.body, req.user.id);
    return ok(res, data, 201);
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const data = await exampleService.getById(req.params.id);
    return ok(res, data);
  } catch (err) {
    return next(err);
  }
}

async function list(req, res, next) {
  try {
    const result = await exampleService.list(req.query);
    return ok(res, result);
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = await exampleService.update(req.params.id, req.body, req.user.id);
    return ok(res, data);
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    await exampleService.remove(req.params.id);
    return ok(res, { message: 'Deleted successfully' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  create,
  getById,
  list,
  update,
  remove,
};
```

### Step 5: Routes (`src/routes/`)

Define endpoints, attach middleware, link to controllers.

**Template:**
```js
// src/routes/example.routes.js
const express = require('express');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate');
const { body, param, query } = require('express-validator');
const exampleController = require('../controllers/example.controller');

const router = express.Router();

/**
 * @openapi
 * /api/examples:
 *   get:
 *     tags: [Examples]
 *     summary: List all examples
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of examples
 *       401:
 *         description: Unauthorized
 */
router.get('/', authenticate, exampleController.list);

/**
 * @openapi
 * /api/examples/{id}:
 *   get:
 *     tags: [Examples]
 *     summary: Get example by ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Example details
 *       404:
 *         description: Not found
 */
router.get('/:id', authenticate, validate([
  param('id').isUUID().withMessage('Invalid ID'),
]), exampleController.getById);

/**
 * @openapi
 * /api/examples:
 *   post:
 *     tags: [Examples]
 *     summary: Create a new example
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *     responses:
 *       201:
 *         description: Created
 *       400:
 *         description: Validation error
 */
router.post('/', authenticate, authorize('ADMIN', 'ORGANIZER'), validate([
  body('name').notEmpty().withMessage('Name is required'),
  body('description').optional().isString(),
]), exampleController.create);

router.put('/:id', authenticate, authorize('ADMIN'), validate([
  param('id').isUUID(),
]), exampleController.update);

router.delete('/:id', authenticate, authorize('ADMIN'), validate([
  param('id').isUUID(),
]), exampleController.remove);

module.exports = router;
```

### Step 6: Validation (`src/middleware/validate.js`)

Validation middleware already exists. Use `express-validator` in routes.

### Step 7: Register in App (`src/app.js`)

Add the new route file to the app.

```js
const exampleRoutes = require('./routes/example.routes');
// ...
app.use('/api/examples', exampleRoutes);
```

### Step 8: Frontend Integration

**API Client:** `frontend/src/lib/api.js`

```js
// Example API functions
export const exampleApi = {
  list: (params) => api.get('/examples', { params }),
  getById: (id) => api.get(`/examples/${id}`),
  create: (data) => api.post('/examples', data),
  update: (id, data) => api.put(`/examples/${id}`, data),
  delete: (id) => api.delete(`/examples/${id}`),
};
```

**React Query Hook:**

```jsx
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { exampleApi } from '../lib/api';

export function useExamples(filters) {
  return useQuery({
    queryKey: ['examples', filters],
    queryFn: () => exampleApi.list(filters).then(r => r.data),
  });
}

export function useCreateExample() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => exampleApi.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['examples'] }),
  });
}
```

---

## 3. Code Templates

### New Service Template
```js
const prisma = require('../config/db');
const cache = require('./cache.service');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

async function create(data, userId) { /* ... */ }
async function getById(id) { /* ... */ }
async function list(filters) { /* ... */ }
async function update(id, data, userId) { /* ... */ }
async function remove(id) { /* ... */ }

module.exports = { create, getById, list, update, remove };
```

### Async Job with BullMQ
```js
const { sendEmailJob, generateQRJob, sendNotificationJob } = require('../services/queue.service');

// In your service after creating a resource:
await sendNotificationJob({
  userId: user.id,
  type: 'IN_APP',
  title: 'Resource Created',
  message: `Your resource has been created successfully`,
  metadata: { resourceId: resource.id },
});
```

### Cache Pattern
```js
const cacheKey = `resource:${id}`;

// Get (with cache-aside)
const cached = await cache.get(cacheKey);
if (cached) return cached;
const data = await prisma.resource.findUnique({ where: { id } });
await cache.set(cacheKey, data, 300); // 5 min TTL
return data;

// Invalidate on write
await cache.del(`resource:${id}`);
await cache.clearPattern('resources:*');
```

---

## 4. Best Practices

### Backend
- **Error Handling:** Always throw `AppError` with appropriate status codes (400, 404, 409, 401, 403, 500)
- **Logging:** Use `logger.info/warn/error()` instead of `console.log`
- **Database:** Use Prisma transactions (`$transaction`) for multi-step operations
- **Row Locking:** Use `SELECT ... FOR UPDATE` for seat/booking operations
- **Validation:** Always validate input with express-validator
- **Async:** Use BullMQ queues for any operation that takes >500ms (email, QR, PDF)
- **Caching:** Cache frequently accessed, rarely changed data (event lists, categories)
- **Idempotency:** For payment webhooks and critical operations

### Frontend
- **State Management:** Use React Query for server state, Context for client state
- **Error States:** Always handle loading, error, and empty states in components
- **Pagination:** Use cursor or offset pagination for large lists
- **Optimistic Updates:** Use `onMutate` in React Query for instant UI feedback
- **Real-time:** Use Socket.io for seat updates, booking confirmations

### Security
- All routes except auth should use `authenticate` middleware
- Role-specific routes need `authorize('ADMIN', 'ORGANIZER')`
- Rate limit public endpoints more aggressively
- Never expose internal IDs in error messages
- Use QR encryption (AES-256-GCM) for ticket tokens
- Validate Stripe webhook signatures

---

## 5. Reliability & Scalability Checklist

### Performance
- [ ] Add database indexes for new query patterns
- [ ] Use Redis caching for frequently read data
- [ ] Offload heavy tasks to BullMQ queues
- [ ] Implement pagination for all list endpoints
- [ ] Use connection pooling (Prisma + PgBouncer)
- [ ] Set appropriate rate limits per endpoint

### Reliability
- [ ] Add retry logic for external API calls
- [ ] Implement graceful shutdown (SIGTERM/SIGINT)
- [ ] Use database transactions for atomicity
- [ ] Add health check endpoint for liveness probes
- [ ] Set up monitoring alerts (Sentry, Datadog)
- [ ] Implement idempotency keys for payments
- [ ] Add circuit breakers for Stripe/Email failures

### Scalability
- [ ] Use Redis for Socket.io adapter (horizontal scaling)
- [ ] Offline processing with BullMQ (decouple sync/async)
- [ ] Read replicas for analytics queries
- [ ] CDN for static assets (event banners, gallery images)
- [ ] Database read replicas for reporting
- [ ] Containerize with Docker for orchestration

---

## 6. Testing Guide

### Run Tests
```bash
# Backend
cd backend/server
npm test                    # Run all tests
npm run test:watch          # Watch mode
npm run test:coverage       # With coverage report

# Frontend
cd frontend
npm test
```

### Test Structure
```
__tests__/
├── unit/
│   ├── services/
│   │   └── example.service.test.js
│   └── utils/
├── integration/
│   ├── auth.test.js
│   └── events.test.js
└── fixtures/
    └── seed.js
```

### Example Test
```js
const { createExample } = require('../../src/services/example.service');
const prisma = require('../../src/config/db');

describe('Example Service', () => {
  beforeEach(async () => {
    await prisma.example.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should create an example', async () => {
    const data = await createExample({ name: 'Test' }, 'user-id');
    expect(data).toHaveProperty('id');
    expect(data.name).toBe('Test');
  });

  it('should throw on duplicate name', async () => {
    await createExample({ name: 'Test' }, 'user-id');
    await expect(createExample({ name: 'Test' }, 'user-id'))
      .rejects.toThrow('already exists');
  });
});
```

---

## 7. Deployment Checklist

### Pre-Deployment
- [ ] Run all tests (`npm test`)
- [ ] Run Prisma migrations (`npx prisma migrate deploy`)
- [ ] Set `NODE_ENV=production`
- [ ] Generate strong secrets for `JWT_SECRET`, `JWT_REFRESH_SECRET`, `QR_SECRET`
- [ ] Configure PostgreSQL with SSL and connection pooling
- [ ] Set up Stripe webhook endpoint
- [ ] Configure SMTP for emails
- [ ] Set up Redis (required for queues and caching)
- [ ] Configure CDN for asset delivery

### Environment Variables Required
| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `JWT_SECRET` | JWT signing secret | Yes |
| `JWT_REFRESH_SECRET` | Refresh token secret | Yes |
| `QR_SECRET` | QR encryption key | Yes |
| `STRIPE_SECRET_KEY` | Stripe API key | Yes |
| `STRIPE_WEBHOOK_SECRET` | Webhook signing secret | Yes |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` | Email credentials | Yes |
| `REDIS_URL` | Redis connection string | Recommended |
| `CLIENT_URL` | Frontend URL (CORS) | Yes |
| `SENTRY_DSN` | Error monitoring | Optional |
| `CDN_BASE_URL` | CDN for uploads | Optional |

### Monitoring
- Application: Sentry (errors), Datadog/NewRelic (APM)
- Server: PM2 or Docker healthchecks
- Database: pgAdmin, Prisma Studio
- Queue: BullMQ Dashboard
- Uptime: UptimeRobot, Better Uptime

---

## Quick Reference

```bash
# Backend
npm run dev           # Start dev server (nodemon)
npm start             # Start production
npm run db:seed       # Seed database
npx prisma studio     # Open DB browser
npx prisma migrate dev # Create migration

# Visit docs
http://localhost:5000/api/docs   # Swagger UI
http://localhost:5000/api/health  # Health check
```

