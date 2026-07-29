const { createServer } = require('http');
const { Server } = require('socket.io');

const app = require('./app');
const config = require('./config');
const prisma = require('./config/database');
const { releaseExpiredHolds } = require('./services/waitlist.service');

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: config.clientUrl, credentials: true },
});

app.setIo(io);

io.on('connection', (socket) => {
  socket.on('join:event', (eventId) => {
    socket.join(`event:${eventId}`);
  });

  socket.on('leave:event', (eventId) => {
    socket.leave(`event:${eventId}`);
  });
});

setInterval(async () => {
  try {
    await releaseExpiredHolds();

    const expiredSeats = await prisma.seat.findMany({
      where: { status: 'RESERVED', reservedUntil: { lt: new Date() } },
    });

    if (expiredSeats.length) {
      await prisma.seat.updateMany({
        where: { id: { in: expiredSeats.map((s) => s.id) } },
        data: { status: 'AVAILABLE', reservedBy: null, reservedUntil: null },
      });

      const eventIds = [...new Set(expiredSeats.map((s) => s.eventId))];
      for (const eventId of eventIds) {
        const seats = await prisma.seat.findMany({ where: { eventId } });
        io.to(`event:${eventId}`).emit('seats:updated', seats);
      }
    }
  } catch (err) {
    console.error('Cleanup job error:', err.message);
  }
}, 60000);

const PORT = config.port;
httpServer.listen(PORT, () => {
  console.log(`EventHub API running on port ${PORT}`);
  console.log(`Swagger docs: http://localhost:${PORT}/api/docs`);
});

module.exports = { app, io, httpServer };
