import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Filter } from 'lucide-react';
import { useState } from 'react';
import api from '../lib/api';
import EventCard, { EventCardSkeleton } from '../components/EventCard';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');

  const filters = {
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    city: searchParams.get('city') || '',
    page: searchParams.get('page') || '1',
    isFree: searchParams.get('isFree') || '',
  };

  const { data, isLoading } = useQuery({
    queryKey: ['events', filters],
    queryFn: () => api.get('/events', { params: filters }).then((r) => r.data),
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (search) params.set('search', search);
    else params.delete('search');
    params.set('page', '1');
    setSearchParams(params);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Explore Events</h1>

      <div className="glass-card p-6 mb-8">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events, venues, organizers..."
              className="input-field pl-10"
            />
          </div>

          <input
            placeholder="City"
            value={filters.city}
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              const val = e.target.value;
              if (val) params.set('city', val);
              else params.delete('city');
              setSearchParams(params);
            }}
            className="input-field md:w-44"
          />

          <select
            value={filters.category}
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              if (e.target.value) params.set('category', e.target.value);
              else params.delete('category');
              setSearchParams(params);
            }}
            className="input-field md:w-44"
          >
            <option value="">All Categories</option>
            {['Music', 'Technology', 'Sports', 'Arts', 'Food', 'Business'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={filters.isFree}
            onChange={(e) => {
              const params = new URLSearchParams(searchParams);
              if (e.target.value) params.set('isFree', e.target.value);
              else params.delete('isFree');
              setSearchParams(params);
            }}
            className="input-field md:w-32"
          >
            <option value="">All Prices</option>
            <option value="true">Free</option>
            <option value="false">Paid</option>
          </select>

          <button type="submit" className="btn-primary whitespace-nowrap">
            <Filter className="w-4 h-4" /> Search
          </button>

          <button
            type="button"
            onClick={() => {
              const params = new URLSearchParams(searchParams);
              params.delete('search');
              params.delete('city');
              params.delete('category');
              params.delete('isFree');
              params.set('page', '1');
              setSearch('');
              setSearchParams(params);
            }}
            className="btn-secondary whitespace-nowrap"
          >
            Clear
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading
          ? Array.from({ length: 9 }).map((_, i) => <EventCardSkeleton key={i} />)
          : data?.events?.length
            ? data.events.map((event) => <EventCard key={event.id} event={event} />)
            : (
              <div className="col-span-full text-center py-16 text-gray-500">
                No events found. Try adjusting your filters.
              </div>
            )}
      </div>

      {data?.pagination && data.pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: data.pagination.pages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.set('page', String(page));
                setSearchParams(params);
              }}
              className={`px-4 py-2 rounded-lg font-medium ${
                parseInt(filters.page) === page
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {page}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
