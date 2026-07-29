import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Calendar, MapPin, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate, Link } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function WalletPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => api.get('/tickets/wallet').then((r) => r.data),
  });

  const downloadPDF = async (ticketId) => {
    const response = await api.get(`/tickets/${ticketId}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `ticket-${ticketId}.pdf`;
    link.click();
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 space-y-6">
        <div className="skeleton h-60 rounded-3xl" />
        <div className="skeleton h-60 rounded-3xl" />
      </div>
    );
  }

  // Group tickets by booking number so if there are multiple tickets in the same booking they are grouped,
  // or just show each ticket individually in the premium card layout
  const tickets = data?.tickets || [];

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-650 hover:text-purple-700 font-extrabold transition-colors">
          <ArrowLeft className="w-5 h-5" />
          <span>Back</span>
        </button>
        <h1 className="text-2xl font-black text-gray-900 dark:text-white">My Tickets</h1>
        <div className="w-12 h-12" /> {/* spacer */}
      </div>

      {!tickets.length ? (
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-[2rem] p-16 text-center">
          <p className="text-gray-500 font-bold mb-4">You don't have any tickets yet.</p>
          <Link to="/events" className="inline-flex bg-purple-700 text-white font-bold px-8 py-3 rounded-full hover:bg-purple-800 transition-colors">
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {tickets.map((ticket) => {
            const event = ticket.booking.event;
            const eventDate = new Date(event.startDate);
            const formattedDate = format(eventDate, 'dd MMMM, yyyy');
            const seatText = ticket.seat ? `${ticket.seat.row}${ticket.seat.number}` : 'GA';

            return (
              <div 
                key={ticket.id} 
                className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[2.5rem] overflow-hidden shadow-sm flex flex-col"
              >
                {/* Purple Card Header / Ticket Top Banner */}
                <div className="bg-purple-700 text-white px-8 py-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative">
                  <div className="space-y-1">
                    <span className="text-xs uppercase tracking-widest font-black text-purple-250 bg-purple-800/40 px-3 py-1 rounded-full border border-purple-600/30">
                      Event Ticket
                    </span>
                    <h3 className="text-xl font-black tracking-tight pt-1">{event.title}</h3>
                    <p className="text-xs text-purple-200 font-semibold">
                      {formattedDate} | {event.startTime} | {event.venue.name}
                    </p>
                  </div>
                  {ticket.isCheckedIn && (
                    <span className="px-4 py-1.5 bg-green-500/20 text-green-300 border border-green-500/30 text-xs font-black uppercase tracking-wider rounded-full">
                      Entry Successful
                    </span>
                  )}
                </div>

                {/* Ticket Details Panel */}
                <div className="p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-gray-50/50 dark:bg-gray-900/50">
                  
                  {/* Left Column: Key-Value details */}
                  <div className="md:col-span-8 grid grid-cols-2 gap-y-6 gap-x-4">
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Attendee Name</p>
                      <p className="font-extrabold text-gray-800 dark:text-gray-200 text-base">
                        {user?.firstName || 'Anshu'} {user?.lastName || 'Kumar'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Ticket Tier</p>
                      <p className="font-extrabold text-purple-700 text-base">
                        {ticket.ticketType.name}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Seat Number</p>
                      <p className="font-extrabold text-gray-850 dark:text-gray-200 text-base">
                        {seatText}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Ticket ID</p>
                      <p className="font-extrabold text-gray-850 dark:text-gray-250 text-sm font-mono">
                        {ticket.ticketNumber || ticket.id.substring(0, 10).toUpperCase()}
                      </p>
                    </div>
                  </div>

                  {/* Right Column: QR Code view */}
                  <div className="md:col-span-4 flex flex-col items-center justify-center p-4 bg-white dark:bg-gray-850 border border-gray-150 dark:border-gray-800 rounded-3xl shadow-inner">
                    <QRCodeSVG 
                      value={ticket.qrCodeData || ticket.qrToken} 
                      size={130} 
                      level="H"
                      className="dark:bg-white p-2.5 rounded-xl"
                    />
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-3">Scan at Entry</span>
                  </div>

                </div>

                {/* Card Footer: Actions */}
                <div className="px-8 py-5 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-850 flex justify-end">
                  <button
                    onClick={() => downloadPDF(ticket.id)}
                    className="bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/20 dark:hover:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-black px-6 py-3 rounded-2xl transition-colors text-xs flex items-center gap-2 border border-purple-100 dark:border-purple-900/30"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Ticket (PDF)</span>
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
