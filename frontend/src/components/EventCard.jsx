import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Heart } from 'lucide-react';

export default function EventCard({ event, onFavorite, isFavorited }) {
  const minPrice = event.ticketTypes?.length
    ? Math.min(...event.ticketTypes.map((t) => t.price))
    : 0;

  // Extract day and month for overlay badge
  const dateObj = new Date(event.startDate);
  const day = dateObj.getDate().toString().padStart(2, '0');
  const month = dateObj.toLocaleString('en-US', { month: 'short' }).toUpperCase();

  // Get simulated rating
  const getRating = (title) => {
    if (title.includes('Arijit')) return '4.8';
    if (title.includes('Tech Summit')) return '4.6';
    if (title.includes('College Fest')) return '4.7';
    if (title.includes('Food')) return '4.5';
    return '4.5';
  };
  const rating = getRating(event.title);

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl overflow-hidden group shadow-sm flex flex-col h-full"
    >
      <Link to={`/events/${event.slug || event.id}`} className="flex flex-col h-full">
        <div className="relative h-48 overflow-hidden">
          <img
            src={event.bannerUrl || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600'}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          
          {/* Date Badge Overlay */}
          <div className="absolute top-3 left-3 bg-white/95 dark:bg-gray-900/95 text-gray-900 dark:text-white rounded-2xl py-1.5 px-3 flex flex-col items-center shadow-md border border-gray-100/20">
            <span className="text-lg font-black leading-none">{day}</span>
            <span className="text-[10px] font-black text-purple-700 tracking-wider mt-0.5">{month}</span>
          </div>

          {onFavorite && (
            <button
              onClick={(e) => { e.preventDefault(); onFavorite(event.id); }}
              className="absolute top-3 right-3 p-2 bg-white/95 dark:bg-gray-900/95 rounded-full shadow-md hover:scale-110 transition-transform"
            >
              <Heart className={`w-4 h-4 ${isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
            </button>
          )}
        </div>
        
        <div className="p-5 flex flex-col flex-grow">
          <span className="text-xs text-purple-700 font-bold uppercase tracking-wider mb-1.5">
            {event.category}
          </span>
          <h3 className="font-extrabold text-lg mb-2 text-gray-900 dark:text-white line-clamp-1 group-hover:text-purple-700 transition-colors">
            {event.title}
          </h3>
          <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-4 mt-auto">
            <MapPin className="w-4 h-4 text-gray-400" />
            <span className="line-clamp-1">{event.venue?.city || 'TBA'}, {event.venue?.country || ''}</span>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-800">
            <span className="font-black text-base text-gray-900 dark:text-white">
              {event.isFree ? 'Free' : `₹${minPrice}`}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-500">
              ⭐ {rating}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl overflow-hidden shadow-sm">
      <div className="skeleton h-48 rounded-none" />
      <div className="p-5 space-y-3">
        <div className="skeleton h-4 w-1/4" />
        <div className="skeleton h-6 w-3/4" />
        <div className="skeleton h-4 w-1/2" />
        <div className="h-px bg-gray-100 dark:bg-gray-850 my-2" />
        <div className="flex justify-between">
          <div className="skeleton h-5 w-1/4" />
          <div className="skeleton h-5 w-1/8" />
        </div>
      </div>
    </div>
  );
}
