import { useState, useEffect } from 'react';
import {
  Landmark,
  LayoutDashboard,
  TrendingUp,
  Target,
  Receipt,
  Bot,
  FileBarChart2,
  Bell,
  LogOut,
  User as UserIcon,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import Tracker from './components/Tracker';
import Goals from './components/Goals';
import Bills from './components/Bills';
import Assistant from './components/Assistant';
import Reports from './components/Reports';
import { User, Bill } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState('Dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshStatsToggle, setRefreshStatsToggle] = useState(false);

  // Toast array state
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'warning' | 'info' } | null>(null);

  // Profile configuration dropdown
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  useEffect(() => {
    // Check local session tokens
    const cachedUser = localStorage.getItem('fin_user');
    const cachedToken = localStorage.getItem('fin_token');
    if (cachedUser && cachedToken) {
      setUser(JSON.parse(cachedUser));
      setToken(cachedToken);
    }
  }, []);

  const handleAuthSuccess = (authUser: User, authToken: string) => {
    setUser(authUser);
    setToken(authToken);
    localStorage.setItem('fin_user', JSON.stringify(authUser));
    localStorage.setItem('fin_token', authToken);
    showToast(`Welcome back, ${authUser.name}! Syncing financial records...`, 'success');
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('fin_user');
    localStorage.removeItem('fin_token');
    setCurrentView('Dashboard');
    showToast('Secure session logged out.', 'info');
  };

  const showToast = (msg: string, type: 'success' | 'warning' | 'info' = 'success') => {
    setToast({ msg, type });
    // Trigger Native HTML5 Web Browser Notification if permission granted
    if (Notification.permission === 'granted') {
      new Notification('FinAI Personal Finance', {
        body: msg,
        icon: 'https://cdn-icons-png.flaticon.com/512/2920/2920323.png',
      });
    }

    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // Request browser permissions on first user click
  useEffect(() => {
    if (user && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [user]);

  // Proactive upcoming alert notifier (FCM / Push notification style)
  useEffect(() => {
    if (!token) return;

    const checkUpcomingAlerts = async () => {
      try {
        const res = await fetch('/api/bills', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const bills: Bill[] = await res.json();
          const today = new Date();
          const next3Days = new Date();
          next3Days.setDate(today.getDate() + 3);

          const currentMonth = today.toISOString().slice(0, 7);

          bills.forEach((b) => {
            const dueDate = new Date(b.dueDate);
            const isPaid = b.paidHistory.some((p: string) => p.startsWith(currentMonth) || p === b.dueDate);
            
            if (!isPaid && dueDate >= today && dueDate <= next3Days) {
              const diffTime = Math.abs(dueDate.getTime() - today.getTime());
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              showToast(`Upcoming reminder: '${b.name}' (₹${b.amount}) is due in ${diffDays} day(s) on ${b.dueDate}!`, 'warning');
            }
          });
        }
      } catch (err) {
        console.error('Error conducting background alerts check', err);
      }
    };

    // Lazy load after login settles
    const timeout = setTimeout(checkUpcomingAlerts, 3000);
    return () => clearTimeout(timeout);
  }, [token, refreshStatsToggle]);

  const handleRefreshStats = () => {
    setRefreshStatsToggle((prev) => !prev);
  };

  if (!user || !token) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  const navItems = [
    { name: 'Dashboard', icon: <LayoutDashboard size={17} /> },
    { name: 'Tracker', icon: <TrendingUp size={17} /> },
    { name: 'Goals', icon: <Target size={17} /> },
    { name: 'Bills', icon: <Receipt size={17} /> },
    { name: 'Assistant', icon: <Bot size={17} /> },
    { name: 'Reports', icon: <FileBarChart2 size={17} /> },
  ];  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900" id="main-app">
      
      {/* 1. DYNAMIC SYSTEM TOAST ALERTS */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 animate-fadeIn" id="toast-banner">
          <div className={`p-4 rounded-xl shadow-xl border flex items-center gap-3.5 ${
            toast.type === 'success' ? 'bg-emerald-50 border-emerald-150 text-emerald-800' :
            toast.type === 'warning' ? 'bg-red-50 border-red-150 text-red-800' : 'bg-indigo-50 border-indigo-150 text-indigo-800'
          }`}>
            <Bell className={toast.type === 'warning' ? 'animate-bounce text-red-500' : 'text-indigo-500'} size={17} />
            <span className="text-xs font-semibold leading-relaxed tracking-tight">{toast.msg}</span>
          </div>
        </div>
      )}

      {/* DESKTOP SIDEBAR NAVIGATION */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col hidden lg:flex shrink-0 h-screen sticky top-0" id="sidebar">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-md shadow-indigo-150/40">F</div>
          <span className="font-bold text-xl tracking-tight text-slate-800">FinAI</span>
        </div>
        
        <nav className="flex-1 px-4 py-2 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.name}
              onClick={() => {
                setCurrentView(item.name);
                handleRefreshStats();
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-semibold tracking-tight transition duration-150 text-left ${
                currentView === item.name
                  ? 'bg-indigo-50 text-indigo-750 font-bold'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <span className={currentView === item.name ? 'text-indigo-600' : 'text-slate-400'}>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        {/* Sidebar Footer Widget: Interactive Active Goal Progression */}
        <div className="p-4 mt-auto">
          <div className="bg-slate-900 rounded-xl p-4 text-white text-xs">
            <p className="opacity-70 font-semibold tracking-wider uppercase text-[8px]">ACTIVE TELEMETRY</p>
            <p className="font-bold text-sm mb-2 mt-0.5">FinAI Vault Link</p>
            <div className="w-full bg-slate-700 h-1.5 rounded-full mb-1">
              <div className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500" style={{ width: '84%' }}></div>
            </div>
            <div className="flex justify-between text-[10px] opacity-80 font-mono">
              <span>Secure Session</span>
              <span>100% Core Live</span>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        
        {/* TOP MOBILE & DESKTOP SUB-HEADER */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 md:px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm" id="main-header">
          {/* Left indicator or mobile list button */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h1 className="text-base font-extrabold text-slate-900 tracking-tight">
              {currentView === 'Dashboard' ? 'Financial Overview' :
               currentView === 'Tracker' ? 'Transaction Ledger & Cashflow' :
               currentView === 'Goals' ? 'Milestone Forecasting' :
               currentView === 'Bills' ? 'Subscriptions & Active Bills' :
               currentView === 'Assistant' ? 'FinAI Copilot Workspace' : 'Financial Reports'}
            </h1>
          </div>

          {/* Quick search & user display */}
          <div className="flex items-center gap-4">
            {/* Quick placeholder search on desktop */}
            <div className="relative hidden md:block">
              <input 
                type="text" 
                placeholder="Search real-time telemetry..." 
                className="pl-9 pr-4 py-1.5 bg-slate-100 border-transparent text-xs rounded-full focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none w-52 placeholder-slate-400 transition duration-150"
              />
              <svg className="w-3.5 h-3.5 absolute left-3.5 top-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            </div>

            {/* Profile Dropdown Component */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 hover:opacity-85 transition bg-slate-50 hover:bg-slate-100 py-1.5 px-3 rounded-xl border border-slate-250 text-xs"
              >
                <img
                  src={user.avatar || 'https://api.dicebear.com/7.x/initials/svg?seed=Prince'}
                  alt="Avatar"
                  className="w-5.5 h-5.5 rounded-full object-cover inline border border-slate-300 shadow-sm"
                  referrerPolicy="no-referrer"
                />
                <span className="font-bold text-slate-700 hidden sm:inline max-w-[80px] truncate">{user.name}</span>
                <ChevronDown size={12} className="text-slate-400" />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl py-1 text-slate-700 animate-fadeIn z-50">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <span className="block text-xs font-bold text-slate-900">{user.name}</span>
                    <span className="block text-[10px] text-slate-400 truncate">{user.email}</span>
                  </div>
                  
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-slate-50 text-red-650 transition font-semibold flex items-center gap-2"
                  >
                    <LogOut size={13} />
                    Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-slate-905 text-white border-b border-slate-800 px-6 py-4 space-y-2 animate-fadeIn sticky top-16 z-30" id="mobile-nav" style={{ backgroundColor: '#0f172a' }}>
            {navItems.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setCurrentView(item.name);
                  setMobileMenuOpen(false);
                  handleRefreshStats();
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                  currentView === item.name ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.icon}
                {item.name}
              </button>
            ))}
          </div>
        )}

        {/* 3. CORE ADAPTIVE WORKSPACE CONTAINER */}
        <main className="flex-1 p-6 md:p-8" id="workspace-container">
          {currentView === 'Dashboard' && (
            <Dashboard
              token={token}
              refreshToggle={refreshStatsToggle}
              onNavigate={(view) => setCurrentView(view)}
              showToast={showToast}
            />
          )}
          {currentView === 'Tracker' && (
            <Tracker token={token} onRefreshStats={handleRefreshStats} showToast={showToast} />
          )}
          {currentView === 'Goals' && (
            <Goals token={token} onRefreshStats={handleRefreshStats} showToast={showToast} />
          )}
          {currentView === 'Bills' && (
            <Bills token={token} onRefreshStats={handleRefreshStats} showToast={showToast} />
          )}
          {currentView === 'Assistant' && <Assistant token={token} />}
          {currentView === 'Reports' && <Reports token={token} />}
        </main>

        {/* 4. COHESIVE FOOTER BRAND */}
        <footer className="py-6 border-t border-slate-200 text-center text-slate-400 text-[10px] bg-white select-none">
          <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-3 font-semibold text-slate-400 font-sans tracking-wide">
            <span>&copy; 2026 FinAI Personal Finance Coach. All rights reserved.</span>
            <span className="flex items-center gap-1">
              Build Workspace Sandboxed Container &bull; Port 3000 Ingress
            </span>
          </div>
        </footer>

      </div>
    </div>
  );
}
