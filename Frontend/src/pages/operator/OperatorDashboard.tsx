import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { vehicleRegistryApi } from '../../api/vehicleRegistry';
import { LogRecord } from '../../types';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import LicensePlateInput from '../../components/LicensePlateInput';
import EmptyState from '../../components/EmptyState';
import PlateScanner from '../../components/PlateScanner';
import CongestionCard from '../../components/CongestionCard';
import { aiServicesApi, CongestionResponse, RecognizedPlate } from '../../api/aiServices';
import { LicensePlate } from '../user/VehicleManagement';
import { useNotification } from '../../context/NotificationContext';
import { LogIn, LogOut, Car, Clock, AlertCircle, Ticket } from 'lucide-react';

export const OperatorDashboard: React.FC = () => {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [logs, setLogs] = useState<LogRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Entry modal
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [entryPlate, setEntryPlate] = useState('');
  const [entryPlateSeed, setEntryPlateSeed] = useState('');
  const [entryPlateRevision, setEntryPlateRevision] = useState(0);
  const [entrySubmitting, setEntrySubmitting] = useState(false);

  // Exit modal
  const [showExitModal, setShowExitModal] = useState(false);
  const [exitPlate, setExitPlate] = useState('');
  const [exitPlateSeed, setExitPlateSeed] = useState('');
  const [exitPlateRevision, setExitPlateRevision] = useState(0);
  const [exitSubmitting, setExitSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [congestion, setCongestion] = useState<CongestionResponse | null>(null);
  const [congestionLoading, setCongestionLoading] = useState(true);
  const [congestionError, setCongestionError] = useState<string | null>(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const data = await vehicleRegistryApi.listLogs();
      setLogs(data);
    } catch (e) { console.error(e); }
    finally { setIsLoading(false); }
  };

  const fetchCongestion = async () => {
    setCongestionLoading(true);
    setCongestionError(null);
    try {
      setCongestion(await aiServicesApi.getCongestion(undefined, new Date().toISOString(), 4));
    } catch (err: unknown) {
      setCongestionError(err instanceof Error ? err.message : 'دریافت تخمین شلوغی ممکن نشد.');
    } finally {
      setCongestionLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    fetchCongestion();
  }, []);

  const recognizedText = (plate: RecognizedPlate) => (
    plate.is_valid ? plate.parts?.formatted_text || plate.formatted_text || '' : ''
  );

  const handleEntryPlateDetected = (plate: RecognizedPlate) => {
    const value = recognizedText(plate);
    if (!value) {
      setError('پلاک تشخیص داده شد، اما ساختار آن نیاز به بررسی دستی دارد.');
      return;
    }
    setEntryPlate(value);
    setEntryPlateSeed(value);
    setError(null);
  };

  const handleExitPlateDetected = (plate: RecognizedPlate) => {
    const value = recognizedText(plate);
    if (!value) {
      setError('پلاک تشخیص داده شد، اما ساختار آن نیاز به بررسی دستی دارد.');
      return;
    }
    setExitPlate(value);
    setExitPlateSeed(value);
    setError(null);
  };

  const resetEntryPlateScan = () => {
    setEntryPlate('');
    setEntryPlateSeed('');
    setEntryPlateRevision((revision) => revision + 1);
    setError(null);
  };

  const resetExitPlateScan = () => {
    setExitPlate('');
    setExitPlateSeed('');
    setExitPlateRevision((revision) => revision + 1);
    setError(null);
  };

  const handleEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryPlate.trim()) { setError('شماره پلاک الزامی است.'); return; }
    setEntrySubmitting(true); setError(null);
    try {
      await vehicleRegistryApi.registerEntry(entryPlate, user?.name || 'اپراتور');
      showNotification('ورود خودرو با موفقیت ثبت شد', 'success');
      setEntryPlate('');
      setEntryPlateSeed('');
      await fetchLogs();
      setShowEntryModal(false);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'خطا'); }
    finally { setEntrySubmitting(false); }
  };

  const handleExit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exitPlate.trim()) { setError('شماره پلاک الزامی است.'); return; }
    setExitSubmitting(true); setError(null);
    try {
      await vehicleRegistryApi.registerExit(exitPlate, user?.name || 'اپراتور');
      showNotification('خروج خودرو با موفقیت ثبت شد', 'success');
      setExitPlate('');
      setExitPlateSeed('');
      await fetchLogs();
      setShowExitModal(false);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'خطا'); }
    finally { setExitSubmitting(false); }
  };

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="پنل اپراتور - ثبت ورود و خروج خودرو" />

      <div className="mb-6">
        <CongestionCard
          data={congestion}
          loading={congestionLoading}
          error={congestionError}
          title="وضعیت هوشمند شلوغی پارکینگ محل خدمت"
        />
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8 dir-rtl">
        <button onClick={() => { setShowEntryModal(true); setError(null); }} className="bg-emerald-500 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white rounded-2xl p-8 flex flex-col items-center gap-3 shadow-lg hover:shadow-xl transition-all active:scale-[0.98]">
          <LogIn className="h-12 w-12" />
          <span className="text-xl font-extrabold">ثبت ورود خودرو</span>
          <span className="text-emerald-100 text-sm">ثبت پلاک ورودی خودرو به پارکینگ</span>
        </button>
        <button onClick={() => { setShowExitModal(true); setError(null); }} className="bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700 text-white rounded-2xl p-8 flex flex-col items-center gap-3 shadow-lg hover:shadow-xl transition-all active:scale-[0.98]">
          <LogOut className="h-12 w-12" />
          <span className="text-xl font-extrabold">ثبت خروج خودرو</span>
          <span className="text-red-100 text-sm">ثبت پلاک خروجی خودرو از پارکینگ</span>
        </button>
      </div>

      {/* Recent Logs */}
      <div className="flex-1">
        <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 mb-4 text-right dir-rtl">گزارش آخرین تردد خودروها</h3>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <svg className="animate-spin h-8 w-8 text-parkyar-dark dark:text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="گزارشی ثبت نشده است"
            description="هنوز هیچ ورود و خروجی ثبت نشده است."
          />
        ) : (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden overflow-x-auto">
            <table className="w-full text-sm text-right dir-rtl min-w-[600px]">
              <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 text-xs text-center">نوع</th>
                  <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 text-xs text-center">پلاک خودرو</th>
                  <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 text-xs text-center">زمان ثبت</th>
                  <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 text-xs text-center">اپراتور ثبت‌کننده</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center justify-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full ${log.type === 'entry' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400' : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400'}`}>
                        {log.type === 'entry' ? <LogIn className="h-3 w-3" /> : <LogOut className="h-3 w-3" />}
                        {log.type === 'entry' ? 'ورود' : 'خروج'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                        <span dir="ltr">{log.plate}</span>
                        <Car className="h-4 w-4 text-slate-400" />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <span dir="ltr">{log.timestamp}</span>
                        <Clock className="h-3.5 w-3.5" />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400 font-medium text-center">{log.operatorName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Entry Modal */}
      <Modal isOpen={showEntryModal} onClose={() => setShowEntryModal(false)} title="ثبت ورود خودرو">
        <form onSubmit={handleEntry} className="space-y-4">
          {error && <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm"><AlertCircle className="h-5 w-5 shrink-0" /><span>{error}</span></div>}
          
          <PlateScanner onDetected={handleEntryPlateDetected} onReset={resetEntryPlateScan} title="خواندن پلاک ورودی از دوربین یا تصویر" />
          <LicensePlateInput key={`entry-${entryPlateRevision}-${entryPlateSeed || 'manual'}`} initialPlate={entryPlateSeed || undefined} onChange={(plate) => setEntryPlate(plate)} />
          {entryPlate && <div className="flex justify-center mt-3"><LicensePlate plate={entryPlate} /></div>}
          
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
            <Button variant="outline" type="button" onClick={() => setShowEntryModal(false)}>انصراف</Button>
            <Button variant="success" type="submit" isLoading={entrySubmitting}>ثبت ورود</Button>
          </div>
        </form>
      </Modal>

      {/* Exit Modal */}
      <Modal isOpen={showExitModal} onClose={() => setShowExitModal(false)} title="ثبت خروج خودرو">
        <form onSubmit={handleExit} className="space-y-4">
          {error && <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm"><AlertCircle className="h-5 w-5 shrink-0" /><span>{error}</span></div>}
          
          <PlateScanner onDetected={handleExitPlateDetected} onReset={resetExitPlateScan} title="خواندن پلاک خروجی از دوربین یا تصویر" />
          <LicensePlateInput key={`exit-${exitPlateRevision}-${exitPlateSeed || 'manual'}`} initialPlate={exitPlateSeed || undefined} onChange={(plate) => setExitPlate(plate)} />
          {exitPlate && <div className="flex justify-center mt-3"><LicensePlate plate={exitPlate} /></div>}

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
            <Button variant="outline" type="button" onClick={() => setShowExitModal(false)}>انصراف</Button>
            <Button variant="danger" type="submit" isLoading={exitSubmitting}>ثبت خروج</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
export default OperatorDashboard;
