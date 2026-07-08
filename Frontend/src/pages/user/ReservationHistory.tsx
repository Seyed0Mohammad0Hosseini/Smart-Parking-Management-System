import React, { useState, useEffect } from 'react';
import { reservationsApi } from '../../api/reservations';
import { Reservation } from '../../types';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import EmptyState from '../../components/EmptyState';
import { Calendar, Clock, Car, Search, CreditCard } from 'lucide-react';

export const ReservationHistory: React.FC = () => {
  const navigate = useNavigate();
  const [history, setHistory] = useState<Reservation[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<Reservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');

  useEffect(() => {
    reservationsApi.getHistory().then((data) => {
      const sortedData = data.sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());
      setHistory(sortedData);
      setFilteredHistory(sortedData);
      setIsLoading(false);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    if (statusFilter === 'all') {
      setFilteredHistory(history);
    } else if (statusFilter === 'active') {
      setFilteredHistory(history.filter(item => ['PENDING', 'CONFIRMED', 'ACTIVE'].includes(item.status)));
    } else if (statusFilter === 'completed') {
      setFilteredHistory(history.filter(item => item.status === 'COMPLETED'));
    } else if (statusFilter === 'cancelled') {
      setFilteredHistory(history.filter(item => ['CANCELLED', 'EXPIRED'].includes(item.status)));
    }
  }, [statusFilter, history]);

  const getStatusBadge = (status: Reservation['status']) => {
    const styles: Record<string, string> = {
      PENDING: 'bg-amber-100 text-amber-700',
      CONFIRMED: 'bg-blue-100 text-blue-700',
      ACTIVE: 'bg-emerald-100 text-emerald-700',
      COMPLETED: 'bg-slate-100 text-slate-700',
      CANCELLED: 'bg-red-100 text-red-700',
      EXPIRED: 'bg-orange-100 text-orange-700'
    };
    const labels: Record<string, string> = {
      PENDING: 'در انتظار پرداخت',
      CONFIRMED: 'پرداخت شده',
      ACTIVE: 'در حال استفاده',
      COMPLETED: 'خاتمه یافته',
      CANCELLED: 'لغو شده',
      EXPIRED: 'منقضی شده'
    };
    return (
      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="تاریخچه رزروهای من">
        {/* Filters */}
        <div className="flex gap-2 bg-slate-100 p-1 rounded-lg text-xs font-bold text-slate-600 dir-rtl select-none">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-md transition-all ${statusFilter === 'all' ? 'bg-white text-parkyar-text shadow-sm' : 'hover:bg-slate-200/50'}`}
          >
            همه
          </button>
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-md transition-all ${statusFilter === 'active' ? 'bg-white text-parkyar-text shadow-sm' : 'hover:bg-slate-200/50'}`}
          >
            فعال
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={`px-3 py-1.5 rounded-md transition-all ${statusFilter === 'completed' ? 'bg-white text-parkyar-text shadow-sm' : 'hover:bg-slate-200/50'}`}
          >
            خاتمه یافته
          </button>
          <button
            onClick={() => setStatusFilter('cancelled')}
            className={`px-3 py-1.5 rounded-md transition-all ${statusFilter === 'cancelled' ? 'bg-white text-parkyar-text shadow-sm' : 'hover:bg-slate-200/50'}`}
          >
            لغو شده
          </button>
        </div>
      </PageHeader>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <svg className="animate-spin h-8 w-8 text-parkyar-dark" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      ) : filteredHistory.length === 0 ? (
        <EmptyState
          icon={Search}
          title="هیچ موردی یافت نشد"
          description="با این فیلتر انتخابی، سابقه ای یافت نشد و یا هنوز رزروی ثبت نکرده‌اید."
        />
      ) : (
        <div className="space-y-4 max-w-4xl w-full mx-auto animate-in fade-in duration-300">
          {filteredHistory.map((item) => {
            const startDate = new Date(item.start_time);
            const endDate = new Date(item.end_time);
            const dateStr = startDate.toLocaleDateString('fa-IR');
            const timeRange = `${startDate.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })} تا ${endDate.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}`;
            
            return (
            <div
              key={item.reservation_id}
              className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 flex flex-col md:flex-row items-center justify-between gap-4 text-right dir-rtl hover:shadow-md transition-shadow"
            >
              {/* Left/Main Details */}
              <div className="flex flex-col md:flex-row items-center gap-6 w-full md:w-auto">
                <div className="text-3xl bg-slate-100 dark:bg-slate-900/50 w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-inner">
                  🅿️
                </div>
                
                <div className="space-y-1.5 text-center md:text-right">
                  <h4 className="font-extrabold text-base text-slate-800 dark:text-slate-100">{item.parking_name}</h4>
                  
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {dateStr}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {timeRange}
                    </span>
                    <span className="flex items-center gap-1">
                      <Car className="h-3.5 w-3.5" />
                      <span className="dir-ltr inline-block">{item.vehicle_plate}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Status and Pricing */}
              <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto border-t md:border-t-0 pt-3 md:pt-0 border-slate-100 dark:border-slate-700/50">
                {item.status === 'PENDING' && (
                  <button
                    onClick={() => navigate(`/user/payment/${item.reservation_id}`, { state: { reservation: item } })}
                    className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1.5 rounded-lg border border-emerald-100 dark:border-emerald-800"
                  >
                    <CreditCard className="h-4 w-4" />
                    پرداخت صورتحساب
                  </button>
                )}
                {getStatusBadge(item.status)}
                
                <div className="flex items-center gap-1 font-black text-slate-800 dark:text-slate-200 text-base">
                  <span>{Number(item.final_price || 0).toLocaleString('fa-IR')}</span>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">تومان</span>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
export default ReservationHistory;
