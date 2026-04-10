/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  ArrowRightLeft, 
  CreditCard, 
  Bell,
  Search,
  Menu,
  ShieldCheck,
  LogOut,
  UserCircle,
  Settings
} from 'lucide-react';
import { cn } from './lib/utils';
import DashboardView from './components/DashboardView';
import TransfersView from './components/TransfersView';
import PaymentsView from './components/PaymentsView';
import CardsView from './components/CardsView';
import InvestmentsView from './components/InvestmentsView';
import SupportView from './components/SupportView';
import LoginView from './components/LoginView';
import AdminView from './components/AdminView';
import PlaceholderView from './components/PlaceholderView';
import UserProfile from './components/UserProfile';
import ExchangeView from './components/ExchangeView';
import TransactionsView from './components/TransactionsView';
import { BalanceProvider } from './context/BalanceContext';
import RealtimeNotifications from './components/RealtimeNotifications';
import SplashScreen from './components/SplashScreen';
import Logo from './components/Logo';

export type ViewType = 'dashboard' | 'transfers' | 'payments' | 'cards' | 'investments' | 'support' | 'admin' | 'accounts' | 'exchange' | 'ecommerce' | 'finance' | 'survey' | 'reports' | 'atm' | 'digital_wallet' | 'profile' | 'transactions';

export default function App() {
  return (
    <BalanceProvider>
      <AppContent />
    </BalanceProvider>
  );
}

