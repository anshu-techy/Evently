import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sun, Moon, Menu, X, Ticket, Search, User, LogOut, LayoutDashboard, Calendar } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchVal.trim()) {
      navigate(`/events?search=${encodeURIComponent(searchVal.trim())}`);
    }
  };

  const dashboardLink = user?.role === 'ADMIN'
    ? '/admin'
    : user?.role === 'ORGANIZER'
      ? '/organizer'
      : null;

  return (
    <nav className="sticky top-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="w-10 h-10 bg-purple-700 rounded-xl flex items-center justify-center">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-black text-purple-700 tracking-tight">
            Evently
          </span>
        </Link>

        {/* Navigation Links */}
        <div className="hidden lg:flex items-center gap-8">
          <Link to="/" className="text-gray-600 dark:text-gray-300 hover:text-purple-700 transition-colors font-medium">
            Home
          </Link>
          <Link to="/events" className="text-gray-600 dark:text-gray-300 hover:text-purple-700 transition-colors font-medium">
            Events
          </Link>
          <Link to="/events?categories=true" className="text-gray-600 dark:text-gray-300 hover:text-purple-700 transition-colors font-medium">
            Categories
          </Link>
          <a href="#" className="text-gray-600 dark:text-gray-300 hover:text-purple-700 transition-colors font-medium">
            About Us
          </a>
          <a href="#" className="text-gray-600 dark:text-gray-300 hover:text-purple-700 transition-colors font-medium">
            Contact
          </a>
        </div>

        {/* Search Bar in Navbar */}
        <div className="hidden md:flex items-center gap-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-4 py-2 w-72 max-w-md">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search events, concerts, etc..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            onKeyDown={handleSearch}
            className="bg-transparent border-none outline-none text-sm w-full text-gray-900 dark:text-white placeholder-gray-400"
          />
        </div>

        {/* Right Side Buttons / Profiles */}
        <div className="hidden md:flex items-center gap-4">
          <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            {theme === 'light' ? <Moon className="w-5 h-5 text-gray-600" /> : <Sun className="w-5 h-5 text-yellow-400" />}
          </button>
          
          {user ? (
            <div className="flex items-center gap-4">
              <Link to="/wallet" className="text-gray-600 dark:text-gray-300 hover:text-purple-700 transition-colors font-medium flex items-center gap-1.5">
                <Ticket className="w-4 h-4" /> My Tickets
              </Link>
              {dashboardLink && (
                <Link to={dashboardLink} className="text-gray-600 dark:text-gray-300 hover:text-purple-700 transition-colors font-medium flex items-center gap-1.5">
                  <LayoutDashboard className="w-4 h-4" /> Dashboard
                </Link>
              )}
              <div className="h-6 w-px bg-gray-200 dark:bg-gray-700" />
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-gray-800 dark:text-gray-200">
                  {user.firstName}
                </span>
                <button onClick={handleLogout} className="p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500 transition-colors">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="text-gray-700 dark:text-gray-200 hover:text-purple-700 px-4 py-2 font-semibold transition-colors">
                Log In
              </Link>
              <Link to="/register" className="bg-purple-700 hover:bg-purple-800 text-white font-semibold px-5 py-2.5 rounded-full text-sm transition-colors shadow-sm">
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-4"
        >
          {/* Mobile Search */}
          <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-4 py-2">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search events, concerts, etc..."
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              onKeyDown={handleSearch}
              className="bg-transparent border-none outline-none text-sm w-full text-gray-900 dark:text-white placeholder-gray-400"
            />
          </div>
          
          <Link to="/" onClick={() => setMobileOpen(false)} className="font-semibold text-gray-700 dark:text-gray-200">Home</Link>
          <Link to="/events" onClick={() => setMobileOpen(false)} className="font-semibold text-gray-700 dark:text-gray-200">Explore Events</Link>
          {user && (
            <>
              <Link to="/wallet" onClick={() => setMobileOpen(false)} className="font-semibold text-gray-700 dark:text-gray-200">My Tickets</Link>
              {dashboardLink && <Link to={dashboardLink} onClick={() => setMobileOpen(false)} className="font-semibold text-gray-700 dark:text-gray-200">Dashboard</Link>}
            </>
          )}
          <button onClick={toggleTheme} className="flex items-center gap-2 text-left font-semibold text-gray-700 dark:text-gray-200">
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-yellow-400" />}
            Toggle Theme
          </button>
          
          <div className="h-px bg-gray-100 dark:bg-gray-800" />
          
          {user ? (
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-800 dark:text-gray-200">{user.firstName}</span>
              <button onClick={handleLogout} className="flex items-center gap-1.5 text-red-500 font-semibold">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="text-center font-semibold text-gray-700 dark:text-gray-200 py-2 border border-gray-200 dark:border-gray-700 rounded-full">
                Log In
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="text-center font-semibold bg-purple-700 text-white py-2.5 rounded-full shadow-sm">
                Sign Up
              </Link>
            </div>
          )}
        </motion.div>
      )}
    </nav>
  );
}
