import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth';
import InputField from '../../components/InputField';
import Button from '../../components/Button';
import { User, Phone, Mail, Lock, AlertCircle } from 'lucide-react';

export const Register: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      // Call simulated register endpoint
      await authApi.register(name, username, phone, email, password);
      // Auto login
      await login(username, password, 'user');
      navigate('/user/home');
    } catch (err: any) {
      setError(err.message || 'خطا در ثبت نام. لطفاً دوباره تلاش کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-extrabold text-parkyar-text">ایجاد حساب کاربری</h1>
        <p className="text-sm text-slate-500">برای عضویت در سامانه پارک‌یار فرم زیر را پر کنید</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-right dir-rtl">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <InputField
          label="نام و نام خانوادگی"
          placeholder="مثال: علی محمدی"
          value={name}
          onChange={(e) => setName(e.target.value)}
          icon={<User className="h-5 w-5" />}
          required
        />

        <InputField
          label="نام کاربری"
          placeholder="مثال: ali_m"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          icon={<User className="h-5 w-5" />}
          required
        />

        <InputField
          label="شماره تلفن همراه"
          placeholder="مثال: 09123456789"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          icon={<Phone className="h-5 w-5" />}
          required
        />

        <InputField
          label="پست الکترونیکی (اختیاری)"
          type="email"
          placeholder="مثال: info@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          icon={<Mail className="h-5 w-5" />}
        />

        <InputField
          label="کلمه عبور"
          type="password"
          placeholder="حداقل ۸ کاراکتر"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          icon={<Lock className="h-5 w-5" />}
          required
        />

        <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
          ایجاد حساب و ورود
        </Button>
      </form>

      {/* Login link */}
      <div className="pt-3 border-t border-slate-100 text-center text-sm text-slate-600">
        قبلاً ثبت‌نام کرده‌اید؟{' '}
        <Link to="/login" className="text-parkyar-accent hover:text-sky-600 font-bold hover:underline">
          وارد شوید
        </Link>
      </div>
    </div>
  );
};
export default Register;
