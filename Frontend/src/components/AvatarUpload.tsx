import React, { useRef } from 'react';
import { Camera, Trash2 } from 'lucide-react';

interface AvatarUploadProps {
  currentSrc: string;
  onUpload: (base64: string) => void;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses: Record<string, string> = {
  sm: 'w-16 h-16',
  md: 'w-20 h-20',
  lg: 'w-24 h-24',
};

const iconSizes: Record<string, string> = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
};

const AvatarUpload: React.FC<AvatarUploadProps> = ({
  currentSrc,
  onUpload,
  name,
  size = 'md',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpload(reader.result);
      }
    };
    reader.readAsDataURL(file);

    // Reset input so the same file can be selected again
    e.target.value = '';
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpload('');
  };

  const sizeClass = sizeClasses[size];
  const iconSize = iconSizes[size];

  return (
    <div className="relative inline-block group">
      {/* Avatar circle */}
      <button
        type="button"
        onClick={handleClick}
        className={`
          ${sizeClass} rounded-full overflow-hidden border-2 border-slate-200 dark:border-slate-600
          cursor-pointer transition-all duration-300
          group-hover:border-parkyar-accent dark:group-hover:border-parkyar-accent
          group-hover:shadow-lg
          focus:outline-none focus:ring-2 focus:ring-parkyar-accent focus:ring-offset-2
          dark:focus:ring-offset-slate-800
        `}
        aria-label={`آپلود تصویر ${name}`}
      >
        {currentSrc ? (
          <img
            src={currentSrc}
            alt={name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-parkyar-accent to-parkyar-bgStart flex items-center justify-center text-white font-extrabold text-lg">
            {name.charAt(0)}
          </div>
        )}

        {/* Camera overlay for hover effect (desktop) */}
        <div className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center pointer-events-none" />
      </button>

      {/* Always visible Edit Badge */}
      <button
        type="button"
        onClick={handleClick}
        className="
          absolute bottom-0 right-0 p-1.5 rounded-full
          bg-parkyar-accent text-white shadow-md border-2 border-white dark:border-slate-800
          transition-all duration-300
          hover:bg-parkyar-dark
          focus:outline-none focus:ring-2 focus:ring-parkyar-accent
          z-10
        "
        aria-label="تغییر تصویر"
      >
        <Camera className="h-3 w-3 md:h-4 md:w-4" />
      </button>

      {/* Delete button (only when there's a custom image) */}
      {currentSrc && !currentSrc.includes('unsplash.com') && (
        <button
          type="button"
          onClick={handleDelete}
          className="
            absolute bottom-0 left-0 p-1.5 rounded-full
            bg-red-500 text-white shadow-md border-2 border-white dark:border-slate-800
            transition-all duration-300
            hover:bg-red-600
            focus:outline-none focus:ring-2 focus:ring-red-400
            z-10
          "
          aria-label="حذف تصویر"
        >
          <Trash2 className="h-3 w-3 md:h-4 md:w-4" />
        </button>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        aria-hidden="true"
      />
    </div>
  );
};

export default AvatarUpload;
