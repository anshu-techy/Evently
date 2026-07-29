const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Seed Roles:
  // - ADMIN, ORGANIZER, ATTENDEE
  // - SCANNER seed is optional; created if SCANNER role exists.

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: 'REPLACE_PASSWORD_HASH',
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      isVerified: true,
      isOrganizerVerified: false,
    },
  });

  const organizer = await prisma.user.upsert({
    where: { email: 'organizer@example.com' },
    update: {},
    create: {
      email: 'organizer@example.com',
      password: 'REPLACE_PASSWORD_HASH',
      firstName: 'Org',
      lastName: 'Owner',
      role: 'ORGANIZER',
      isVerified: true,
      isOrganizerVerified: true,
    },
  });

  const attendee = await prisma.user.upsert({
    where: { email: 'attendee@example.com' },
    update: {},
    create: {
      email: 'attendee@example.com',
      password: 'REPLACE_PASSWORD_HASH',
      firstName: 'Attendee',
      lastName: 'User',
      role: 'ATTENDEE',
      isVerified: true,
      isOrganizerVerified: false,
    },
  });

  console.log({ adminId: admin.id, organizerId: organizer.id, attendeeId: attendee.id });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

