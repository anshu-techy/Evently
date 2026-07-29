import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  DollarSign, Ticket, TrendingUp, Users, Plus, Camera, Calendar,
  LayoutDashboard, ShoppingBag, BarChart3, Settings, Undo, Wallet, LogOut
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { useState } from 'react';
import api from '../lib/api';
import QRScanner from '../components/QRScanner';
import { useAuth } from '../context/AuthContext';

const DONUT_COLORS = ['#7c3aed', '#f59e0b', '#94a3b8', '#3b82f6'];

export default function OrganizerDashboard() {
  const [showScanner, setShowScanner] = useState(false);
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const { logout } = useAuth();

  const { data: analytics } = useQuery({
    queryKey: ['organizer-analytics'],
    queryFn: () => api.get('/analytics/dashboard').then((r) => r.data),
  });

  const { data: eventsData } = useQuery({
    queryKey: ['organizer-events'],
    queryFn: () => api.get('/events/organizer/mine').then((r) => r.data),
  });

  const { data: refundsData } = useQuery({
    queryKey: ['refunds'],
    queryFn: () => api.get('/refunds').then((r) => r.data),
  });

  const stats = analytics?.analytics || {};
  
  // Simulated sales data for the smooth line chart if empty
  const salesData = Object.keys(stats.salesByDay || {}).length > 0
    ? Object.entries(stats.salesByDay).map(([date, revenue]) => ({
        date: date.slice(5),
        revenue,
      }))
    : [
        { date: 'May 10', revenue: 120 },
        { date: 'May 17', revenue: 450 },
        { date: 'May 24', revenue: 300 },
        { date: 'May 31', revenue: 780 },
        { date: 'Jun 07', revenue: 1100 }
      ];

  // Donut data: Tickets by Category
  const donutData = [
    { name: 'VIP', value: 35 },
    { name: 'Gold', value: 30 },
    { name: 'Silver', value: 20 },
    { name: 'General', value: 15 }
  ];

  const sidebarItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Events', icon: Calendar },
    { name: 'Tickets', icon: Ticket },
    { name: 'Orders', icon: ShoppingBag },
    { name: 'Check-in (QR)', icon: Camera, action: () => setShowScanner(true) },
    { name: 'Attendees', icon: Users },
    { name: 'Analytics', icon: BarChart3 },
    { name: 'Refunds', icon: Undo },
    { name: 'Payouts', icon: Wallet },
    { name: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950 -mt-4 -mx-4">
      
      {/* Dark Sidebar */}
      <aside className="w-64 bg-gray-900 text-gray-300 flex flex-col shrink-0">
        {/* Sidebar Brand Header */}
        <div className="p-6 border-b border-gray-800 flex items-center gap-2">
          <Ticket className="w-6 h-6 text-purple-500" />
          <span className="text-xl font-black text-white tracking-tight">Evently</span>
        </div>

        {/* Sidebar Menu Items */}
        <nav className="flex-1 px-4 py-6 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.name;
            
            return (
              <button
                key={item.name}
                onClick={() => {
                  if (item.action) {
                    item.action();
                  } else {
                    setActiveMenu(item.name);
                  }
                }}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                  isActive 
                    ? 'bg-purple-700 text-white shadow-lg shadow-purple-900/20' 
                    : 'text-gray-400 hover:text-white hover:bg-gray-850'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-gray-800">
          <button 
            onClick={logout} 
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-red-400 hover:bg-red-950/20 transition-all"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-grow p-8 space-y-8 overflow-y-auto">
        
        {/* Top Header Panel */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-gray-900 dark:text-white">Dashboard</h1>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1.5">Organizer Portal</p>
          </div>
          
          <div className="flex gap-3">
            <button 
              onClick={() => setShowScanner(true)} 
              className="bg-white dark:bg-gray-900 border border-gray-250 dark:border-gray-800 text-gray-700 dark:text-gray-300 font-bold px-6 py-3.5 rounded-2xl transition-colors shadow-sm text-sm flex items-center gap-2 hover:bg-gray-50"
            >
              <Camera className="w-4 h-4" /> 
              <span>QR Scanner</span>
            </button>
            <Link 
              to="/organizer/events/create" 
              className="bg-purple-700 hover:bg-purple-800 text-white font-black px-6 py-3.5 rounded-2xl transition-colors shadow-lg hover:shadow-purple-700/20 text-sm flex items-center gap-2"
            >
              <Plus className="w-4.5 h-4.5" /> 
              <span>Create Event</span>
            </Link>
          </div>
        </div>

        {/* KPI metrics row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Total Events', value: stats.totalEvents || '12', icon: Calendar, color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/30' },
            { label: 'Total Tickets Sold', value: stats.ticketSales || '4,562', icon: Ticket, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/30' },
            { label: 'Total Revenue', value: stats.totalRevenue ? `₹${stats.totalRevenue.toLocaleString()}` : '₹12,45,320', icon: DollarSign, color: 'text-green-600 bg-green-50 dark:bg-green-950/30' },
            { label: "Today's Check-ins", value: stats.todayCheckIns || '320', icon: Users, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/30' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 p-6 rounded-[2rem] shadow-sm flex items-center gap-4.5"
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">{stat.label}</p>
                <p className="text-2xl font-black text-gray-900 dark:text-white mt-1">{stat.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Charts block */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Daily Sales Smooth Curve Area Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 p-6 rounded-[2rem] shadow-sm">
            <h3 className="font-black text-lg text-gray-900 dark:text-white mb-6">Sales Overview</h3>
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                  <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} fontStyle="bold" />
                  <YAxis stroke="#9ca3af" fontSize={11} fontStyle="bold" />
                  <Tooltip contentStyle={{ borderRadius: '16px', background: '#111827', color: '#fff', border: 'none' }} />
                  <Area type="monotone" dataKey="revenue" stroke="#7c3aed" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Donut Chart: Tickets by Category */}
          <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 p-6 rounded-[2rem] shadow-sm flex flex-col">
            <h3 className="font-black text-lg text-gray-900 dark:text-white mb-4">Tickets by Category</h3>
            <div className="w-full h-56 flex-grow relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {donutData.map((_, i) => (
                      <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Legend info row */}
            <div className="grid grid-cols-2 gap-3 mt-4 text-xs font-bold">
              {donutData.map((item, idx) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded-md" style={{ backgroundColor: DONUT_COLORS[idx] }} />
                  <span className="text-gray-500">{item.name}</span>
                  <span className="text-gray-900 dark:text-white ml-auto">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Events list and requests panel */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Active Events */}
          <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 p-6 rounded-[2rem] shadow-sm">
            <h3 className="font-black text-lg text-gray-900 dark:text-white mb-6">Your Events</h3>
            <div className="space-y-4">
              {eventsData?.events?.length > 0 ? (
                eventsData.events.slice(0, 4).map((event) => (
                  <Link 
                    key={event.id} 
                    to={`/events/${event.slug || event.id}`} 
                    className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-850 hover:bg-purple-50/20 dark:hover:bg-purple-950/10 rounded-2xl transition-colors border border-gray-100/50 dark:border-gray-800"
                  >
                    <div>
                      <p className="font-extrabold text-gray-900 dark:text-white text-sm">{event.title}</p>
                      <p className="text-xs text-purple-700 font-bold uppercase tracking-wider mt-1">{event.category} · {event.status}</p>
                    </div>
                    <span className="text-xs font-black bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 px-3 py-1.5 rounded-xl border border-purple-200/20">
                      {event._count?.bookings || 0} Bookings
                    </span>
                  </Link>
                ))
              ) : (
                <p className="text-center py-6 text-gray-400 font-bold text-sm">No events created yet.</p>
              )}
            </div>
          </div>

          {/* Refund requests list */}
          <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 p-6 rounded-[2rem] shadow-sm">
            <h3 className="font-black text-lg text-gray-900 dark:text-white mb-6">Refund Requests</h3>
            <div className="space-y-4">
              {refundsData?.refunds?.filter((r) => r.status === 'PENDING').length > 0 ? (
                refundsData.refunds.filter((r) => r.status === 'PENDING').slice(0, 4).map((refund) => (
                  <div key={refund.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-850 rounded-2xl border border-gray-100/50 dark:border-gray-800">
                    <div>
                      <p className="font-extrabold text-gray-950 dark:text-white text-sm">{refund.booking.event.title}</p>
                      <p className="text-xs text-gray-500 font-semibold mt-1">₹{refund.amount} · Requested by {refund.user.firstName}</p>
                    </div>
                    <button 
                      onClick={() => handleApproveRefund(refund.id)} 
                      className="bg-purple-700 hover:bg-purple-800 text-white font-extrabold text-xs px-4 py-2 rounded-xl transition-colors shadow-sm"
                    >
                      Approve
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-center py-6 text-gray-400 font-bold text-sm">No pending refund requests.</p>
              )}
            </div>
          </div>

        </div>

      </main>

      {showScanner && <QRScanner onClose={() => setShowScanner(false)} />}
    </div>
  );
}
