const { PrismaClient } = require('@prisma/client');

// Central Prisma client instance for the app.
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error', 'warn'],
});

module.exports = prisma;

