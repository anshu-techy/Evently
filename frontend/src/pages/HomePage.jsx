import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ArrowRight, Music, Laptop, Palette, Trophy, Utensils, MoreHorizontal, HelpCircle, MapPin } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';
import EventCard, { EventCardSkeleton } from '../components/EventCard';

const categories = [
  { name: 'Music', icon: Music, color: 'text-purple-600 bg-purple-50 border-purple-100 hover:bg-purple-100' },
  { name: 'Tech', icon: Laptop, color: 'text-blue-600 bg-blue-50 border-blue-100 hover:bg-blue-100' },
  { name: 'Cultural', icon: Palette, color: 'text-pink-600 bg-pink-50 border-pink-100 hover:bg-pink-100' },
  { name: 'Sports', icon: Trophy, color: 'text-green-600 bg-green-50 border-green-100 hover:bg-green-100' },
  { name: 'Food', icon: Utensils, color: 'text-orange-600 bg-orange-50 border-orange-100 hover:bg-orange-100' },
  { name: 'More', icon: MoreHorizontal, color: 'text-gray-600 bg-gray-50 border-gray-100 hover:bg-gray-100' },
];

export default function HomePage() {
  const [searchVal, setSearchVal] = useState('');
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['featured-events'],
    queryFn: () => api.get('/events?limit=4').then((r) => r.data),
  });

  const handleSearch = () => {
    if (searchVal.trim()) {
      navigate(`/events?search=${encodeURIComponent(searchVal.trim())}`);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-950 min-h-screen">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-6"
        >
          <span className="inline-flex items-center gap-1.5 px-4.5 py-2 bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 rounded-full text-sm font-bold">
            Discover · Book · Enjoy
          </span>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-gray-900 dark:text-white leading-tight">
            Find Amazing Events <br />
            <span className="text-purple-700">Near You</span>
          </h1>
          <p className="text-base text-gray-500 dark:text-gray-400 max-w-lg leading-relaxed">
            Discover the best events, book tickets instantly and make unforgettable memories.
          </p>
          
          {/* Search Bar */}
          <div className="flex flex-col sm:flex-row gap-2 max-w-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-2 shadow-md">
            <div className="flex items-center gap-2 flex-grow px-3">
              <Search className="w-5 h-5 text-gray-400 shrink-0" />
              <input
                type="text"
                placeholder="Search events, artists, venues..."
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full bg-transparent border-none outline-none py-3 px-1 text-sm text-gray-900 dark:text-white placeholder-gray-400"
              />
            </div>
            <button 
              onClick={handleSearch} 
              className="bg-purple-700 hover:bg-purple-800 text-white font-bold px-8 py-3 rounded-2xl transition-colors shrink-0"
            >
              Search
            </button>
          </div>

          {/* Categories badging */}
          <div className="pt-4">
            <div className="flex flex-wrap gap-3">
              {categories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.name}
                    to={`/events?category=${cat.name}`}
                    className={`flex items-center gap-2.5 px-4.5 py-2.5 rounded-full border text-sm font-bold transition-all ${cat.color}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{cat.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Hero Image on the right */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative h-[400px] md:h-[480px] rounded-[3rem] overflow-hidden shadow-2xl border-4 border-white dark:border-gray-900"
        >
          <img
            src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800"
            alt="Concert Crowd"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-950/40 via-transparent to-transparent" />
        </motion.div>
      </section>

      {/* Trending Events */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-gray-100 dark:border-gray-900">
        <div className="flex items-center justify-between mb-10">
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">
            Trending Events
          </h2>
          <Link to="/events" className="text-purple-700 dark:text-purple-400 font-extrabold hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-4.5 h-4.5" />
          </Link>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <EventCardSkeleton key={i} />)
            : data?.events?.map((event) => <EventCard key={event.id} event={event} />)}
        </div>
      </section>

      {/* How it Works */}
      <section className="max-w-7xl mx-auto px-6 py-20 border-t border-gray-100 dark:border-gray-900">
        <h2 className="text-3xl font-black text-gray-900 dark:text-white text-center mb-16">
          How it Works
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { step: '1', title: 'Find Event', desc: 'Search events that interest you.' },
            { step: '2', title: 'Book Ticket', desc: 'Select tickets and make payment.' },
            { step: '3', title: 'Get QR Ticket', desc: 'Receive your QR ticket instantly.' },
            { step: '4', title: 'Enjoy Event', desc: 'Scan QR and enjoy the event.' },
          ].map((item, idx) => (
            <div key={item.step} className="bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-[2rem] relative group hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 rounded-full bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-700 dark:text-purple-300 font-black text-lg mb-6">
                {item.step}
              </div>
              <h3 className="font-extrabold text-xl mb-2 text-gray-900 dark:text-white">{item.title}</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
