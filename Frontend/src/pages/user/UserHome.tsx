import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { reservationsApi } from '../../api/reservations';
import { Reservation } from '../../types';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { Calendar, Clock, CreditCard, XCircle, AlertCircle, MapPin, Car } from 'lucide-react';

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
      await reservationsApi.cancel(cancelTarget.reservation_id);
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
        <EmptyState
          icon={Car}
          title="جای پارک فعالی ندارید"
          description="شما در حال حاضر هیچ جای پارک رزرو شده فعالی ندارید. می‌توانید با رفتن به بخش رزرو، یک جای پارک جدید ثبت کنید."
          action={
            <Button onClick={() => navigate('/user/reserve')}>
              همین حالا رزرو کنید
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
          {reservations.map((res) => {
            const startDate = new Date(res.start_time);
            const endDate = new Date(res.end_time);
            const dateStr = startDate.toLocaleDateString('fa-IR');
            const timeRange = `${startDate.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })} تا ${endDate.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}`;

            return (
            <div
              key={res.reservation_id}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-md hover:shadow-lg transition-all overflow-hidden flex flex-col justify-between"
            >
              {/* Header Info */}
              <div className="p-6 pb-4 border-b border-slate-100 dark:border-slate-700/50 text-right dir-rtl">
                <div className="flex justify-between items-start mb-3">
                  {(() => {
                    const statusStyles: Record<string, string> = {
                      PENDING: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
                      CONFIRMED: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
                      ACTIVE: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
                    };
                    const statusLabels: Record<string, string> = {
                      PENDING: 'در انتظار پرداخت',
                      CONFIRMED: 'پرداخت شده',
                      ACTIVE: 'در حال استفاده',
                    };
                    return (
                      <span className={`text-xs font-extrabold px-3 py-1 rounded-full ${statusStyles[res.status] || 'bg-slate-100 text-slate-600'}`}>
                        {statusLabels[res.status] || res.status}
                      </span>
                    );
                  })()}
                  <h4 className="font-extrabold text-base text-slate-800 dark:text-slate-100">{res.parking_name}</h4>
                </div>
                
                <div className="space-y-2 mt-4 text-slate-600 dark:text-slate-300 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span>{dateStr}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-400" />
                    <span>{timeRange}</span>
                  </div>
                  <div className="flex items-center gap-2 text-parkyar-text">
                    <span className="text-slate-400 font-normal">پلاک خودرو:</span>
                    <span className="font-bold dir-ltr inline-block">{res.vehicle_plate}</span>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-50 dark:border-slate-700/50 mt-3">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span>{`جایگاه: ${res.slot_number || 'نامشخص'}`}</span>
                  </div>
                </div>
              </div>

              {/* Price & Action */}
              <div className="bg-slate-50/80 dark:bg-slate-800/80 px-6 py-4 flex items-center justify-between">
                <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-3">
                  {res.status === 'PENDING' && (
                    <button
                      onClick={() => navigate(`/user/payment/${res.reservation_id}`, { state: { reservation: res } })}
                      className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1.5 rounded-lg border border-emerald-100 dark:border-emerald-800"
                    >
                      <CreditCard className="h-4 w-4" />
                      پرداخت صورتحساب
                    </button>
                  )}
                  <button
                    onClick={() => handleCancelClick(res)}
                    className="flex items-center gap-1 text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                  >
                    <XCircle className="h-4 w-4" />
                    لغو رزرو
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-right font-black text-slate-700 dark:text-slate-200">
                  <span className="text-base">{Number(res.final_price || 0).toLocaleString('fa-IR')}</span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">تومان</span>
                </div>
              </div>
            </div>
            );
          })}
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
              آیا از لغو رزرو خود در <strong>{cancelTarget?.parking_name}</strong> مطمئن هستید؟ هزینه کسر شده بر اساس ضوابط به کیف پول شما بازگردانده خواهد شد.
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
