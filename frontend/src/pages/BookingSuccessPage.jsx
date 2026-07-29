import { useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function BookingSuccessPage() {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    toast.success('Payment successful! Your tickets are ready.');
  }, []);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="glass-card p-12 text-center max-w-md">
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Booking Confirmed!</h1>
        <p className="text-gray-500 mb-8">Your tickets have been sent to your email.</p>
        <div className="flex flex-col gap-3">
          <Link to="/wallet" className="btn-primary">View My Tickets</Link>
          <Link to="/events" className="btn-secondary">Browse More Events</Link>
        </div>
      </div>
    </div>
  );
}
