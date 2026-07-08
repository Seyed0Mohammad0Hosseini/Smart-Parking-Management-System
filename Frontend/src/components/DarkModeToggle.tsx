import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const DarkModeToggle: React.FC = () => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      title={isDark ? "تغییر به پوسته روشن" : "تغییر به پوسته تاریک"}
      className="flex items-center justify-between w-full p-2.5 rounded-lg text-parkyar-text dark:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-all font-medium text-sm"
    >
      <span className="text-right">حالت شب</span>
      <div className="relative w-12 h-6 rounded-full bg-slate-200 dark:bg-slate-600 transition-colors duration-300">
        <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300 flex items-center justify-center ${isDark ? 'right-0.5' : 'left-0.5'}`}>
          {isDark ? (
            <Moon className="h-3 w-3 text-indigo-500" />
          ) : (
            <Sun className="h-3 w-3 text-amber-500" />
          )}
        </div>
      </div>
    </button>
  );
};
export default DarkModeToggle;
