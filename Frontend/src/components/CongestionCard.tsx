import React from 'react';
import { Activity, AlertCircle, Loader2 } from 'lucide-react';
import { CongestionLevel, CongestionResponse } from '../api/aiServices';

interface CongestionCardProps {
  data: CongestionResponse | null;
  loading?: boolean;
  error?: string | null;
  title?: string;
}

const levelMeta: Record<CongestionLevel, { label: string; color: string; bar: string }> = {
  low: { label: 'خلوت', color: 'text-emerald-700 dark:text-emerald-300', bar: 'bg-emerald-500' },
  medium: { label: 'متوسط', color: 'text-amber-700 dark:text-amber-300', bar: 'bg-amber-500' },
  high: { label: 'شلوغ', color: 'text-orange-700 dark:text-orange-300', bar: 'bg-orange-500' },
  very_high: { label: 'بسیار شلوغ', color: 'text-red-700 dark:text-red-300', bar: 'bg-red-500' },
};

const CongestionCard: React.FC<CongestionCardProps> = ({
  data,
  loading = false,
  error = null,
  title = 'تخمین هوشمند شلوغی',
}) => {
  const prediction = data?.predictions?.[0];
  const meta = prediction ? levelMeta[prediction.level] : null;

  return (
    <div className="rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/20 p-4 text-right dir-rtl">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <h4 className="font-extrabold text-sm text-sky-900 dark:text-sky-200">{title}</h4>
          {data && (
            <span className="text-[10px] text-sky-600 dark:text-sky-400">
              {data.source === 'model' ? 'پیش‌بینی مدل یادگیری ماشین' : 'برآورد زنده تا آماده‌شدن مدل'}
            </span>
          )}
        </div>
        <Activity className="h-6 w-6 text-sky-600 dark:text-sky-400" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-5 text-sm text-sky-700 dark:text-sky-300">
          <Loader2 className="h-5 w-5 animate-spin" />
          در حال محاسبه شلوغی...
        </div>
      ) : error ? (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 p-2.5 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : prediction && meta ? (
        <>
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className={`font-black text-lg ${meta.color}`}>{meta.label}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                حدود {prediction.estimated_free_spaces.toLocaleString('fa-IR')} جای خالی از {prediction.capacity.toLocaleString('fa-IR')}
              </div>
            </div>
            <div className="text-left">
              <span className="font-black text-2xl text-slate-800 dark:text-slate-100">{Math.round(prediction.congestion_percent).toLocaleString('fa-IR')}</span>
              <span className="text-xs font-bold text-slate-500 mr-1">٪ اشغال</span>
            </div>
          </div>
          <div className="h-2 mt-3 rounded-full bg-white dark:bg-slate-800 overflow-hidden border border-sky-100 dark:border-sky-900">
            <div className={`h-full ${meta.bar} transition-all`} style={{ width: `${Math.min(Math.max(prediction.congestion_percent, 0), 100)}%` }} />
          </div>
          {data.predictions.length > 1 && (
            <div className="grid grid-cols-3 gap-2 mt-3">
              {data.predictions.slice(1, 4).map((item) => (
                <div key={item.datetime} className="rounded-lg bg-white/80 dark:bg-slate-800/80 border border-sky-100 dark:border-sky-900 p-2 text-center">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{new Date(item.datetime).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</div>
                  <div className="text-xs font-black text-slate-700 dark:text-slate-200 mt-1">{Math.round(item.congestion_percent).toLocaleString('fa-IR')}٪</div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">برای مشاهده تخمین، یک پارکینگ انتخاب کنید.</p>
      )}
    </div>
  );
};

export default CongestionCard;
