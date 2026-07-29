const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'EventHub API — Event Ticketing & RSVP System',
      version: '1.0.0',
      description: `
Production-ready Event Ticketing API built with Node.js, Express, PostgreSQL, and Stripe Connect.

## Features
- JWT Authentication (access + refresh tokens)
- Role-based access control (Admin, Organizer, Attendee, Scanner)
- Event CRUD with ticket tiers, SVG seat maps, galleries
- Booking with PostgreSQL row-level locking
- Stripe Connect payments with multi-party payouts
- Encrypted QR code tickets with scanner validation
- Dynamic pricing, promo codes, group discounts
- Waitlist with automatic promotion
- Real-time seat updates via Socket.io
- Analytics & reporting dashboards
      `,
      contact: {
        name: 'EventHub Team',
        url: 'https://eventhub.example.com',
        email: 'support@eventhub.example.com',
      },
    },
    servers: [
      {
        url: 'http://localhost:5000',
        description: 'Development server',
      },
      {
        url: 'https://api.eventhub.example.com',
        description: 'Production server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Something went wrong' },
            details: { type: 'object', nullable: true },
            stack: { type: 'string', nullable: true, description: 'Stack trace (development only)' },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            email: { type: 'string', format: 'email' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            phone: { type: 'string', nullable: true },
            avatar: { type: 'string', nullable: true },
            role: { type: 'string', enum: ['ADMIN', 'ORGANIZER', 'ATTENDEE', 'SCANNER'] },
            isVerified: { type: 'boolean' },
            isOrganizerVerified: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Event: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            title: { type: 'string' },
            slug: { type: 'string' },
            description: { type: 'string' },
            category: { type: 'string' },
            bannerUrl: { type: 'string', nullable: true },
            startDate: { type: 'string', format: 'date-time' },
            endDate: { type: 'string', format: 'date-time' },
            startTime: { type: 'string' },
            endTime: { type: 'string', nullable: true },
            status: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED'] },
            capacity: { type: 'integer' },
            isFree: { type: 'boolean' },
            refundPolicy: { type: 'string', enum: ['NO_REFUND', 'HOURS_24_BEFORE', 'DAYS_7_BEFORE', 'ANYTIME'] },
            organizerId: { type: 'string', format: 'uuid' },
            venueId: { type: 'string', format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Booking: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            bookingNumber: { type: 'string' },
            userId: { type: 'string', format: 'uuid' },
            eventId: { type: 'string', format: 'uuid' },
            status: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED'] },
            subtotal: { type: 'number' },
            discount: { type: 'number' },
            total: { type: 'number' },
            ticketCount: { type: 'integer' },
            expiresAt: { type: 'string', format: 'date-time', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Ticket: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            ticketNumber: { type: 'string' },
            bookingId: { type: 'string', format: 'uuid' },
            ticketTypeId: { type: 'string', format: 'uuid' },
            seatId: { type: 'string', format: 'uuid', nullable: true },
            isCheckedIn: { type: 'boolean' },
            checkedInAt: { type: 'string', format: 'date-time', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        TicketType: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            eventId: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            description: { type: 'string', nullable: true },
            price: { type: 'number' },
            quantity: { type: 'integer' },
            soldCount: { type: 'integer' },
            saleStart: { type: 'string', format: 'date-time' },
            saleEnd: { type: 'string', format: 'date-time' },
            benefits: { type: 'array', items: { type: 'string' } },
          },
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            bookingId: { type: 'string', format: 'uuid' },
            amount: { type: 'number' },
            platformFee: { type: 'number' },
            organizerPayout: { type: 'number' },
            currency: { type: 'string' },
            status: { type: 'string', enum: ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'] },
            stripePaymentIntentId: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        AnalyticsOverview: {
          type: 'object',
          properties: {
            totalRevenue: { type: 'number' },
            totalTicketsSold: { type: 'integer' },
            totalEvents: { type: 'integer' },
            activeEvents: { type: 'integer' },
            totalUsers: { type: 'integer' },
            totalOrganizers: { type: 'integer' },
            averageTicketPrice: { type: 'number' },
            refundRate: { type: 'number' },
          },
        },
        Seat: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            eventId: { type: 'string', format: 'uuid' },
            row: { type: 'string' },
            number: { type: 'integer' },
            section: { type: 'string', nullable: true },
            status: { type: 'string', enum: ['AVAILABLE', 'RESERVED', 'SOLD', 'DISABLED'] },
            x: { type: 'number', nullable: true },
            y: { type: 'number', nullable: true },
          },
        },
        WaitlistEntry: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            eventId: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            position: { type: 'integer' },
            isActive: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Refund: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            bookingId: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            amount: { type: 'number' },
            reason: { type: 'string' },
            status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'PROCESSED'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        PromoCode: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            code: { type: 'string' },
            discountType: { type: 'string', enum: ['PERCENTAGE', 'FIXED', 'EARLY_BIRD', 'GROUP'] },
            discountValue: { type: 'number' },
            maxUses: { type: 'integer', nullable: true },
            usedCount: { type: 'integer' },
            validFrom: { type: 'string', format: 'date-time' },
            validUntil: { type: 'string', format: 'date-time' },
            isActive: { type: 'boolean' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'user@eventhub.com' },
            password: { type: 'string', format: 'password', example: 'User@123' },
          },
        },
        RegisterRequest: {
          type: 'object',
          required: ['email', 'password', 'firstName', 'lastName'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password', minLength: 8 },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            phone: { type: 'string' },
          },
        },
        CreateBookingRequest: {
          type: 'object',
          required: ['eventId', 'ticketTypeId', 'quantity', 'seatIds'],
          properties: {
            eventId: { type: 'string', format: 'uuid' },
            ticketTypeId: { type: 'string', format: 'uuid' },
            quantity: { type: 'integer', minimum: 1 },
            seatIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
            promoCode: { type: 'string' },
          },
        },
        CreateEventRequest: {
          type: 'object',
          required: ['title', 'slug', 'description', 'category', 'startDate', 'endDate', 'capacity'],
          properties: {
            title: { type: 'string', example: 'Summer Music Festival' },
            slug: { type: 'string', example: 'summer-music-festival-2025' },
            description: { type: 'string' },
            category: { type: 'string', example: 'Music' },
            startDate: { type: 'string', format: 'date-time' },
            endDate: { type: 'string', format: 'date-time' },
            startTime: { type: 'string', example: '10:00' },
            endTime: { type: 'string', example: '23:00' },
            capacity: { type: 'integer', minimum: 1 },
            bannerUrl: { type: 'string' },
            isFree: { type: 'boolean' },
            refundPolicy: { type: 'string', enum: ['NO_REFUND', 'HOURS_24_BEFORE', 'DAYS_7_BEFORE', 'ANYTIME'] },
          },
        },
      },
    },
    tags: [
      { name: 'Auth', description: 'Authentication & authorization endpoints' },
      { name: 'Users', description: 'User profile & account management' },
      { name: 'Events', description: 'Event CRUD & management' },
      { name: 'Bookings', description: 'Ticket booking & reservation' },
      { name: 'Payments', description: 'Stripe payment processing' },
      { name: 'Tickets', description: 'Ticket management & QR validation' },
      { name: 'QR', description: 'QR code scanning & check-in' },
      { name: 'Analytics', description: 'Dashboard & reporting data' },
      { name: 'Refunds', description: 'Refund requests & processing' },
      { name: 'Health', description: 'API health check' },
    ],
  },
  apis: [
    './src/routes/*.routes.js',
    './src/controllers/*.controller.js',
  ],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;

