import React, { useState, useEffect } from 'react';
import { operatorsApi } from '../../api/operators';
import { parkingLotsApi } from '../../api/parkingLots';
import { Operator, ParkingLot } from '../../types';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import InputField from '../../components/InputField';
import SelectField from '../../components/SelectField';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { Plus, Trash2, Calendar, Star, ShieldCheck, Mail, Phone, AlertCircle, Users } from 'lucide-react';

export const ManageOperators: React.FC = () => {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [parkingLots, setParkingLots] = useState<ParkingLot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<Operator | null>(null);
  
  // Add Form State
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [parkingLotId, setParkingLotId] = useState('');
  const [shift, setShift] = useState<'morning' | 'evening' | 'night'>('morning');
  
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchOperatorsAndLots = async () => {
    setIsLoading(true);
    try {
      const ops = await operatorsApi.list();
      setOperators(ops);
      
      const lots = await parkingLotsApi.list();
      setParkingLots(lots);
      if (lots.length > 0) {
        setParkingLotId(lots[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOperatorsAndLots();
  }, []);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name || !username || !password || !phone) {
      setFormError('لطفاً فیلدهای الزامی را پر کنید.');
      return;
    }

    setIsSubmitting(true);
    try {
      await operatorsApi.add({
        name,
        username,
        password,
        phone,
        email,
        parkingLotId,
        shift
      });

      // Reset
      setName('');
      setUsername('');
      setPassword('');
      setPhone('');
      setEmail('');
      setShowAddModal(false);
      await fetchOperatorsAndLots();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت اپراتور');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!showDeleteModal) return;
    setIsSubmitting(true);
    try {
      await operatorsApi.delete(showDeleteModal.id);
      setShowDeleteModal(null);
      await fetchOperatorsAndLots();
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getShiftLabel = (s: Operator['shift']) => {
    const labels = {
      morning: 'شیفت صبح (۰۸:۰۰ - ۱۶:۰۰)',
      evening: 'شیفت عصر (۱۶:۰۰ - ۲۴:۰۰)',
      night: 'شیفت شب (۲۴:۰۰ - ۰۸:۰۰)'
    };
    return labels[s];
  };

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="مدیریت اپراتورهای پارکینگ">
        <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setShowAddModal(true)}>
          ثبت اپراتور جدید
        </Button>
      </PageHeader>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <svg className="animate-spin h-8 w-8 text-parkyar-dark" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      ) : operators.length === 0 ? (
        <EmptyState
          icon={Users}
          title="اپراتوری ثبت نشده است"
          description="شما هیچ اپراتوری برای متصدیان پارکینگ ثبت نکرده‌اید. برای ثبت ورود و خروج خودرو، ثبت حداقل یک اپراتور الزامی است."
          action={
            <Button onClick={() => setShowAddModal(true)} icon={<Plus className="h-4 w-4" />}>
              ثبت اولین اپراتور
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-300">
          {operators.map((op) => (
            <div
              key={op.id}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 flex flex-col justify-between hover:shadow-md transition-shadow text-right dir-rtl"
            >
              {/* Header Info */}
              <div className="flex justify-between items-start pb-4 border-b border-slate-100 dark:border-slate-700/50">
                <button
                  onClick={() => setShowDeleteModal(op)}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 transition-all shrink-0"
                  title="حذف اپراتور"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
                <div className="flex gap-3">
                  <div>
                    <h3 className="font-extrabold text-lg text-slate-800 dark:text-slate-100">{op.name}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 font-medium text-left" dir="ltr">@{op.username}</p>
                  </div>
                  <div className="w-12 h-12 bg-parkyar-sidebar/60 dark:bg-slate-700 rounded-xl flex items-center justify-center text-2xl shadow-inner overflow-hidden shrink-0 border border-slate-200 dark:border-slate-600">
                    {op.avatar ? (
                      <img src={op.avatar} alt={op.name} className="w-full h-full object-cover" />
                    ) : (
                      "👮"
                    )}
                  </div>
                </div>
              </div>

              {/* Contact and Assignment details */}
              <div className="py-4 space-y-2.5 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 text-xs shrink-0">پارکینگ:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300 truncate">{op.parkingLotName || 'عدم تخصیص'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 text-xs shrink-0">شیفت کاری:</span>
                  <span className="text-slate-700 dark:text-slate-300 font-medium truncate">{getShiftLabel(op.shift)}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/50">
                  <div className="flex items-center gap-1.5 text-xs text-left justify-end">
                    <span className="dark:text-slate-400" dir="ltr">{op.phone}</span>
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  </div>
                  <div className="flex items-center gap-1.5 justify-end text-xs">
                    <span className="truncate max-w-[150px] dark:text-slate-400">{op.email || 'ثبت نشده'}</span>
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Footer Shift & Rating */}
              <div className="bg-slate-50 dark:bg-slate-900 rounded-xl px-4 py-3 flex items-center justify-between mt-auto">
                <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>آغاز فعالیت: {op.startDate}</span>
                </div>
                <div className="flex items-center gap-1 text-amber-500 font-extrabold text-xs">
                  <Star className="h-4 w-4 fill-current" />
                  <span>{op.rating.toFixed(1)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Operator Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="ثبت اپراتور جدید">
        <form onSubmit={handleAddSubmit} className="space-y-4">
          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm text-right dir-rtl">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <InputField
            label="نام و نام خانوادگی اپراتور (الزامی)"
            placeholder="مثال: محمد کریمی"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="نام کاربری اپراتور (الزامی)"
              placeholder="مثال: karimi_op"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <InputField
              label="کلمه عبور پیش‌فرض (الزامی)"
              type="password"
              placeholder="مثال: 123456"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="تلفن همراه اپراتور (الزامی)"
              placeholder="مثال: 09121112233"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            <InputField
              label="آدرس ایمیل (اختیاری)"
              type="email"
              placeholder="مثال: karimi@parkyar.ir"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <SelectField
            label="انتخاب پارکینگ اختصاص یافته"
            value={parkingLotId}
            onChange={(e) => setParkingLotId(e.target.value)}
            options={parkingLots.map(lot => ({ value: lot.id, label: lot.name }))}
          />

          <SelectField
            label="شیفت کاری اپراتور"
            value={shift}
            onChange={(e: any) => setShift(e.target.value)}
            options={[
              { value: 'morning', label: 'شیفت صبح (۰۸:۰۰ - ۱۶:۰۰)' },
              { value: 'evening', label: 'شیفت عصر (۱۶:۰۰ - ۲۴:۰۰)' },
              { value: 'night', label: 'شیفت شب (۲۴:۰۰ - ۰۸:۰۰)' }
            ]}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setShowAddModal(false)}>
              انصراف
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              ثبت اپراتور
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!showDeleteModal} onClose={() => setShowDeleteModal(null)} title="حذف اپراتور">
        <div className="space-y-4 py-2 text-right dir-rtl">
          <p className="text-slate-600 text-sm leading-relaxed">
            آیا از حذف اپراتور <strong>{showDeleteModal?.name}</strong> اطمینان دارید؟ دسترسی وی به پنل اپراتوری غیرفعال خواهد شد و از پارکینگ تخصیص یافته خارج می‌شود.
          </p>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setShowDeleteModal(null)}>
              انصراف
            </Button>
            <Button variant="danger" onClick={handleDeleteConfirm} isLoading={isSubmitting}>
              حذف دائمی اپراتور
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
export default ManageOperators;
