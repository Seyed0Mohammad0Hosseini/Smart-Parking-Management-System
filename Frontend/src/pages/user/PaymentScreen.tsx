import React, { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { reservationsApi } from '../../api/reservations';
import { CreditCard, Tag, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Reservation } from '../../types';

export const PaymentScreen: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const reservation = location.state?.reservation as Reservation;

  const [discountCode, setDiscountCode] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // If accessed directly without state
  if (!reservation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 text-slate-500">
        <p>اطلاعات رزرو یافت نشد. لطفاً از طریق لیست رزروها اقدام کنید.</p>
        <button 
          onClick={() => navigate('/user/history')}
          className="mt-4 px-4 py-2 bg-parkyar-accent text-white rounded-lg font-bold"
        >
          بازگشت به تاریخچه
        </button>
      </div>
    );
  }

  const handlePayment = async () => {
    setIsProcessing(true);
    setErrorMsg('');
    try {
      await reservationsApi.pay(reservation.reservation_id);
      setSuccess(true);
      // Wait for 2 seconds then navigate back
      setTimeout(() => {
        navigate('/user');
      }, 2000);
    } catch (err: any) {
      setErrorMsg(err.message || 'خطا در پرداخت. لطفا مجدد تلاش کنید.');
      setIsProcessing(false);
    }
  };

  if (success) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-300">
        <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/50 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
        </div>
        <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-2">پرداخت با موفقیت انجام شد!</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-sm">
          وضعیت رزرو شما با موفقیت به پرداخت شده تغییر یافت. در حال انتقال به پنل...
        </p>
      </div>
    );
  }

  const startDate = new Date(reservation.start_time);
  const endDate = new Date(reservation.end_time);
  const dateStr = startDate.toLocaleDateString('fa-IR');
  const timeRange = `${startDate.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })} تا ${endDate.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}`;

  return (
    <div className="flex-1 flex flex-col pb-10">
      <div className="flex items-center gap-3 mb-6 p-1 dir-rtl text-right">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-black text-parkyar-text dark:text-slate-100">صورتحساب و پرداخت</h1>
      </div>

      <div className="max-w-2xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 dir-rtl text-right">
        {/* Reservation Details Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 flex flex-col shadow-sm">
          <h3 className="font-extrabold text-lg text-slate-800 dark:text-slate-100 mb-4 pb-4 border-b border-slate-100 dark:border-slate-700/50">
            خلاصه سفارش
          </h3>
          
          <div className="space-y-4 text-sm flex-1">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">نام پارکینگ</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{reservation.parking_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">شماره جایگاه</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{reservation.slot_number || 'نامشخص'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">پلاک خودرو</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 dir-ltr inline-block">{reservation.vehicle_plate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">تاریخ رزرو</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{dateStr}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">ساعت ورود و خروج</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{timeRange}</span>
            </div>
          </div>
        </div>

        {/* Payment Logic Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 flex flex-col shadow-sm">
          <div className="mb-6">
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">کد تخفیف</label>
            <div className="flex gap-2">
              <input 
                type="text" 
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value)}
                placeholder="کد تخفیف را وارد کنید"
                className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-parkyar-accent dark:text-slate-100 placeholder-slate-400"
              />
              <button className="bg-slate-800 dark:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-slate-700 dark:hover:bg-slate-600 transition-colors">
                اعمال
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
              <Tag className="w-3 h-3" />
              در این نسخه کدهای تخفیف به صورت نمادین هستند.
            </p>
          </div>

          <div className="mt-auto space-y-4">
            <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 rounded-xl p-4 flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-bold">
              <span className="text-sm">مبلغ نهایی قابل پرداخت:</span>
              <div className="flex items-center gap-1">
                <span className="text-xl">{Number(reservation.final_price || 0).toLocaleString('fa-IR')}</span>
                <span className="text-xs">تومان</span>
              </div>
            </div>

            {errorMsg && (
              <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-3 rounded-lg text-center">
                {errorMsg}
              </div>
            )}

            <button 
              onClick={handlePayment}
              disabled={isProcessing}
              className="w-full bg-parkyar-accent hover:bg-parkyar-accent/90 text-white py-3.5 rounded-xl font-black transition-colors flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <>
                  <CreditCard className="w-5 h-5" />
                  پرداخت و تایید نهایی
                </>
              )}
            </button>
            <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>پرداخت امن (شبیه‌سازی شده)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentScreen;
