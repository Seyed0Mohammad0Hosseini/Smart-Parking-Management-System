import React from 'react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  error?: string;
}

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  options,
  error,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full mb-4">
      <label className="block text-sm font-medium text-parkyar-text dark:text-slate-300 mb-1.5 text-right">
        {label}
      </label>
      <select
        className={`w-full rounded-lg bg-parkyar-input/50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-parkyar-accent/50 focus:border-parkyar-accent text-right text-parkyar-text dark:text-slate-200 transition-all ${
          error ? 'border-red-500 ring-2 ring-red-500/20' : ''
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="mt-1 text-xs text-red-500 text-right font-medium">
          {error}
        </p>
      )}
    </div>
  );
};
export default SelectField;
