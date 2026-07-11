import React, { useState, useEffect } from 'react';
import { vehiclesApi } from '../../api/vehicles';
import { Vehicle } from '../../types';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import InputField from '../../components/InputField';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import PlateScanner from '../../components/PlateScanner';
import { RecognizedPlate } from '../../api/aiServices';
import { Plus, Trash2, AlertCircle, Car } from 'lucide-react';

// License Plate UI Component for Persian plates
// Format input: "ایران ۶۸ - ۷۴۵ ب ۱۲"
export const LicensePlate: React.FC<{ plate: string }> = ({ plate }) => {
  // Simple parser for Persian plates
  // Standard format example: "ایران ۶۸ - ۷۴۵ ب ۱۲"
  // Parts: City Code: "۶۸", Three-digits: "۷۴۵", Letter: "ب", Two-digits: "۱۲"
  
  const parsePlate = (p: string) => {
    try {
      const cityMatch = p.match(/ایران\s*([0-9۰-۹]+)/);
      const city = cityMatch ? cityMatch[1] : '۱۱';
      
      const cleanPlate = p.replace(/ایران\s*[0-9۰-۹]+/, '').replace(/-/g, '').trim();
      const parts = cleanPlate.split(/\s+/); // splits by whitespace
      
      // Let's identify three digits, letter, two digits
      let threeDigits = '۱۲۳';
      let letter = 'الف';
      let twoDigits = '۴۵';
      
      if (parts.length >= 3) {
        // e.g. ["۷۴۵", "ب", "۱۲"]
        threeDigits = parts[0];
        letter = parts[1];
        twoDigits = parts[2];
      } else {
        // Fallback for custom formatted inputs
        const numMatch = cleanPlate.match(/([0-9۰-۹]+)\s*([آ-یa-zA-Z]+)\s*([0-9۰-۹]+)/);
        if (numMatch) {
          threeDigits = numMatch[1];
          letter = numMatch[2];
          twoDigits = numMatch[3];
        }
      }
      
      return { city, threeDigits, letter, twoDigits };
    } catch {
      return { city: '۱۱', threeDigits: '۱۲۳', letter: 'الف', twoDigits: '۴۵' };
    }
  };

  const { city, threeDigits, letter, twoDigits } = parsePlate(plate);

  return (
    <div className="w-56 h-12 bg-white border-2 border-slate-800 rounded-md flex items-center overflow-hidden font-bold select-none text-slate-800 shadow-sm">
      {/* Left blue strip */}
      <div className="w-6 bg-blue-800 h-full flex flex-col justify-between py-1 px-0.5 text-[6px] text-white text-center">
        <div className="flex flex-col items-center">
          <div className="w-2.5 h-1.5 bg-green-500 rounded-sm mb-0.5"></div>
          <div className="w-2.5 h-1.5 bg-white rounded-sm mb-0.5"></div>
          <div className="w-2.5 h-1.5 bg-red-500 rounded-sm"></div>
        </div>
        <div className="scale-75 origin-bottom">I.R.</div>
        <div className="scale-75 origin-bottom leading-none">IRAN</div>
      </div>

      {/* Main Plate Content */}
      <div className="flex-1 flex items-center justify-around text-base tracking-wide px-1">
        <span className="text-lg">{twoDigits}</span>
        <span className="text-base text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded-sm">{letter}</span>
        <span className="text-lg">{threeDigits}</span>
      </div>

      {/* Right City Code Box */}
      <div className="w-11 bg-white border-r-2 border-slate-800 h-full flex flex-col items-center justify-center text-[10px] leading-tight text-center">
        <span className="scale-75 font-normal text-slate-500">ایران</span>
        <span className="text-base font-extrabold">{city}</span>
      </div>
    </div>
  );
};

