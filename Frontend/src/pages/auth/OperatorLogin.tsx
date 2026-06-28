import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import InputField from '../../components/InputField';
import Button from '../../components/Button';
import LoginSplash from '../../components/LoginSplash';
import { UserCheck, Lock, AlertCircle } from 'lucide-react';

export const OperatorLogin: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('operator');
  const [password, setPassword] = useState('operator');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSplash, setShowSplash] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login(username, password, 'operator');
      setShowSplash(true);
    } catch (err: any) {
      setError(err.message || 'خطا در ورود به حساب');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-extrabold text-parkyar-text">ورود به حساب اپراتور</h1>
        <p className="text-sm text-slate-500">پنل مخصوص متصدیان و اپراتورهای پارکینگ‌ها</p>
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
          label="نام کاربری اپراتور"
          placeholder="نام کاربری خود را وارد کنید"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          icon={<UserCheck className="h-5 w-5" />}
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

        <Button type="submit" className="w-full bg-slate-800 hover:bg-slate-900" isLoading={isLoading}>
          ورود به پنل اپراتور
        </Button>
      </form>

      {/* Toggle Links */}
      <div className="space-y-3 pt-4 border-t border-slate-100 text-center">
        <div className="flex justify-center gap-6 text-xs font-bold text-slate-500">
          <Link to="/login" className="hover:text-parkyar-text transition-colors">
            ورود کاربران عادی
          </Link>
          <span className="text-slate-300">|</span>
          <Link to="/login/admin" className="hover:text-parkyar-text transition-colors">
            ورود مدیران سیستم
          </Link>
        </div>
      </div>

      {showSplash && <LoginSplash onComplete={() => navigate('/operator/home')} />}
    </div>
  );
};
export default OperatorLogin;
