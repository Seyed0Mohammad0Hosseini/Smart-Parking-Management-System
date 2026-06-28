import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import InputField from '../../components/InputField';
import Button from '../../components/Button';
import LoginSplash from '../../components/LoginSplash';
import { User, Lock, AlertCircle } from 'lucide-react';

export const UserLogin: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('amir');
  const [password, setPassword] = useState('1234');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSplash, setShowSplash] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login(username, password, 'user');
      setShowSplash(true);
    } catch (err: any) {
      setError(err.message || 'خطا در برقراری ارتباط');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-extrabold text-parkyar-text">ورود به حساب کاربری</h1>
        <p className="text-sm text-slate-500">برای رزرو جای پارک وارد حساب خود شوید</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-right dir-rtl">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <InputField
          label="نام کاربری"
          placeholder="نام کاربری خود را وارد کنید"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          icon={<User className="h-5 w-5" />}
          required
        />

        <InputField
          label="کلمه عبور"
          type="password"
          placeholder="کلمه عبور خود را وارد کنید"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          icon={<Lock className="h-5 w-5" />}
          required
        />

        {/* Options: Remember Me & Forgot Password */}
        <div className="flex items-center justify-between text-sm dir-rtl mb-2">
          <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-600">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded text-parkyar-accent focus:ring-parkyar-accent h-4 w-4"
            />
            <span>مرا به خاطر بسپار</span>
          </label>
          <Link
            to="/forgot-password"
            className="text-parkyar-accent hover:text-sky-600 font-bold hover:underline"
          >
            فراموشی رمز عبور؟
          </Link>
        </div>

        <Button type="submit" className="w-full" isLoading={isLoading}>
          ورود به حساب
        </Button>
      </form>

      {/* Toggles and Registration link */}
      <div className="space-y-4 pt-4 border-t border-slate-100 text-center">
        <div className="text-sm text-slate-600">
          حساب کاربری ندارید؟{' '}
          <Link to="/register" className="text-parkyar-accent hover:text-sky-600 font-bold hover:underline">
            ثبت‌نام کنید
          </Link>
        </div>

        {/* Panel Toggles */}
        <div className="flex justify-center gap-6 text-xs font-bold text-slate-500 pt-2">
          <Link to="/login/admin" className="hover:text-parkyar-text transition-colors">
            ورود مدیران سیستم
          </Link>
          <span className="text-slate-300">|</span>
          <Link to="/login/operator" className="hover:text-parkyar-text transition-colors">
            ورود اپراتورهای پارکینگ
          </Link>
        </div>
      </div>

      {showSplash && <LoginSplash onComplete={() => navigate('/user/home')} />}
    </div>
  );
};
export default UserLogin;
