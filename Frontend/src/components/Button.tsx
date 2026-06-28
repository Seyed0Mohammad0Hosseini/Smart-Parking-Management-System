import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'outline';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  isLoading = false,
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 py-2.5 px-4 text-sm';
  
  const variants = {
    primary: 'bg-parkyar-dark hover:bg-slate-700 text-white focus:ring-slate-500 dark:bg-parkyar-accent dark:hover:bg-sky-600 dark:focus:ring-sky-400',
    secondary: 'bg-parkyar-card hover:bg-sky-200 text-parkyar-text focus:ring-sky-300 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200 dark:focus:ring-slate-500',
    danger: 'bg-red-500 hover:bg-red-600 text-white focus:ring-red-500 dark:bg-red-600 dark:hover:bg-red-700',
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white focus:ring-emerald-500 dark:bg-emerald-700 dark:hover:bg-emerald-800',
    outline: 'border border-slate-300 text-slate-700 hover:bg-slate-100 focus:ring-slate-400 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${
        disabled || isLoading ? 'opacity-60 cursor-not-allowed' : ''
      } ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          در حال پردازش...
        </>
      ) : (
        <div className="flex items-center gap-1.5 justify-center w-full">
          {icon && <span className="w-4 h-4">{icon}</span>}
          <span>{children}</span>
        </div>
      )}
    </button>
  );
};
export default Button;
