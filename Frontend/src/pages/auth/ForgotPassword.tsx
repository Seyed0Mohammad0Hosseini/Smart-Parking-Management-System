import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../api/auth';
import InputField from '../../components/InputField';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { User, AlertCircle, CheckCircle2 } from 'lucide-react';

export const ForgotPassword: React.FC = () => {
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await authApi.forgotPassword(username);
      setMessage(response.message);
      setShowModal(true);
    } catch (err: any) {
      setError(err.message || 'نام کاربری یافت نشد.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-extrabold text-parkyar-text">بازیابی کلمه عبور</h1>
        <p className="text-sm text-slate-500">نام کاربری خود را وارد کنید تا لینک بازیابی ارسال شود</p>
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
          placeholder="نام کاربری حساب خود را وارد کنید"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          icon={<User className="h-5 w-5" />}
          required
        />

        <Button type="submit" className="w-full" isLoading={isLoading}>
          ارسال لینک بازیابی
        </Button>
      </form>

      {/* Login link */}
      <div className="pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
        رمز عبور خود را به یاد آورده‌اید؟{' '}
        <Link to="/login" className="text-parkyar-accent hover:text-sky-600 font-bold hover:underline">
          وارد شوید
        </Link>
      </div>

      {/* Success Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="درخواست موفقیت‌آمیز">
        <div className="flex flex-col items-center gap-4 text-center py-4">
          <CheckCircle2 className="h-16 w-16 text-emerald-500 animate-bounce" />
          <h4 className="font-bold text-lg text-slate-800">عملیات با موفقیت انجام شد</h4>
          <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
            {message}
          </p>
          <Link
            to="/login"
            className="mt-4 px-6 py-2.5 bg-parkyar-dark text-white rounded-lg font-bold text-sm hover:bg-slate-700 transition-colors"
          >
            بازگشت به صفحه ورود
          </Link>
        </div>
      </Modal>
    </div>
  );
};
export default ForgotPassword;
