import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { reservationsApi } from '../../api/reservations';
import { Reservation } from '../../types';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { Calendar, Clock, CreditCard, XCircle, AlertCircle, MapPin } from 'lucide-react';

export const UserHome: React.FC = () => {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Reservation | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchReservations = async () => {
    setIsLoading(true);
    try {
      const data = await reservationsApi.list();
      setReservations(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const handleCancelClick = (res: Reservation) => {
    setCancelTarget(res);
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await reservationsApi.cancel(cancelTarget.id);
      setCancelTarget(null);
      // Reload list
      await fetchReservations();
    } catch (e) {
      console.error(e);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="جای پارک‌های فعال من">
        <Button variant="primary" onClick={() => navigate('/user/reserve')}>
          رزرو جای پارک جدید
        </Button>
      </PageHeader>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 overflow-hidden flex flex-col justify-between h-[216px] animate-pulse"
            >
              <div className="p-6 pb-4 border-b border-slate-100 dark:border-slate-700">
                <div className="flex justify-between items-center mb-5">
                  <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-full w-20"></div>
                  <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-32"></div>
                </div>
                <div className="space-y-3 mt-4 flex flex-col items-end">
                  <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-full"></div>
                  <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
                  <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2"></div>
                </div>
              </div>
              <div className="bg-slate-50/50 dark:bg-slate-800/30 px-6 py-4 flex items-center justify-between">
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-20"></div>
                <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-24"></div>
              </div>
            </div>
          ))}
        </div>
      ) : reservations.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-200 py-16 animate-in fade-in duration-300">
          <div className="text-6xl mb-4">🚗</div>
          <h3 className="text-lg font-bold text-parkyar-text mb-2">جای پارک فعالی ندارید</h3>
          <p className="text-sm text-slate-500 max-w-sm leading-relaxed mb-6">
            شما در حال حاضر هیچ جای پارک رزرو شده فعالی ندارید. می‌توانید با رفتن به بخش رزرو، یک جای پارک جدید ثبت کنید.
          </p>
          <Button onClick={() => navigate('/user/reserve')}>
            همین حالا رزرو کنید
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
          {reservations.map((res) => (
            <div
              key={res.id}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-md hover:shadow-lg transition-all overflow-hidden flex flex-col justify-between"
            >
              {/* Header Info */}
              <div className="p-6 pb-4 border-b border-slate-100 dark:border-slate-700/50 text-right dir-rtl">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
                    پرداخت شده
                  </span>
                  <h4 className="font-extrabold text-base text-slate-800 dark:text-slate-100">{res.parkingLotName}</h4>
                </div>
                
                {/* Details list */}
                <div className="space-y-2 mt-4 text-slate-600 dark:text-slate-300 text-sm">
                  <div className="flex items-center justify-end gap-2">
                    <span>{res.date}</span>
                    <Calendar className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <span>{res.timeRange}</span>
                    <Clock className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="flex items-center justify-end gap-2 font-bold text-parkyar-text">
                    <span>{res.vehiclePlate}</span>
                    <span className="text-slate-400 font-normal">خودرو:</span>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-50 dark:border-slate-700/50 mt-3">
                    <span>{res.spotDetails || 'طبقه: ۲ | جایگاه: B-14'}</span>
                    <MapPin className="h-4 w-4 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Price & Action */}
              <div className="bg-slate-50/80 dark:bg-slate-800/80 px-6 py-4 flex items-center justify-between">
                <button
                  onClick={() => handleCancelClick(res)}
                  className="flex items-center gap-1 text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                >
                  <XCircle className="h-4 w-4" />
                  لغو رزرو
                </button>
                <div className="flex items-center gap-1.5 text-right font-black text-slate-700 dark:text-slate-200">
                  <span className="text-base">{res.cost.toLocaleString('fa-IR')}</span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">تومان</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      <Modal
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title="لغو رزرو جای پارک"
      >
        <div className="space-y-4 py-2 text-right dir-rtl">
          <div className="flex gap-3 text-amber-600 bg-amber-50 p-4 rounded-xl border border-amber-200">
            <AlertCircle className="h-6 w-6 shrink-0" />
            <p className="text-sm leading-relaxed">
              آیا از لغو رزرو خود در <strong>{cancelTarget?.parkingLotName}</strong> در تاریخ {cancelTarget?.date} مطمئن هستید؟ هزینه کسر شده بر اساس ضوابط به کیف پول شما بازگردانده خواهد شد.
            </p>
          </div>
          
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              انصراف
            </Button>
            <Button variant="danger" onClick={confirmCancel} isLoading={isCancelling}>
              تایید و لغو رزرو
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
export default UserHome;
