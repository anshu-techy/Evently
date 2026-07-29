import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Clock, Users, Share2, Heart, Ticket, ArrowLeft, Check, Sparkles } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import SeatMap from '../components/SeatMap';

// Artist data maps
const artistsMap = {
  Music: [
    { name: 'Arijit Singh', role: 'Singer', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' },
    { name: 'DJ Chetas', role: 'DJ', img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150' },
    { name: 'Neha Kakkar', role: 'Singer', img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' },
    { name: 'King', role: 'Rapper', img: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150' },
    { name: 'Badshah', role: 'Rapper', img: 'https://images.unsplash.com/photo-1489980508314-941910ded1f4?w=150' }
  ],
  Tech: [
    { name: 'Jensen Huang', role: 'Keynote', img: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150' },
    { name: 'Satya Nadella', role: 'Speaker', img: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150' },
    { name: 'Sam Altman', role: 'Panelist', img: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150' }
  ],
  Food: [
    { name: 'Ranveer Brar', role: 'Chef', img: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=150' },
    { name: 'Vikas Khanna', role: 'Chef', img: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=150' }
  ]
};

const highlightsMap = {
  Music: ['Live Concerts', 'DJ Night', 'Sound & Light Show', 'VIP Lounges', 'Food Stalls', 'Celebrity Appearances', 'Many More Surprises'],
  Tech: ['Keynote Speeches', 'AI & Web3 Workshops', 'Networking Lounge', 'Startup Pitches', 'Developer Hackathons', 'Product Launch Demos'],
  Food: ['Street Food Zones', 'Gourmet Tastings', 'Live Cooking Demos', 'Dessert Corner', 'Folk Dance Show', 'Eating Competitions'],
  Cultural: ['Dance Performances', 'Drama & Skits', 'Fashion Show', 'Fun Games', 'Food Stalls', 'Many More Surprises']
};

export default function EventDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: () => api.get(`/events/${id}`).then((r) => r.data),
  });

  const { data: seatsData } = useQuery({
    queryKey: ['seats', data?.event?.id],
    queryFn: () => api.get(`/tickets/events/${data.event.id}/seats`).then((r) => r.data),
    enabled: !!data?.event?.id,
  });

  const event = data?.event;

  const handleFavorite = async () => {
    if (!user) return navigate('/login');
    try {
      const { data: res } = await api.post('/favorites', { eventId: event.id });
      toast.success(res.favorited ? 'Added to favorites' : 'Removed from favorites');
    } catch {
      toast.error('Failed to update favorites');
    }
  };

  const handleShare = () => {
    navigator.share?.({
      title: event.title,
      url: window.location.href,
    }) || navigator.clipboard.writeText(window.location.href).then(() => toast.success('Link copied!'));
  };

  const handleWaitlist = async () => {
    if (!user) return navigate('/login');
    try {
      await api.post('/waitlist', { eventId: event.id });
      toast.success('Added to waitlist!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join waitlist');
    }
  };

  const handleBookNow = () => {
    const bookPath = `/events/${event.slug || event.id}/book`;
    if (!user) {
      toast.error('Please sign in to book tickets');
      navigate('/login', { state: { from: { pathname: bookPath } } });
      return;
    }
    navigate(bookPath);
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div className="skeleton h-96 rounded-3xl" />
        <div className="skeleton h-12 w-1/2" />
        <div className="skeleton h-6 w-1/3" />
      </div>
    );
  }

  if (!event) return <div className="text-center py-20 font-bold text-gray-500">Event not found</div>;

  const minPrice = event.ticketTypes?.length
    ? Math.min(...event.ticketTypes.map((t) => t.price))
    : 0;

  const dateObj = new Date(event.startDate);
  const dayNum = dateObj.getDate().toString().padStart(2, '0');
  const monthName = dateObj.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const fullDate = format(dateObj, 'dd MMMM, yyyy');

  // Simulated Rating
  const getRating = (title) => {
    if (title.includes('Arijit')) return '4.7 (2.3K)';
    if (title.includes('Tech Summit')) return '4.6 (1.5K)';
    if (title.includes('College Fest')) return '4.7 (2.3K)';
    if (title.includes('Food')) return '4.5 (800)';
    return '4.5 (200)';
  };
  const ratingText = getRating(event.title);

  // Category specific details
  const artists = artistsMap[event.category] || artistsMap.Music;
  const highlights = highlightsMap[event.category] || highlightsMap.Cultural;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Top Bar breadcrumbs & controls */}
      <div className="flex items-center justify-between mb-6 text-sm text-gray-500">
        <div className="flex items-center gap-2">
          <Link to="/" className="hover:text-purple-700 font-medium">Home</Link>
          <span>/</span>
          <Link to="/events" className="hover:text-purple-700 font-medium">Events</Link>
          <span>/</span>
          <span className="text-gray-900 dark:text-white font-extrabold">{event.title}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleShare} className="p-2 rounded-full border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors">
            <Share2 className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
          <button onClick={handleFavorite} className="p-2 rounded-full border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors">
            <Heart className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
        
        {/* Large Banner Image */}
        <div className="relative h-[250px] md:h-[450px] rounded-[2rem] overflow-hidden shadow-md">
          <img
            src={event.bannerUrl || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200'}
            alt={event.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>

        {/* Info Header Box */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-gray-100 dark:border-gray-900">
          <div className="flex items-start gap-4">
            {/* Date block */}
            <div className="bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/50 rounded-2xl p-3 flex flex-col items-center justify-center shrink-0 w-16 h-20 shadow-sm">
              <span className="text-2xl font-black text-purple-700 leading-none">{dayNum}</span>
              <span className="text-xs font-black text-purple-700 uppercase tracking-widest mt-1">{monthName}</span>
            </div>
            
            <div className="space-y-1.5">
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white leading-tight">
                {event.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-purple-600" />
                  <span className="font-semibold text-gray-700 dark:text-gray-300">{event.venue.name}, {event.venue.city}</span>
                </div>
                <span>•</span>
                <span className="font-bold text-amber-500 flex items-center gap-0.5">⭐ {ratingText}</span>
              </div>
            </div>
          </div>

          {/* Pricing & Booking */}
          <div className="flex items-center gap-6 shrink-0 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0">
            <div className="flex flex-col">
              <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Ticket Price</span>
              <span className="text-2xl font-black text-purple-700">₹{minPrice} <span className="text-sm font-medium text-gray-400">Onwards</span></span>
            </div>
            
            {event.isSoldOut ? (
              <button onClick={handleWaitlist} className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-black px-8 py-4 rounded-2xl transition-colors shadow-sm text-sm">
                Join Waitlist
              </button>
            ) : (
              <button
                type="button"
                onClick={handleBookNow}
                className="bg-purple-700 hover:bg-purple-800 text-white font-black px-10 py-4 rounded-2xl transition-colors shadow-lg hover:shadow-purple-700/20 text-sm flex items-center gap-2"
              >
                Book Now
              </button>
            )}
          </div>
        </div>

        {/* 2 Column Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-8">
            
            {/* Event Description */}
            <div className="space-y-4">
              <h2 className="text-2xl font-black text-gray-900 dark:text-white">About Event</h2>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed text-base whitespace-pre-line">
                {event.description}
              </p>
            </div>

            {/* Event Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Date</p>
                  <p className="font-extrabold text-gray-850 dark:text-gray-200 text-sm">{fullDate}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Time</p>
                  <p className="font-extrabold text-gray-850 dark:text-gray-200 text-sm">{event.startTime} {event.endTime ? `- ${event.endTime}` : ''}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Venue</p>
                  <p className="font-extrabold text-gray-850 dark:text-gray-200 text-sm line-clamp-1">{event.venue.name}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Capacity</p>
                  <p className="font-extrabold text-gray-850 dark:text-gray-200 text-sm">{event.capacity} Seats</p>
                </div>
              </div>
            </div>

            {/* Highlights */}
            {highlights && (
              <div className="space-y-4">
                <h2 className="text-2xl font-black text-gray-900 dark:text-white">Highlights</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {highlights.map((highlight, index) => (
                    <div key={index} className="flex items-center gap-2 text-gray-650 dark:text-gray-300">
                      <div className="w-5 h-5 rounded-full bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span className="font-semibold text-sm">{highlight}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Artists */}
            {artists && (
              <div className="space-y-4 pt-4">
                <h2 className="text-2xl font-black text-gray-900 dark:text-white">Artists</h2>
                <div className="flex flex-wrap gap-6">
                  {artists.map((artist, index) => (
                    <div key={index} className="flex flex-col items-center space-y-2">
                      <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-purple-100 shadow-sm">
                        <img src={artist.img} alt={artist.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="text-center">
                        <p className="font-extrabold text-sm text-gray-900 dark:text-white">{artist.name}</p>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{artist.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive Seat Map */}
            {seatsData?.seats?.length > 0 && (
              <div className="space-y-4 pt-4">
                <h2 className="text-2xl font-black text-gray-900 dark:text-white">Seat Layout Preview</h2>
                <div className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem]">
                  <SeatMap eventId={event.id} seats={seatsData.seats} readOnly />
                </div>
              </div>
            )}

            {/* FAQs */}
            {event.faqs?.length > 0 && (
              <div className="space-y-4 pt-4">
                <h2 className="text-2xl font-black text-gray-900 dark:text-white">FAQs</h2>
                <div className="space-y-4">
                  {event.faqs.map((faq) => (
                    <div key={faq.id} className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-850 p-6 rounded-2xl">
                      <h3 className="font-extrabold text-base text-gray-900 dark:text-white">{faq.question}</h3>
                      <p className="text-gray-500 dark:text-gray-400 text-sm mt-2 leading-relaxed">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar map / venue card */}
          <div className="space-y-6">
            {event.venue.latitude && (
              <div className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-[2rem] space-y-4">
                <h3 className="font-black text-lg text-gray-900 dark:text-white">Venue Location</h3>
                <div className="rounded-2xl overflow-hidden h-60 shadow-inner">
                  <iframe
                    title="Venue location map"
                    className="w-full h-full"
                    loading="lazy"
                    src={`https://maps.google.com/maps?q=${event.venue.latitude},${event.venue.longitude}&z=15&output=embed`}
                  />
                </div>
                <div className="text-xs text-gray-400 leading-relaxed font-semibold">
                  <span className="block font-black text-gray-700 dark:text-gray-300 mb-1">{event.venue.name}</span>
                  {event.venue.address}, {event.venue.city}, {event.venue.state}, {event.venue.country}
                </div>
              </div>
            )}
            
            {/* Ticket Types Sidebar List */}
            <div className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-[2rem] space-y-4">
              <h3 className="font-black text-lg text-gray-900 dark:text-white">Available Tiers</h3>
              <div className="space-y-3">
                {event.ticketTypes?.map((tt) => (
                  <div key={tt.id} className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4.5 rounded-2xl flex justify-between items-center shadow-sm">
                    <div>
                      <p className="font-extrabold text-gray-900 dark:text-white text-sm">{tt.name}</p>
                      <p className="text-xs text-purple-700 font-bold mt-1 uppercase tracking-wider">{tt.quantity - tt.soldCount} Tickets left</p>
                    </div>
                    <p className="font-black text-purple-700 text-lg">₹{tt.price}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </motion.div>
    </div>
  );
}
