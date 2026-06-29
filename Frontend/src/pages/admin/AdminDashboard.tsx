import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL, fetchWithAuth } from '../../api/client';
import { parkingLotsApi } from '../../api/parkingLots';
import { ParkingLot, DashboardStats } from '../../types';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import { Building2, Users, Coins, Percent, MapPin, Plus, ArrowLeft } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load lots & stats
    const fetchDashboardData = async () => {
      try {
        const lotData = await parkingLotsApi.list();
        setLots(lotData);
        
        const statsResponse = await fetchWithAuth(`${API_BASE_URL}/parking/parkings/admin/stats/`);
        if (statsResponse.ok) {
          const statsResData = await statsResponse.json();
          if (statsResData.success) {
            setStats(statsResData.data);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="داشبورد مدیریت پارکینگ‌ها">
        <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => navigate('/admin/parking-lots/add')}>
          ثبت پارکینگ جدید
        </Button>
      </PageHeader>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <svg className="animate-spin h-8 w-8 text-parkyar-dark" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      ) : (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* Stats Grid */}
          {stats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 dir-rtl">
              {/* Stat card 1: total lots */}
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                <div className="space-y-1 text-right">
                  <span className="text-xs font-bold text-slate-400">تعداد پارکینگ‌ها</span>
                  <h3 className="text-2xl font-black text-slate-700 dark:text-slate-100">{stats.totalLots}</h3>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 p-3 rounded-xl border border-blue-100 dark:border-blue-800/50">
                  <Building2 className="h-6 w-6" />
                </div>
              </div>

              {/* Stat card 2: occupancy */}
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                <div className="space-y-1 text-right">
                  <span className="text-xs font-bold text-slate-400">درصد اشغال ظرفیت</span>
                  <h3 className="text-2xl font-black text-slate-700 dark:text-slate-100">{stats.occupancyRate}٪</h3>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 p-3 rounded-xl border border-orange-100 dark:border-orange-800/50">
                  <Percent className="h-6 w-6" />
                </div>
              </div>

              {/* Stat card 3: total operators */}
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                <div className="space-y-1 text-right">
                  <span className="text-xs font-bold text-slate-400">تعداد اپراتورها</span>
                  <h3 className="text-2xl font-black text-slate-700 dark:text-slate-100">{stats.totalOperators} نفر</h3>
                </div>
                <div className="bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 p-3 rounded-xl border border-purple-100 dark:border-purple-800/50">
                  <Users className="h-6 w-6" />
                </div>
              </div>

              {/* Stat card 4: total revenue */}
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                <div className="space-y-1 text-right">
                  <span className="text-xs font-bold text-slate-400">درآمد کل سامانه</span>
                  <h3 className="text-xl font-black text-emerald-600 dark:text-emerald-400">{stats.totalRevenue.toLocaleString('fa-IR')} <span className="text-xs font-bold">تومان</span></h3>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 p-3 rounded-xl border border-emerald-100 dark:border-emerald-800/50">
                  <Coins className="h-6 w-6" />
                </div>
              </div>
            </div>
          )}

          {/* Grid of owned Parking Lots */}
          <div className="space-y-4">
            <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 text-right dir-rtl">لیست پارکینگ‌های تحت نظارت</h3>
            
            {lots.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="هیچ پارکینگی ثبت نشده است"
                description="برای شروع فعالیت سامانه، باید حداقل یک پارکینگ ثبت کنید."
                action={
                  <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => navigate('/admin/parking-lots/add')}>
                    ثبت پارکینگ جدید
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {lots.map((lot) => {
                const occupancyPercent = lot.capacity > 0 ? Math.round((lot.occupied / lot.capacity) * 100) : 0;
                
                return (
                  <div
                    key={lot.id}
                    className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow text-right dir-rtl"
                  >
                    {/* Cover image */}
                    <div className="h-44 relative cursor-pointer" onClick={() => navigate(`/admin/parking-lots/${lot.id}`)}>
                      <img
                        src={lot.image}
                        alt={lot.name}
                        className="w-full h-full object-cover"
                      />
                      <span className={`absolute top-4 right-4 text-xs font-bold px-3 py-1 rounded-full shadow-sm ${
                        lot.status === 'active' ? 'bg-emerald-500 text-white' : 'bg-slate-500 text-white'
                      }`}>
                        {lot.status === 'active' ? 'فعال' : 'غیرفعال'}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                      <div className="space-y-1">
                        <h4 className="font-extrabold text-base text-slate-800 dark:text-slate-100">{lot.name}</h4>
                        <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-xs font-medium">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{lot.address}</span>
                        </div>
                      </div>

                      {/* Capacity Progress Bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs font-bold">
                          <span className="text-slate-400">{occupancyPercent}٪ اشغال</span>
                          <span className="text-slate-700 dark:text-slate-300">
                            {lot.occupied} / {lot.capacity} خودرو
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              occupancyPercent > 90
                                ? 'bg-red-500'
                                : occupancyPercent > 70
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${occupancyPercent}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Operator count */}
                      <div className="flex items-center justify-between text-xs border-t border-slate-100 dark:border-slate-700 pt-3 text-slate-500 dark:text-slate-400 font-medium">
                        <span>{lot.operators ? lot.operators.length : 0} اپراتور فعال</span>
                        <span className="font-bold text-slate-700 dark:text-slate-200">نرخ: {lot.pricing.toLocaleString('fa-IR')} ت/ساعت</span>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700 p-4 flex gap-3">
                      <Button
                        variant="primary"
                        className="flex-1"
                        onClick={() => navigate(`/admin/parking-lots/${lot.id}`)}
                        icon={<ArrowLeft className="h-4 w-4 shrink-0 rotate-180" />}
                      >
                        جزئیات
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => navigate(`/admin/parking-lots/edit/${lot.id}`)}
                      >
                        ویرایش
                      </Button>
                    </div>
                  </div>
                );
              })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminDashboard;
