import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { parkingLotsApi } from '../../api/parkingLots';
import { ParkingLot } from '../../types';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import { ArrowRight, MapPin, Phone, Building2, User, DollarSign, Percent } from 'lucide-react';

export const ParkingLotInfo: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [lot, setLot] = useState<ParkingLot | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      parkingLotsApi.get(id)
        .then(setLot)
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <svg className="animate-spin h-8 w-8 text-parkyar-dark" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
    );
  }

  if (!lot) {
    return (
      <div className="text-center p-8 bg-slate-50 dark:bg-slate-800 rounded-2xl dir-rtl border border-slate-200 dark:border-slate-700">
        <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">پارکینگ مورد نظر یافت نشد.</h3>
        <Button className="mt-4" onClick={() => navigate('/admin/home')}>بازگشت به داشبورد</Button>
      </div>
    );
  }

  const occupancyPercent = lot.capacity > 0 ? Math.round((lot.occupied / lot.capacity) * 100) : 0;

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title={`اطلاعات بیشتر - ${lot.name}`}>
        <Button variant="outline" icon={<ArrowRight className="h-4 w-4" />} onClick={() => navigate('/admin/home')}>
          بازگشت به داشبورد
        </Button>
      </PageHeader>

      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-300 text-right dir-rtl">
        {/* Banner Column */}
        <div className="md:col-span-1 space-y-4">
          <img
            src={lot.image}
            alt={lot.name}
            className="w-full h-56 object-cover rounded-2xl border border-slate-200 dark:border-slate-700 shadow-md"
          />

          <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-4">
            <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100">وضعیت فعلی ظرفیت</h4>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-slate-500 dark:text-slate-400">{occupancyPercent}% پر شده</span>
                <span className="text-slate-800 dark:text-slate-200">{lot.occupied} / {lot.capacity} خودرو</span>
              </div>
              <div className="w-full h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    occupancyPercent > 90 ? 'bg-red-500' : occupancyPercent > 70 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${occupancyPercent}%` }}
                ></div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold">
              <span>طبقات کل: {lot.floors}</span>
              <span>جای پارک آزاد: {lot.capacity - lot.occupied}</span>
            </div>
          </div>
        </div>

        {/* Info Sheets */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 md:p-8 space-y-6">
            <div className="border-b border-slate-100 dark:border-slate-700 pb-4">
              <h3 className="text-xl font-black text-slate-800 dark:text-slate-100">{lot.name}</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">شناسه پارکینگ: {lot.id}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-lg shrink-0">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 block">تعداد کل طبقات</span>
                  <span className="font-extrabold text-slate-700 dark:text-slate-200">{lot.floors} طبقه</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg shrink-0">
                  <DollarSign className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 block">نرخ توقف ساعتی</span>
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-400">{lot.pricing.toLocaleString('fa-IR')} تومان</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-lg shrink-0">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 block">تلفن تماس پارکینگ</span>
                  <span className="font-extrabold text-slate-700 dark:text-slate-200">{lot.phone}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-lg shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 block">مختصات جغرافیایی</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{lot.coords[0].toFixed(4)} , {lot.coords[1].toFixed(4)}</span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-700 pt-5 space-y-2">
              <span className="text-xs text-slate-400 dark:text-slate-500 font-bold">آدرس پستی</span>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">{lot.address}</p>
            </div>
          </div>

          {/* Assigned Operators list */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
            <h4 className="font-extrabold text-base text-slate-800 dark:text-slate-100 mb-4 pb-2.5 border-b border-slate-100 dark:border-slate-700">اپراتورهای متصدی فعال</h4>
            
            {lot.operators.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500">هیچ اپراتوری به این پارکینگ اختصاص نیافته است.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {lot.operators.map((opName, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/50 rounded-xl"
                  >
                    <div className="w-10 h-10 rounded-lg bg-parkyar-dark dark:bg-sky-500 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                      {idx + 1}
                    </div>
                    <div className="text-right">
                      <h5 className="font-bold text-sm text-slate-800 dark:text-slate-200">{opName}</h5>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">اپراتور نوبت کاری</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
export default ParkingLotInfo;
