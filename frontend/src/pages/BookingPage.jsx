import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Minus, Plus, CreditCard, ArrowLeft, Clock, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import SeatMap from '../components/SeatMap';

export default function BookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quantities, setQuantities] = useState({});
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(null);
  
  // Timer Countdown (10 minutes)
  const [timeLeft, setTimeLeft] = useState(600);
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ['event', id],
    queryFn: () => api.get(`/events/${id}`).then((r) => r.data),
  });

  const { data: seatsData } = useQuery({
    queryKey: ['seats', data?.event?.id],
    queryFn: () => api.get(`/tickets/events/${data.event.id}/seats`).then((r) => r.data),
    enabled: !!data?.event?.id,
  });

  const event = data?.event;

  // Auto-allocate or check quantities based on seat clicks
  const handleSeatClick = (seat) => {
    // Determine the general ticket type
    const generalTicketType = event?.ticketTypes?.find(t => t.name === 'General') || event?.ticketTypes?.[0];
    if (!generalTicketType) return;

    setSelectedSeats((prev) => {
      const isSelected = prev.includes(seat.id);
      let nextSeats;
      if (isSelected) {
        nextSeats = prev.filter((id) => id !== seat.id);
      } else {
        nextSeats = [...prev, seat.id];
      }

      // Sync quantity with selected seats count
      setQuantities((prevQty) => ({
        ...prevQty,
        [generalTicketType.id]: nextSeats.length
      }));

      return nextSeats;
    });
  };

  const updateQuantity = (ticketTypeId, delta) => {
    setQuantities((prev) => {
      const current = prev[ticketTypeId] || 0;
      const next = Math.max(0, Math.min(10, current + delta));
      
      // If we manually change quantities, clear selected seats to prevent mismatch
      if (next !== current) {
        setSelectedSeats([]);
      }
      return { ...prev, [ticketTypeId]: next };
    });
  };

  const validatePromo = async () => {
    try {
      const { data: res } = await api.post('/bookings/validate-promo', {
        code: promoCode,
        eventId: event.id,
      });
      setPromoDiscount(res.promoCode);
      toast.success('Promo code applied!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid promo code');
    }
  };

  const removePromo = () => {
    setPromoDiscount(null);
    setPromoCode('');
    toast.success('Promo code removed');
  };

  const bookingMutation = useMutation({
    mutationFn: (payload) => api.post('/bookings', payload),
    onSuccess: ({ data: res }) => {
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      } else {
        toast.success('Booking confirmed!');
        navigate('/wallet');
      }
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Booking failed'),
  });

  const handleCheckout = () => {
    const items = Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));

    if (!items.length) return toast.error('Select at least one ticket');

    bookingMutation.mutate({
      eventId: event.id,
      items,
      promoCode: promoDiscount ? promoCode : undefined,
      seatIds: selectedSeats.length ? selectedSeats : undefined,
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div className="skeleton h-10 w-32" />
        <div className="skeleton h-96 rounded-3xl" />
      </div>
    );
  }

  if (isError || !event) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center">
        <p className="text-gray-500 font-bold mb-4">Event not found or failed to load.</p>
        <button onClick={() => navigate('/events')} className="btn-primary">
          Browse Events
        </button>
      </div>
    );
  }

  const ticketTypes = event.ticketTypes || [];

  const subtotal = ticketTypes.reduce((sum, tt) => {
    const qty = quantities[tt.id] || 0;
    return sum + tt.price * qty;
  }, 0);

  const ticketCount = Object.values(quantities).reduce((s, q) => s + q, 0);
  
  // Convenience Fee (Fixed flat fee)
  const convenienceFee = ticketCount > 0 ? 40 : 0;

  let promoAmount = 0;
  if (promoDiscount) {
    if (promoDiscount.discountType === 'PERCENTAGE') {
      promoAmount = subtotal * (promoDiscount.discountValue / 100);
    } else {
      promoAmount = promoDiscount.discountValue;
    }
  }

  const total = Math.max(0, subtotal + convenienceFee - promoAmount);

  // Retrieve details of selected seats
  const selectedSeatsDetails = seatsData?.seats?.filter(s => selectedSeats.includes(s.id)) || [];

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Top Header Row */}
      <div className="flex items-center justify-between mb-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-600 hover:text-purple-700 font-extrabold transition-colors">
          <ArrowLeft className="w-5 h-5" />
          <span>Back</span>
        </button>
        <h1 className="text-2xl font-black text-gray-900 dark:text-white">Select Seats</h1>
        
        {/* Timer Block */}
        <div className="flex items-center gap-1.5 px-4.5 py-2 bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 rounded-full font-black text-sm border border-purple-100 dark:border-purple-900/50">
          <Clock className="w-4 h-4 shrink-0" />
          <span>{formatTime(timeLeft)}</span>
        </div>
      </div>

      {/* Grid Layout: Left Map, Right checkout details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Seat Layout Map */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem] space-y-6">
            
            {/* Event Summary Banner Preview */}
            <div className="flex items-center gap-4 bg-white dark:bg-gray-850 p-4 rounded-2xl shadow-sm border border-gray-100/50 dark:border-gray-800">
              <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                <img src={event.bannerUrl} alt={event.title} className="w-full h-full object-cover" />
              </div>
              <div>
                <h3 className="font-extrabold text-gray-900 dark:text-white text-base leading-tight">{event.title}</h3>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  {format(new Date(event.startDate), 'dd MMMM, yyyy')} | {event.startTime} | {event.venue.name}
                </p>
              </div>
            </div>

            {/* STAGE & Seat Grid */}
            <div className="space-y-4">
              {seatsData?.seats?.length > 0 ? (
                <div className="w-full">
                  <SeatMap
                    eventId={event.id}
                    seats={seatsData.seats}
                    selectedSeats={selectedSeats}
                    onSeatClick={handleSeatClick}
                  />
                </div>
              ) : (
                <div className="text-center py-12 text-gray-400 font-bold text-sm">
                  Seat selection is not active for this event. You can still purchase general admission tickets on the right.
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Right Side: Order summary & Ticket tiers */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Ticket Tier Counter List */}
          <div className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem] space-y-4">
            <h3 className="font-black text-lg text-gray-900 dark:text-white">Choose Quantity</h3>
            <div className="space-y-3">
              {ticketTypes.map((tt) => (
                <div key={tt.id} className="bg-white dark:bg-gray-850 p-4 rounded-2xl border border-gray-100/50 dark:border-gray-800 flex items-center justify-between shadow-sm">
                  <div>
                    <p className="font-extrabold text-sm text-gray-900 dark:text-white">{tt.name}</p>
                    <p className="text-xs text-purple-700 font-bold mt-0.5">₹{tt.price}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => updateQuantity(tt.id, -1)} className="p-2 rounded-xl bg-gray-50 dark:bg-gray-800 hover:bg-purple-50 dark:hover:bg-purple-950/20 text-gray-700 dark:text-gray-300">
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-black text-sm text-gray-800 dark:text-gray-250">
                      {quantities[tt.id] || 0}
                    </span>
                    <button onClick={() => updateQuantity(tt.id, 1)} className="p-2 rounded-xl bg-gray-50 dark:bg-gray-800 hover:bg-purple-50 dark:hover:bg-purple-950/20 text-gray-700 dark:text-gray-300">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Selected seats list chips */}
          {selectedSeatsDetails.length > 0 && (
            <div className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem] space-y-3">
              <h3 className="font-black text-base text-gray-900 dark:text-white">Selected Seats ({selectedSeatsDetails.length})</h3>
              <div className="flex flex-wrap gap-2">
                {selectedSeatsDetails.map((seat) => (
                  <div key={seat.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 rounded-xl text-xs font-extrabold border border-purple-100 dark:border-purple-900/40 shadow-sm">
                    <span>{seat.row}{seat.number}</span>
                    <button onClick={() => handleSeatClick(seat)} className="hover:text-purple-900 dark:hover:text-purple-100">
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Promo code block */}
          <div className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem] space-y-3">
            <h3 className="font-black text-sm text-gray-900 dark:text-white uppercase tracking-wider">Have a promo code?</h3>
            <div className="flex gap-2">
              <input
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="Enter promo code"
                disabled={!!promoDiscount}
                className="input-field flex-1 py-2.5 text-sm"
              />
              {promoDiscount ? (
                <button onClick={removePromo} className="px-4 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={validatePromo} className="bg-purple-700 hover:bg-purple-800 text-white font-extrabold px-6 rounded-xl transition-colors text-sm">
                  Apply
                </button>
              )}
            </div>
          </div>

          {/* Summary Box */}
          <div className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem] space-y-4">
            <h3 className="font-black text-lg text-gray-900 dark:text-white pb-2 border-b border-gray-150 dark:border-gray-800">Your Order</h3>
            <div className="space-y-3 text-sm font-semibold">
              <div className="flex justify-between text-gray-500">
                <span>{ticketCount} Tickets</span>
                <span>₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Convenience Fee</span>
                <span>₹{convenienceFee}</span>
              </div>
              {promoAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount ({promoCode})</span>
                  <span>-₹{promoAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="h-px bg-gray-150 dark:bg-gray-800 my-1" />
              <div className="flex justify-between font-black text-lg text-gray-900 dark:text-white pt-1">
                <span>Total Amount</span>
                <span>₹{total.toFixed(2)}</span>
              </div>
            </div>
            
            <button
              onClick={handleCheckout}
              disabled={bookingMutation.isPending || ticketCount === 0}
              className="w-full bg-purple-700 hover:bg-purple-800 text-white font-black py-4 rounded-2xl transition-colors shadow-lg hover:shadow-purple-700/20 text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CreditCard className="w-4 h-4" />
              {event.isFree ? 'Confirm Booking' : 'Proceed to Pay'}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
