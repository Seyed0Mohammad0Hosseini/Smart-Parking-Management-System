import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import PageHeader from '../../components/PageHeader';
import InputField from '../../components/InputField';
import Button from '../../components/Button';
import AvatarUpload from '../../components/AvatarUpload';
import { User, Phone, Mail, Lock, AlertCircle } from 'lucide-react';

export const UserProfile: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const { showNotification } = useNotification();
  
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      await updateProfile({
        name,
        username,
        phone,
        email,
        ...(password ? { password } : {}),
        ...(avatar ? { avatar } : {})
      });
      showNotification('تغییرات با موفقیت ذخیره شد.', 'success');
      // Reset password field
      setPassword('');
    } catch (err: any) {
      setError(err.message || 'خطا در ویرایش اطلاعات');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="ویرایش پروفایل من" />

      <div className="max-w-2xl w-full mx-auto bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 md:p-8 animate-in fade-in duration-300">
        <form onSubmit={handleSubmit} className="space-y-5 text-right dir-rtl">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg flex items-center gap-2 text-sm font-bold">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col items-center pb-6 border-b border-slate-100 dark:border-slate-700">
            <AvatarUpload
              currentSrc={avatar || user?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'}
              onUpload={(base64) => setAvatar(base64)}
              name={name}
              size="md"
            />
            <span className="text-xs text-slate-400 dark:text-slate-500 mt-2">نام کاربری: {user?.username}</span>
          </div>

          <InputField
            label="نام و نام خانوادگی"
            value={name}
            onChange={(e) => setName(e.target.value)}
            icon={<User className="h-5 w-5" />}
          />

          <InputField
            label="نام کاربری"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            icon={<User className="h-5 w-5" />}
            required
          />

          <InputField
            label="شماره تلفن همراه"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            icon={<Phone className="h-5 w-5" />}
            required
          />

          <InputField
            label="پست الکترونیکی"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Mail className="h-5 w-5" />}
          />

          <InputField
            label="تغییر کلمه عبور (برای تغییر، فیلد را پر کنید)"
            type="password"
            placeholder="کلمه عبور جدید را وارد کنید"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock className="h-5 w-5" />}
          />

          <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-700">
            <Button type="submit" isLoading={isLoading}>
              ذخیره تغییرات
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default UserProfile;
