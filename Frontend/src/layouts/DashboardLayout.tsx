import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import { Menu } from 'lucide-react';

export const DashboardLayout: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Redirect to login if not authenticated
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-4">
          <svg className="animate-spin h-10 w-10 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="font-bold text-lg">در حال بارگذاری سامانه...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-tr from-slate-100 to-slate-200 dark:bg-gradient-to-tr dark:from-slate-900 dark:to-slate-800 text-slate-800 dark:text-slate-100 relative">
      
      {/* Sidebar (Right side - RTL) */}
      <Sidebar isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />

      {/* Main Content Area (Left side) */}
      <main className="flex-1 overflow-y-auto h-screen p-4 md:p-8 w-full block">
        
        {/* Mobile TopBar */}
        <div className="md:hidden flex items-center justify-between mb-4 bg-white/70 dark:bg-slate-800/70 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-700 p-4 shadow-sm dir-rtl">
          <div className="flex items-center gap-2">
            <div className="bg-parkyar-dark text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold shadow-md">P</div>
            <span className="font-extrabold text-lg text-parkyar-text dark:text-slate-100 tracking-wider">
              پارک‌<span className="text-parkyar-accent">یار</span>
            </span>
          </div>
          <button 
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-700 p-4 md:p-8 shadow-xl flex flex-col min-h-[calc(100vh-6rem)] animate-in fade-in slide-in-from-left-4 duration-300">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
export default DashboardLayout;
