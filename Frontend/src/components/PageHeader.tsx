import React from 'react';
import NotificationsBell from './NotificationsBell';

interface PageHeaderProps {
  title: string;
  children?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, children }) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8 pb-4 border-b border-slate-200/50 dark:border-slate-700/50">
      {/* Title */}
      <h1 className="text-2xl font-extrabold text-parkyar-text dark:text-slate-100 text-right">
        {title}
      </h1>

      {/* Action Area */}
      <div className="flex items-center gap-3 justify-end md:justify-start">
        <NotificationsBell />
        {children}
      </div>
    </div>
  );
};
export default PageHeader;
