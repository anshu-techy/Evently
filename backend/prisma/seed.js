const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const users = [
    { email: 'admin@eventhub.com', password: 'Password123!', firstName: 'Admin', lastName: 'User', role: 'ADMIN' },
    { email: 'organizer@eventhub.com', password: 'Password123!', firstName: 'organizer', lastName: 'Organizer', role: 'ORGANIZER', isOrganizerVerified: true },
    { email: 'attendee@eventhub.com', password: 'Password123!', firstName: 'Anshu', lastName: 'Attendee', role: 'ATTENDEE' },
    { email: 'scanner@eventhub.com', password: 'Password123!', firstName: 'Jassi', lastName: 'Scanner', role: 'SCANNER' },
    { email:'anshu@eventhub.com',password:'Password123!',firstname:'kumar',lastName:'anshu',role:'ORGANIZER', isOrganizerVerified: true},
  ];

  const createdUsers = {};
  for (const u of users) {
    const hashed = await bcrypt.hash(u.password, 12);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { password: hashed, role: u.role },
      create: {
        email: u.email,
        password: hashed,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        isVerified: true,
        isOrganizerVerified: u.isOrganizerVerified || false,
      },
    });
    createdUsers[u.role] = user;
  }

  await prisma.organizerProfile.upsert({
    where: { userId: createdUsers.ORGANIZER.id },
    update: {},
    create: {
      userId: createdUsers.ORGANIZER.id,
      companyName: 'Evently Productions',
      bio: 'Premier event organizer',
      website: 'https://evently.com',
      isVerified: true,
    },
  });

  // Venues
  const venue1 = await prisma.venue.upsert({
    where: { id: 'seed-venue-1' },
    update: {},
    create: {
      id: 'seed-venue-1',
      name: 'Grand Convention Center',
      address: '123 Tech Lane, Electronic City',
      city: 'Bangalore',
      state: 'Karnataka',
      country: 'India',
      zipCode: '560100',
      latitude: 12.839,
      longitude: 77.677,
      capacity: 500,
    },
  });

  const venue2 = await prisma.venue.upsert({
    where: { id: 'seed-venue-2' },
    update: {},
    create: {
      id: 'seed-venue-2',
      name: 'D.Y. Patil Stadium',
      address: 'Sector 7, Nerul',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      zipCode: '400706',
      latitude: 19.025,
      longitude: 73.018,
      capacity: 20000,
    },
  });

  const venue3 = await prisma.venue.upsert({
    where: { id: 'seed-venue-3' },
    update: {},
    create: {
      id: 'seed-venue-3',
      name: 'Delhi University',
      address: 'North Campus',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      zipCode: '110007',
      latitude: 28.69,
      longitude: 77.21,
      capacity: 5000,
    },
  });

  const venue4 = await prisma.venue.upsert({
    where: { id: 'seed-venue-4' },
    update: {},
    create: {
      id: 'seed-venue-4',
      name: 'Shaniwar Wada',
      address: 'Shaniwar Peth',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      zipCode: '411030',
      latitude: 18.521,
      longitude: 73.856,
      capacity: 1000,
    },
  });

  // Events list
  const eventsData = [
    {
      title: 'Arijit Singh Live',
      slug: 'arijit-singh-live',
      description: 'Experience the magic of Arijit Singh live in concert! Singing all his soulful melodies and high-energy hits.',
      category: 'Music',
      bannerUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200',
      startDate: new Date('2026-09-20'),
      endDate: new Date('2026-09-20'),
      startTime: '18:00',
      endTime: '22:00',
      status: 'PUBLISHED',
      capacity: 20000,
      venueId: venue2.id,
      price: 1499,
      ticketTypes: [
        { name: 'General', price: 1499, quantity: 15000, benefits: ['Standard Entry', 'Concert Access'] },
        { name: 'VIP', price: 3499, quantity: 5000, benefits: ['Fast-track Entry', 'Front Row Access', 'Free Drink'] }
      ]
    },
    {
      title: 'Tech Summit 2026',
      slug: 'tech-summit-2026',
      description: 'Join industry leaders for the biggest tech conference of the year. Network, learn, and innovate with AI, Web3, and Cloud specialists.',
      category: 'Tech',
      bannerUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200',
      startDate: new Date('2026-10-15'),
      endDate: new Date('2026-10-16'),
      startTime: '09:00',
      endTime: '18:00',
      status: 'PUBLISHED',
      capacity: 500,
      venueId: venue1.id,
      price: 799,
      ticketTypes: [
        { name: 'General', price: 799, quantity: 400, benefits: ['Conference Access', 'Networking Session'] },
        { name: 'VIP', price: 1999, quantity: 100, benefits: ['Front Row', 'Private Lounge', 'Lunch Included'] }
      ]
    },
    {
      title: 'College Fest 2026',
      slug: 'college-fest-2026',
      description: 'The biggest college festival of the year is here! Get ready for an unforgettable experience filled with music, dance, fun, and delicious food stalls.',
      category: 'Cultural',
      bannerUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1200',
      startDate: new Date('2026-11-05'),
      endDate: new Date('2026-11-05'),
      startTime: '10:00',
      endTime: '22:00',
      status: 'PUBLISHED',
      capacity: 5000,
      venueId: venue3.id,
      price: 299,
      ticketTypes: [
        { name: 'General', price: 299, quantity: 4500, benefits: ['Event Access', 'All Stages'] },
        { name: 'VIP', price: 999, quantity: 500, benefits: ['Front Row Access', 'Artist Meet & Greet'] }
      ]
    },
    {
      title: 'Food Carnival',
      slug: 'food-carnival',
      description: 'Taste the best street food, gourmet recipes, and desserts from across the country. Live cooking demos, music, and games.',
      category: 'Food',
      bannerUrl: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=1200',
      startDate: new Date('2026-12-05'),
      endDate: new Date('2026-12-06'),
      startTime: '11:00',
      endTime: '23:00',
      status: 'PUBLISHED',
      capacity: 1000,
      venueId: venue4.id,
      price: 199,
      ticketTypes: [
        { name: 'General', price: 199, quantity: 1000, benefits: ['Entry Voucher', 'Tasting Coupons'] }
      ]
    }
  ];

  for (const eventData of eventsData) {
    const { ticketTypes, price, ...eventFields } = eventData;

    // Delete dependent records first (order matters for FK constraints)
    const existingEvent = await prisma.event.findUnique({ where: { slug: eventFields.slug } });
    if (existingEvent) {
      await prisma.bookingItem.deleteMany({ where: { booking: { eventId: existingEvent.id } } });
      await prisma.booking.deleteMany({ where: { eventId: existingEvent.id } });
      await prisma.ticket.deleteMany({ where: { booking: { eventId: existingEvent.id } } });
    }

    const event = await prisma.event.upsert({
      where: { slug: eventFields.slug },
      update: {
        title: eventFields.title,
        description: eventFields.description,
        category: eventFields.category,
        bannerUrl: eventFields.bannerUrl,
        startDate: eventFields.startDate,
        endDate: eventFields.endDate,
        startTime: eventFields.startTime,
        endTime: eventFields.endTime,
        status: eventFields.status,
        capacity: eventFields.capacity,
        venueId: eventFields.venueId,
      },
      create: {
        ...eventFields,
        organizerId: createdUsers.ORGANIZER.id,
      },
    });

    // Create tickets
    await prisma.ticketType.deleteMany({ where: { eventId: event.id } });
    await prisma.ticketType.createMany({
      data: ticketTypes.map((tt) => ({
        eventId: event.id,
        name: tt.name,
        description: `${tt.name} Ticket`,
        price: tt.price,
        quantity: tt.quantity,
        saleStart: new Date('2026-01-01'),
        saleEnd: eventFields.startDate,
        benefits: tt.benefits,
      })),
    });

    // Create FAQs
    await prisma.eventFAQ.deleteMany({ where: { eventId: event.id } });
    await prisma.eventFAQ.createMany({
      data: [
        { eventId: event.id, question: 'What is the refund policy?', answer: 'Refunds are allowed up to 7 days before the event.', order: 0 },
        { eventId: event.id, question: 'Are outside food and drinks allowed?', answer: 'No, food and beverage stalls are available inside.', order: 1 },
      ],
    });

    // Create Seats (rows A to F, 7 seats per row)
    await prisma.seat.deleteMany({ where: { eventId: event.id } });
    const rows = ['A', 'B', 'C', 'D', 'E', 'F'];
    const seats = [];
    for (const row of rows) {
      for (let num = 1; num <= 7; num++) {
        // Booked some seats for demo
        let status = 'AVAILABLE';
        if (row === 'B' && num === 2) status = 'SOLD';
        if (row === 'C' && num === 3) status = 'SOLD';
        if (row === 'E' && num === 5) status = 'SOLD';

        seats.push({
          eventId: event.id,
          row,
          number: num,
          section: 'Main',
          x: num * 40,
          y: rows.indexOf(row) * 40 + 40,
          status: status,
        });
      }
    }
    await prisma.seat.createMany({ data: seats });
  }

  // Create early bird promo code
  await prisma.promoCode.upsert({
    where: { code: 'EARLY10' },
    update: {},
    create: {
      code: 'EARLY10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      maxUses: 100,
      validFrom: new Date('2026-01-01'),
      validUntil: new Date('2026-12-31'),
    },
  });

  console.log('Seed completed successfully:');
  console.log('  Admin:     admin@eventhub.com / Password123!');
  console.log('  Organizer: organizer@eventhub.com / Password123!');
  console.log('  Attendee:  attendee@eventhub.com / Password123!');
  console.log('  Scanner:   scanner@eventhub.com / Password123!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