function AppContent() {
  const [showSplash, setShowSplash] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<'user' | 'admin'>('user');
  const [userName, setUserName] = useState('');
  
  const [activeView, setActiveView] = useState<ViewType>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogin = (role: 'user' | 'admin', name: string) => {
    setUserRole(role);
    setUserName(name);
    setIsAuthenticated(true);
    setActiveView(role === 'admin' ? 'admin' : 'dashboard');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserRole('user');
    setUserName('');
  };

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  if (!isAuthenticated) {
    return <LoginView onLogin={handleLogin} />;
  }

  // Simplified core navigation for mobile bottom bar
  const mobileNavigation = [
    { name: 'الرئيسية', id: 'dashboard', icon: LayoutDashboard },
    { name: 'حسابي', id: 'profile', icon: UserCircle },
  ] as const;

  // Full navigation for desktop sidebar
  const desktopNavigation = [
    { name: 'الرئيسية', id: 'dashboard', icon: LayoutDashboard },
    { name: 'سجل العمليات', id: 'transactions', icon: ArrowRightLeft },
    { name: 'الإعدادات', id: 'profile', icon: Settings },
  ] as const;

  const navigation = userRole === 'admin' 
    ? [
        { name: 'قسم الإدارة', id: 'admin', icon: ShieldCheck },
        ...desktopNavigation
      ]
    : desktopNavigation;

  const renderView = () => {
    switch (activeView) {
      case 'dashboard': return <DashboardView onNavigate={setActiveView} userName={userName} isAdmin={userRole === 'admin'} />;
      case 'transfers': return <TransfersView />;
      case 'payments': return <PaymentsView />;
      case 'cards': return <CardsView />;
      case 'investments': return <InvestmentsView />;
      case 'support': return <SupportView />;
      case 'admin': return userRole === 'admin' ? <AdminView /> : <DashboardView onNavigate={setActiveView} userName={userName} isAdmin={false} />;
      case 'profile': return <UserProfile userName={userName} setUserName={setUserName} onLogout={handleLogout} />;
      case 'exchange': return <ExchangeView userName={userName} />;
      case 'transactions': return <TransactionsView />;
      // Other views
      case 'accounts': return <PlaceholderView title="الحسابات" />;
      case 'ecommerce': return <PlaceholderView title="التسوق الإلكتروني" />;
      case 'finance': return <PlaceholderView title="التمويل" />;
      case 'survey': return <PlaceholderView title="إستبيان" />;
      case 'reports': return <PlaceholderView title="التقارير" />;
      case 'atm': return <PlaceholderView title="سحب ATM" />;
      case 'digital_wallet': return <PlaceholderView title="المحفظة الرقمية" />;
      default: return <DashboardView onNavigate={setActiveView} userName={userName} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden text-slate-900 font-sans" dir="rtl">
      {/* Real-time Notifications */}
      <RealtimeNotifications isAdmin={userRole === 'admin'} />

      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-72 bg-white border-l border-slate-200 z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
        <div className="p-8 flex items-center gap-4">
          <Logo className="w-12 h-12" />
          <span className="text-2xl font-bold text-slate-900 tracking-tight">بنك المستقبل</span>
        </div>
        
        <nav className="flex-1 px-6 space-y-2 mt-4 overflow-y-auto">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id as ViewType)}
                className={cn(
                  "w-full flex items-center gap-4 px-4 py-4 rounded-2xl transition-all duration-300",
                  isActive 
                    ? "bg-slate-900 text-white font-bold shadow-md shadow-slate-900/10" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium"
                )}
              >
                <Icon className={cn("w-6 h-6", isActive ? "text-white" : "text-slate-400")} />
                <span className="text-base">{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-6 border-t border-slate-100">
          <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center overflow-hidden shadow-sm">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${userName}`} alt="User" className="w-full h-full object-cover" />
              </div>
              <div className="flex flex-col text-right">
                <span className="text-sm font-bold text-slate-900 line-clamp-1">{userName}</span>
                <span className="text-xs text-slate-500">{userRole === 'admin' ? 'مسؤول النظام' : 'حساب مميز'}</span>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-500 hover:bg-white rounded-xl transition-colors shadow-sm"
              title="تسجيل الخروج"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 relative">
        {/* Header - Desktop Only (Mobile uses native-feeling headers inside views) */}
        <header className="hidden md:flex h-24 bg-white/80 backdrop-blur-md border-b border-slate-200 items-center justify-between px-10 shrink-0 z-10 sticky top-0">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="بحث عن معاملة، مستفيد..." 
                className="pl-4 pr-12 py-3 bg-slate-100 border-transparent rounded-2xl focus:bg-white focus:border-slate-300 focus:ring-4 focus:ring-slate-100 transition-all w-80 outline-none text-slate-800 placeholder:text-slate-400 font-medium"
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <button className="relative p-3 text-slate-400 hover:bg-slate-100 rounded-full transition-colors">
              <Bell className="w-6 h-6" />
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto pb-24 md:pb-8">
          <div className="max-w-5xl mx-auto md:p-8">
            {renderView()}
          </div>
        </div>
      </main>

      {/* Mobile Navigation Bottom Bar - Floating Elegant Pill */}
      <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-2xl border border-slate-200/50 shadow-[0_8px_32px_rgba(0,0,0,0.08)] rounded-full px-2 py-2 flex items-center gap-2 z-50">
        {mobileNavigation.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id as ViewType)}
              className={cn(
                "relative flex items-center justify-center gap-2.5 px-5 py-3 rounded-full transition-all duration-500 ease-out overflow-hidden",
                isActive 
                  ? "text-white shadow-md" 
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100/50"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="active-pill"
                  className="absolute inset-0 bg-slate-900 rounded-full"
                  initial={false}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className={cn(
                "w-5 h-5 relative z-10 transition-transform duration-500", 
                isActive ? "scale-110" : "scale-100"
              )} />
              <AnimatePresence mode="popLayout">
                {isActive && (
                  <motion.span
                    initial={{ opacity: 0, width: 0, scale: 0.8 }}
                    animate={{ opacity: 1, width: "auto", scale: 1 }}
                    exit={{ opacity: 0, width: 0, scale: 0.8 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    className="text-sm font-bold tracking-wide relative z-10 whitespace-nowrap"
                  >
                    {item.name}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </div>
    </div>
  );
}
