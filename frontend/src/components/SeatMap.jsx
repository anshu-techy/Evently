import { useEffect, useState, useCallback } from 'react';
import { connectSocket } from '../lib/socket';

const SEAT_COLORS = {
  AVAILABLE: '#ffffff',
  SELECTED: '#2563eb',
  SOLD: '#ef4444',
  DISABLED: '#9ca3af',
};

export default function SeatMap({ eventId, seats: initialSeats, selectedSeats, onSeatClick, readOnly = false }) {
  const [seats, setSeats] = useState(initialSeats || []);

  useEffect(() => {
    setSeats(initialSeats || []);
  }, [initialSeats]);

  useEffect(() => {
    const socket = connectSocket();
    socket.emit('join:event', eventId);

    socket.on('seats:updated', setSeats);
    socket.on('seats:reserved', (updated) => {
      setSeats((prev) => {
        const map = new Map(prev.map((s) => [s.id, s]));
        updated.forEach((s) => map.set(s.id, s));
        return Array.from(map.values());
      });
    });
    socket.on('seats:released', (seatIds) => {
      setSeats((prev) =>
        prev.map((s) =>
          seatIds.includes(s.id) ? { ...s, status: 'AVAILABLE', reservedBy: null } : s
        )
      );
    });

    return () => {
      socket.emit('leave:event', eventId);
      socket.off('seats:updated');
      socket.off('seats:reserved');
      socket.off('seats:released');
    };
  }, [eventId]);

  const getSeatColor = useCallback((seat) => {
    if (selectedSeats?.includes(seat.id)) return SEAT_COLORS.SELECTED;
    if (seat.status === 'SOLD') return SEAT_COLORS.SOLD;
    if (seat.status === 'DISABLED') return SEAT_COLORS.DISABLED;
    return SEAT_COLORS.AVAILABLE;
  }, [selectedSeats]);

  const handleClick = (seat) => {
    if (readOnly || seat.status === 'SOLD' || seat.status === 'DISABLED') return;
    onSeatClick?.(seat);
  };

  const maxX = Math.max(...seats.map((s) => s.x || 0), 300);
  const maxY = Math.max(...seats.map((s) => s.y || 0), 250);

  // Group unique rows to show row labels
  const uniqueRows = Array.from(new Set(seats.map(s => s.row))).sort();

  return (
    <div className="w-full flex flex-col items-center">
      {/* Legend */}
      <div className="flex justify-center gap-6 mb-8 flex-wrap text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-md border-2 border-green-500 bg-white" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-md bg-blue-600" />
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-md bg-red-500" />
          <span>Booked</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-md bg-gray-400" />
          <span>Unavailable</span>
        </div>
      </div>

      {/* SVG Viewport */}
      <svg viewBox={`0 0 ${maxX + 60} ${maxY + 70}`} className="w-full max-w-lg mx-auto">
        
        {/* STAGE Arc Shape */}
        <path 
          d={`M 40,40 Q ${(maxX + 60) / 2},-10 ${maxX + 20},40`}
          fill="none" 
          stroke="#e5e7eb" 
          strokeWidth="6" 
          strokeLinecap="round"
          className="dark:stroke-gray-800"
        />
        <path 
          d={`M 50,38 Q ${(maxX + 60) / 2},0 ${maxX + 10},38`}
          fill="#f3f4f6" 
          opacity="0.9"
          className="dark:fill-gray-900"
        />
        <text x={(maxX + 60) / 2} y="30" textAnchor="middle" className="fill-gray-400 dark:fill-gray-500 text-[10px] font-black tracking-widest">
          STAGE
        </text>

        {/* Row Labels (A, B, C, etc.) */}
        {uniqueRows.map((row) => {
          const seatInRow = seats.find(s => s.row === row);
          const yPos = seatInRow ? (seatInRow.y || 0) + 50 : 50;
          return (
            <text
              key={row}
              x="15"
              y={yPos + 4}
              textAnchor="middle"
              className="fill-gray-400 dark:fill-gray-500 text-xs font-black"
            >
              {row}
            </text>
          );
        })}

        {/* Seats Group */}
        {seats.map((seat) => {
          const isSelected = selectedSeats?.includes(seat.id);
          const color = getSeatColor(seat);
          
          return (
            <g key={seat.id} onClick={() => handleClick(seat)} className={readOnly ? '' : 'cursor-pointer group'}>
              <rect
                x={(seat.x || 0) + 10}
                y={(seat.y || 0) + 36}
                width="28"
                height="28"
                rx="6"
                fill={color}
                stroke={isSelected ? '#2563eb' : seat.status === 'AVAILABLE' ? '#22c55e' : 'transparent'}
                strokeWidth={isSelected || seat.status === 'AVAILABLE' ? '2' : '0'}
                className="transition-all duration-200 group-hover:opacity-90"
              />
              <text
                x={(seat.x || 0) + 24}
                y={(seat.y || 0) + 53}
                textAnchor="middle"
                className={`text-[9px] font-extrabold select-none pointer-events-none ${
                  isSelected || seat.status === 'SOLD' ? 'fill-white' : 'fill-gray-700 dark:fill-gray-300'
                }`}
              >
                {seat.number}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
