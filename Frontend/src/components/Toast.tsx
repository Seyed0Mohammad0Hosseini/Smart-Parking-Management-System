import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  id: string;
  message: string;
  type: NotificationType;
  duration: number;
  onRemove: (id: string) => void;
}

const typeConfig: Record<NotificationType, {
  icon: React.ElementType;
  bg: string;
  border: string;
  iconColor: string;
  progressColor: string;
}> = {
  success: {
    icon: CheckCircle2,
    bg: 'bg-emerald-50/90 dark:bg-emerald-900/80',
    border: 'border-emerald-200 dark:border-emerald-700',
    iconColor: 'text-emerald-500 dark:text-emerald-400',
    progressColor: 'bg-emerald-500 dark:bg-emerald-400',
  },
  error: {
    icon: AlertCircle,
    bg: 'bg-red-50/90 dark:bg-red-900/80',
    border: 'border-red-200 dark:border-red-700',
    iconColor: 'text-red-500 dark:text-red-400',
    progressColor: 'bg-red-500 dark:bg-red-400',
  },
  warning: {
    icon: AlertTriangle,
    bg: 'bg-amber-50/90 dark:bg-amber-900/80',
    border: 'border-amber-200 dark:border-amber-700',
    iconColor: 'text-amber-500 dark:text-amber-400',
    progressColor: 'bg-amber-500 dark:bg-amber-400',
  },
  info: {
    icon: Info,
    bg: 'bg-sky-50/90 dark:bg-sky-900/80',
    border: 'border-sky-200 dark:border-sky-700',
    iconColor: 'text-sky-500 dark:text-sky-400',
    progressColor: 'bg-sky-500 dark:bg-sky-400',
  },
};

const Toast: React.FC<ToastProps> = ({ id, message, type, duration, onRemove }) => {
  const [isExiting, setIsExiting] = useState(false);
  const config = typeConfig[type];
  const Icon = config.icon;

  useEffect(() => {
    const exitTimer = setTimeout(() => {
      setIsExiting(true);
    }, duration - 300);

    const removeTimer = setTimeout(() => {
      onRemove(id);
    }, duration);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, [id, duration, onRemove]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => onRemove(id), 300);
  };

  return (
    <div
      className={`
        relative flex items-center gap-3 w-80 p-4 rounded-2xl border shadow-lg
        backdrop-blur-md
        ${config.bg} ${config.border}
        text-parkyar-text dark:text-slate-100
      `}
      style={{
        animation: isExiting
          ? 'slideOutUp 0.3s ease-in forwards'
          : 'slideInDown 0.3s ease-out forwards',
      }}
      dir="rtl"
    >
      <Icon className={`h-5 w-5 flex-shrink-0 ${config.iconColor}`} />
      <p className="flex-1 text-sm font-medium text-right">{message}</p>
      <button
        onClick={handleClose}
        className="flex-shrink-0 p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
        aria-label="بستن"
      >
        <X className="h-4 w-4" />
      </button>
      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl overflow-hidden">
        <div
          className={`h-full ${config.progressColor} rounded-b-2xl`}
          style={{
            animation: `progressShrink ${duration}ms linear forwards`,
          }}
        />
      </div>
    </div>
  );
};

export default Toast;