export const VehicleManagement: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<Vehicle | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [vehBrand, setVehBrand] = useState('');
  const [vehPlateCity, setVehPlateCity] = useState('ایران ۶۸');
  const [vehPlateThree, setVehPlateThree] = useState('');
  const [vehPlateLetter, setVehPlateLetter] = useState('ب');
  const [vehPlateTwo, setVehPlateTwo] = useState('');
  const [vehColor, setVehColor] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const fetchVehicles = async () => {
    setIsLoading(true);
    try {
      const data = await vehiclesApi.list();
      setVehicles(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handlePlateDetected = (plate: RecognizedPlate) => {
    if (!plate.is_valid || !plate.parts) {
      setFormError('متن پلاک خوانده شد، اما ساختار آن نیاز به بررسی دستی دارد.');
      return;
    }
    const toPersian = (value: string) => value.replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
    setVehPlateCity(`ایران ${toPersian(plate.parts.city_code)}`);
    setVehPlateThree(toPersian(plate.parts.three_digit));
    setVehPlateLetter(plate.parts.letter);
    setVehPlateTwo(toPersian(plate.parts.two_digit));
    setFormError(null);
  };

  const handlePlateScanReset = () => {
    setVehPlateCity('ایران ۶۸');
    setVehPlateThree('');
    setVehPlateLetter('ب');
    setVehPlateTwo('');
    setFormError(null);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validate inputs
    if (!vehBrand || !vehPlateThree || !vehPlateTwo || !vehColor) {
      setFormError('تمامی فیلدها الزامی هستند.');
      return;
    }

    if (!/^[\d۰-۹]{3}$/.test(vehPlateThree) || !/^[\d۰-۹]{2}$/.test(vehPlateTwo)) {
      setFormError('پلاک وارد شده معتبر نیست. (اعداد ۳ رقمی و ۲ رقمی را بررسی کنید)');
      return;
    }

    setIsSubmitting(true);
    
    // Construct plate: e.g. "ایران ۶۸ - ۷۴۵ ب ۱۲"
    const finalPlate = `${vehPlateCity} - ${vehPlateThree} ${vehPlateLetter} ${vehPlateTwo}`;

    try {
      await vehiclesApi.add(vehBrand, vehColor, finalPlate, 'CAR', false);
      // Reset form
      setVehBrand('');
      setVehPlateCity('ایران ۶۸');
      setVehPlateThree('');
      setVehPlateLetter('ب');
      setVehPlateTwo('');
      setVehColor('');
      setShowAddModal(false);
      // Reload
      await fetchVehicles();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'خطا در افزودن خودرو');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!showDeleteModal) return;
    setIsSubmitting(true);
    setDeleteError(null);
    try {
      await vehiclesApi.delete(showDeleteModal.vehicle_id);
      setShowDeleteModal(null);
      await fetchVehicles();
    } catch (e: unknown) {
      setDeleteError(e instanceof Error ? e.message : 'خطای سرور در حذف خودرو. لطفاً دوباره تلاش کنید.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="مدیریت خودروهای من">
        <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setShowAddModal(true)}>
          افزودن خودرو جدید
        </Button>
      </PageHeader>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-300">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 p-5 flex flex-col gap-4 animate-pulse h-[220px]"
            >
              {/* Header Skeleton */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-24 bg-slate-200 dark:bg-slate-700 rounded-md"></div>
                  <div className="h-5 w-16 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
                </div>
                <div className="h-8 w-8 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
              </div>
              {/* Plate Skeleton */}
              <div className="flex flex-col items-center justify-center py-2">
                <div className="w-56 h-12 bg-slate-200 dark:bg-slate-700 rounded-md"></div>
              </div>
              {/* Footer Skeleton */}
              <div className="flex items-center justify-between bg-slate-50/80 dark:bg-slate-800/80 rounded-xl p-3.5 mt-auto">
                <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded"></div>
                <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <EmptyState
          icon={Car}
          title="خودرویی ثبت نکرده‌اید"
          description="جهت رزرو جای پارک باید حداقل یک خودرو در سیستم ثبت کنید."
          action={
            <Button onClick={() => setShowAddModal(true)} icon={<Plus className="h-4 w-4" />}>
              همین حالا ثبت کنید
            </Button>
          }
        />

      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-300">
          {vehicles.map((v) => (
            <div
              key={v.vehicle_id}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-md p-5 flex flex-col gap-4 hover:shadow-lg transition-shadow relative dir-rtl"
            >
              {/* Header: Name, Status, Delete */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/50 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-extrabold text-lg text-slate-800 dark:text-slate-100">{v.brand} {v.color && `(${v.color})`}</h4>
                  {v.is_default && (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full border border-blue-100 dark:border-blue-800/50">
                      خودروی پیش‌فرض
                    </span>
                  )}
                  {/* Status omitted as it's not in backend */}
                </div>
                
                <button
                  onClick={() => setShowDeleteModal(v)}
                  className="rounded-full p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-300 transition-all shrink-0"
                  title="حذف خودرو"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>

              {/* Middle: License Plate visual */}
              <div className="flex flex-col items-center justify-center py-2">
                <LicensePlate plate={v.plate_number} />
                <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-2 font-medium bg-slate-50 dark:bg-slate-900/50 px-2 py-0.5 rounded-md border border-slate-100 dark:border-slate-700">{v.plate_number}</span>
              </div>

              {/* Footer: Owner and Debt */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm bg-slate-50/80 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 rounded-xl p-3.5">
                <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                  مالک: <span className="font-semibold text-slate-700 dark:text-slate-200">{v.customer_username}</span>
                </div>
                
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 dark:text-slate-400">بدهی:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">ندارد</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Vehicle Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="افزودن خودرو جدید">
        <form onSubmit={handleAddSubmit} className="space-y-4">
          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm text-right dir-rtl">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <PlateScanner onDetected={handlePlateDetected} onReset={handlePlateScanReset} />

          <InputField
            label="برند خودرو"
            placeholder="مثال: پژو ۲۰۶"
            value={vehBrand}
            onChange={(e) => setVehBrand(e.target.value)}
            required
          />

          <InputField
            label="رنگ خودرو"
            placeholder="مثال: سفید"
            value={vehColor}
            onChange={(e) => setVehColor(e.target.value)}
            required
          />

          {/* License Plate Inputs Layout */}
          <div>
            <label className="block text-sm font-medium text-parkyar-text dark:text-slate-300 mb-2 text-right">
              شماره پلاک خودرو
            </label>
            <div className="flex gap-2 items-center bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/50 justify-center flex-wrap">
              
              {/* City Code box */}
              <div className="w-20">
                <label className="block text-[10px] text-slate-500 dark:text-slate-400 text-center mb-1">کد شهر (ایران)</label>
                <select
                  value={vehPlateCity}
                  onChange={(e) => setVehPlateCity(e.target.value)}
                  className="w-full text-center rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 py-1.5 text-sm font-bold"
                >
                  {!['ایران ۱۱', 'ایران ۲۲', 'ایران ۳۳', 'ایران ۴۴', 'ایران ۶۸', 'ایران ۷۷', 'ایران ۸۸', 'ایران ۹۹'].includes(vehPlateCity) && (
                    <option value={vehPlateCity} className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">{vehPlateCity}</option>
                  )}
                  <option value="ایران ۱۱" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ایران ۱۱</option>
                  <option value="ایران ۲۲" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ایران ۲۲</option>
                  <option value="ایران ۳۳" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ایران ۳۳</option>
                  <option value="ایران ۴۴" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ایران ۴۴</option>
                  <option value="ایران ۶۸" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ایران ۶۸</option>
                  <option value="ایران ۷۷" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ایران ۷۷</option>
                  <option value="ایران ۸۸" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ایران ۸۸</option>
                  <option value="ایران ۹۹" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ایران ۹۹</option>
                </select>
              </div>

              <span className="text-slate-400 font-bold self-end pb-2">-</span>

              {/* Two digits */}
              <div className="w-16">
                <label className="block text-[10px] text-slate-500 dark:text-slate-400 text-center mb-1">۲ رقم</label>
                <input
                  type="text"
                  maxLength={2}
                  placeholder="۱۲"
                  value={vehPlateTwo}
                  onChange={(e) => setVehPlateTwo(e.target.value.replace(/[^\d۰-۹]/g, ''))}
                  className="w-full text-center rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 py-1.5 text-sm font-bold focus:ring-2 focus:ring-parkyar-accent"
                  required
                />
              </div>

              {/* Persian Character letter */}
              <div className="w-16">
                <label className="block text-[10px] text-slate-500 dark:text-slate-400 text-center mb-1">حرف</label>
                <select
                  value={vehPlateLetter}
                  onChange={(e) => setVehPlateLetter(e.target.value)}
                  className="w-full text-center rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 py-1.5 text-sm font-bold"
                >
                  <option value="الف" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">الف</option>
                  <option value="ب" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ب</option>
                  <option value="پ" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">پ</option>
                  <option value="ت" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ت</option>
                  <option value="ث" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ث</option>
                  <option value="ج" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ج</option>
                  <option value="چ" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">چ</option>
                  <option value="ح" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ح</option>
                  <option value="خ" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">خ</option>
                  <option value="د" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">د</option>
                  <option value="ذ" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ذ</option>
                  <option value="ر" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ر</option>
                  <option value="ز" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ز</option>
                  <option value="ژ" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ژ</option>
                  <option value="س" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">س</option>
                  <option value="ش" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ش</option>
                  <option value="ص" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ص</option>
                  <option value="ض" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ض</option>
                  <option value="ط" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ط</option>
                  <option value="ظ" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ظ</option>
                  <option value="ع" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ع</option>
                  <option value="غ" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">غ</option>
                  <option value="ف" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ف</option>
                  <option value="ق" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ق</option>
                  <option value="ک" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ک</option>
                  <option value="گ" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">گ</option>
                  <option value="ل" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ل</option>
                  <option value="م" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">م</option>
                  <option value="ن" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ن</option>
                  <option value="و" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">و</option>
                  <option value="ه" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ه</option>
                  <option value="ی" className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">ی</option>
                </select>
              </div>

              {/* Three digits */}
              <div className="w-20">
                <label className="block text-[10px] text-slate-500 dark:text-slate-400 text-center mb-1">۳ رقم</label>
                <input
                  type="text"
                  maxLength={3}
                  placeholder="۳۴۵"
                  value={vehPlateThree}
                  onChange={(e) => setVehPlateThree(e.target.value.replace(/[^\d۰-۹]/g, ''))}
                  className="w-full text-center rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 py-1.5 text-sm font-bold focus:ring-2 focus:ring-parkyar-accent"
                  required
                />
              </div>

            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setShowAddModal(false)}>
              انصراف
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              ثبت خودرو
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!showDeleteModal} onClose={() => setShowDeleteModal(null)} title="حذف خودرو">
        <div className="space-y-4 py-2 text-right dir-rtl">
          {deleteError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{deleteError}</span>
            </div>
          )}
          <p className="text-slate-600 text-sm leading-relaxed">
            آیا از حذف خودروی <strong>{showDeleteModal?.brand}</strong> با پلاک <strong>{showDeleteModal?.plate_number}</strong> اطمینان دارید؟ با حذف این خودرو، تاریخچه‌های متصل به آن حذف نخواهند شد ولی امکان رزرو جدید برای آن وجود نخواهد داشت.
          </p>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setShowDeleteModal(null)}>
              انصراف
            </Button>
            <Button variant="danger" onClick={handleDeleteConfirm} isLoading={isSubmitting}>
              حذف خودرو
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
export default VehicleManagement;
