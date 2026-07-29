import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { DollarSign, Users, Ticket, Shield, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../lib/api';

export default function AdminDashboard() {
  const { data: analytics } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => api.get('/analytics/dashboard').then((r) => r.data),
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => api.get('/admin/users').then((r) => r.data),
  });

  const { data: revenueData } = useQuery({
    queryKey: ['admin-revenue'],
    queryFn: () => api.get('/admin/revenue').then((r) => r.data),
  });

  const { data: eventsData } = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => api.get('/admin/events').then((r) => r.data),
  });

  const stats = analytics?.analytics || {};
  const revenue = revenueData?.revenue || {};

  const verifyOrganizer = async (userId) => {
    await api.patch(`/admin/users/${userId}/verify`);
    window.location.reload();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Platform Revenue', value: `$${(revenue.total || 0).toLocaleString()}`, icon: DollarSign },
          { label: 'Platform Fees', value: `$${(revenue.platformFees || 0).toLocaleString()}`, icon: Shield },
          { label: 'Total Users', value: stats.totalUsers || 0, icon: Users },
          { label: 'Total Events', value: stats.totalEvents || 0, icon: Ticket },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="glass-card p-6">
            <stat.icon className="w-8 h-8 text-primary-600 mb-3" />
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className="text-2xl font-bold">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <div className="glass-card p-6">
          <h2 className="font-bold mb-4">Pending Organizer Verifications</h2>
          <div className="space-y-3">
            {usersData?.users?.filter((u) => u.role === 'ORGANIZER' && !u.isOrganizerVerified).map((user) => (
              <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                <div>
                  <p className="font-medium">{user.firstName} {user.lastName}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
                <button onClick={() => verifyOrganizer(user.id)} className="btn-primary text-xs py-1 px-3">
                  <CheckCircle className="w-3 h-3" /> Verify
                </button>
              </div>
            )) || <p className="text-gray-500 text-sm">No pending verifications</p>}
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="font-bold mb-4">Recent Events</h2>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {eventsData?.events?.slice(0, 8).map((event) => (
              <div key={event.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                <div>
                  <p className="font-medium text-sm">{event.title}</p>
                  <p className="text-xs text-gray-500">{event.organizer.firstName} · {event.status}</p>
                </div>
                <span className="text-xs text-gray-400">{event._count?.bookings || 0} bookings</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card p-6">
        <h2 className="font-bold mb-4">Platform Overview</h2>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
            <p className="text-2xl font-bold text-green-600">${(revenue.organizerPayouts || 0).toLocaleString()}</p>
            <p className="text-sm text-gray-500">Organizer Payouts</p>
          </div>
          <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
            <p className="text-2xl font-bold text-red-600">${(revenue.refunds || 0).toLocaleString()}</p>
            <p className="text-sm text-gray-500">Total Refunds ({revenue.refundCount || 0})</p>
          </div>
          <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
            <p className="text-2xl font-bold text-primary-600">{stats.ticketSales || 0}</p>
            <p className="text-sm text-gray-500">Tickets Sold</p>
          </div>
        </div>
      </div>
    </div>
  );
}
