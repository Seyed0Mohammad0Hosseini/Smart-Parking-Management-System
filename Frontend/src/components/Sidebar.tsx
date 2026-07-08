import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DarkModeToggle } from './DarkModeToggle';
import {
  Home,
  PlusCircle,
  Car,
  History,
  UserCheck,
  LifeBuoy,
  Users,
  LogOut,
  Calendar,
  Clock,
  X
} from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user || !role) return null;

  // Format Persian Date & Time
  const formattedTime = time.toLocaleTimeString('fa-IR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const formattedDate = time.toLocaleDateString('fa-IR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Role names in Persian
  const roleBadges = {
    user: 'پنل کاربر',
    admin: 'پنل مدیریت',
    operator: 'پنل اپراتور'
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm text-right ${
      isActive
        ? 'bg-parkyar-dark text-white shadow-lg shadow-slate-800/10 dark:bg-parkyar-accent dark:text-white'
        : 'text-parkyar-text hover:bg-slate-200/50 dark:text-slate-300 dark:hover:bg-slate-700/50'
    }`;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <div 
        className={`w-72 bg-parkyar-sidebar/95 dark:bg-slate-800/95 glassmorphism h-screen flex flex-col border-l border-slate-200 dark:border-slate-700 shadow-xl z-50 fixed inset-y-0 right-0 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Brand Logo & Close Button */}
        <div className="px-6 py-4 md:py-6 flex items-center justify-between md:justify-center border-b border-slate-200/50 dark:border-slate-700 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="bg-parkyar-dark text-white w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shadow-md shadow-slate-900/20">
              P
            </div>
            <span className="font-extrabold text-xl text-parkyar-text dark:text-slate-100 tracking-wider">
              پارک‌<span className="text-parkyar-accent">یار</span>
            </span>
          </div>
          
          {/* Mobile Close Button */}
          <button 
            onClick={onClose}
            className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

      {/* User Profile Card */}
      <div className="px-4 py-4 border-b border-slate-200/50 dark:border-slate-700 flex flex-col items-center shrink-0">
        <img
          src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'}
          alt={user.name}
          className="w-14 h-14 md:w-16 md:h-16 rounded-full border-4 border-white shadow-md mb-2 object-cover"
        />
        <h4 className="font-bold text-base text-parkyar-text dark:text-slate-100">{user.name}</h4>
        <span className="text-xs bg-parkyar-card/80 dark:bg-slate-700 text-parkyar-text dark:text-slate-200 px-3 py-1 rounded-full font-bold mt-2 shadow-sm">
          {roleBadges[role]}
        </span>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 min-h-0 px-4 py-4 overflow-y-auto space-y-1.5 flex flex-col">
        {role === 'user' && (
          <>
            <NavLink to="/user/home" className={navLinkClass}>
              <Home className="h-5 w-5 shrink-0" />
              <span>جای پارک فعال</span>
            </NavLink>
            <NavLink to="/user/reserve" className={navLinkClass}>
              <PlusCircle className="h-5 w-5 shrink-0" />
              <span>رزرو جای پارک جدید</span>
            </NavLink>
            <NavLink to="/user/vehicles" className={navLinkClass}>
              <Car className="h-5 w-5 shrink-0" />
              <span>مدیریت خودروها</span>
            </NavLink>
            <NavLink to="/user/history" className={navLinkClass}>
              <History className="h-5 w-5 shrink-0" />
              <span>تاریخچه رزروها</span>
            </NavLink>
            <NavLink to="/user/profile" className={navLinkClass}>
              <UserCheck className="h-5 w-5 shrink-0" />
              <span>ویرایش پروفایل</span>
            </NavLink>
            <NavLink to="/user/support" className={navLinkClass}>
              <LifeBuoy className="h-5 w-5 shrink-0" />
              <span>پشتیبانی</span>
            </NavLink>
          </>
        )}

        {role === 'admin' && (
          <>
            <NavLink to="/admin/home" className={navLinkClass}>
              <Home className="h-5 w-5 shrink-0" />
              <span>پارکینگ‌های من</span>
            </NavLink>
            <NavLink to="/admin/operators" className={navLinkClass}>
              <Users className="h-5 w-5 shrink-0" />
              <span>مدیریت اپراتورها</span>
            </NavLink>
            <NavLink to="/admin/profile" className={navLinkClass}>
              <UserCheck className="h-5 w-5 shrink-0" />
              <span>ویرایش پروفایل</span>
            </NavLink>
          </>
        )}

        {role === 'operator' && (
          <>
            <NavLink to="/operator/home" className={navLinkClass}>
              <Home className="h-5 w-5 shrink-0" />
              <span>ثبت ورود و خروج</span>
            </NavLink>
            <NavLink to="/operator/profile" className={navLinkClass}>
              <UserCheck className="h-5 w-5 shrink-0" />
              <span>ویرایش پروفایل</span>
            </NavLink>
          </>
        )}
      </nav>

      {/* Date, Time, Dark Mode & Logout */}
      <div className="p-4 border-t border-slate-200/50 dark:border-slate-700 space-y-3 bg-slate-100/30 dark:bg-slate-800/50 shrink-0">
        <DarkModeToggle />

        {/* Live Persian Date & Time */}
        <div className="flex flex-col gap-1 px-2.5 text-xs text-slate-500 dark:text-slate-400 text-right">
          <div className="flex items-center justify-end gap-1.5 font-medium">
            <span>{formattedTime}</span>
            <Clock className="h-3.5 w-3.5" />
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <span>{formattedDate}</span>
            <Calendar className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="flex items-center justify-between w-full p-2.5 rounded-lg text-red-600 hover:bg-red-50 transition-all font-bold text-sm text-right"
        >
          <span>خروج از حساب</span>
          <LogOut className="h-5 w-5" />
        </button>
      </div>
      </div>
    </>
  );
};
export default Sidebar;
