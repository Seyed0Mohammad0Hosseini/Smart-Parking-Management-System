import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-center animate-in fade-in zoom-in-95 duration-500">
      <div className="bg-white dark:bg-slate-800 w-20 h-20 rounded-full flex items-center justify-center shadow-sm border border-slate-100 dark:border-slate-700 mb-5 relative group">
        <div className="absolute inset-0 bg-parkyar-dark/5 dark:bg-sky-500/10 rounded-full scale-150 opacity-0 group-hover:opacity-100 transition-all duration-500"></div>
        <Icon className="w-10 h-10 text-slate-400 dark:text-slate-500 relative z-10 transition-colors group-hover:text-parkyar-dark dark:group-hover:text-sky-400" />
      </div>
      <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed mb-6">
        {description}
      </p>
      {action && (
        <div className="mt-2">
          {action}
        </div>
      )}
    </div>
  );
};
export default EmptyState;
