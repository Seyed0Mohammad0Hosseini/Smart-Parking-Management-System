import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: React.ReactNode;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  error,
  icon,
  className = '',
  type = 'text',
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPasswordType = type === 'password';
  const currentType = isPasswordType ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="w-full mb-4">
      <label className="block text-sm font-medium text-parkyar-text dark:text-slate-300 mb-1.5 text-right">
        {label}
      </label>
      <div className="relative rounded-lg shadow-sm">
        {icon && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-500 dark:text-slate-400">
            {icon}
          </div>
        )}
        <input
          type={currentType}
          className={`w-full rounded-lg bg-parkyar-input/50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-parkyar-accent/50 focus:border-parkyar-accent text-right text-parkyar-text dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 transition-all ${
            icon ? 'pr-10' : ''
          } ${isPasswordType ? 'pl-10 text-left dir-ltr' : ''} ${error ? 'border-red-500 ring-2 ring-red-500/20' : ''} ${className}`}
          {...props}
        />
        {isPasswordType && (
          <button
            type="button"
            className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-parkyar-accent dark:hover:text-sky-400 transition-colors focus:outline-none"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex={-1}
            aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
      {error && (
        <p className="mt-1 text-xs text-red-500 text-right font-medium">
          {error}
        </p>
      )}
    </div>
  );
};
export default InputField;
