import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { parkingLotsApi } from '../../api/parkingLots';
import { operatorsApi } from '../../api/operators';
import { Operator } from '../../types';
import PageHeader from '../../components/PageHeader';
import InputField from '../../components/InputField';
import SelectField from '../../components/SelectField';
import Button from '../../components/Button';
import { Building2, Save, ArrowRight, AlertCircle, FileImage, MapPin } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Fix Leaflet marker icon asset issue in bundler
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});
L.Marker.prototype.options.icon = DefaultIcon;

const LocationPicker: React.FC<{ onLocationSelect: (lat: number, lng: number) => void }> = ({ onLocationSelect }) => {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

export const EditParkingLot: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  // States
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('200');
  const [pricing, setPricing] = useState('7000');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [lat, setLat] = useState('35.7725');
  const [lng, setLng] = useState('51.4116');
  const [imageFile, setImageFile] = useState<File | string | null>(null);
  
  const [operators, setOperators] = useState<Operator[]>([]);
  const [selectedOperators, setSelectedOperators] = useState<string[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // Load available operators
    operatorsApi.list().then(setOperators).catch(console.error);
    
    // Load existing parking lot data
    if (id) {
      parkingLotsApi.get(id).then(lot => {
        setName(lot.name);
        setCapacity(lot.capacity.toString());
        setPricing(lot.pricing.toString());
        setAddress(lot.address);
        setPhone(lot.phone || '');
        setLat(lot.coords[0].toString());
        setLng(lot.coords[1].toString());
        if (lot.image) {
          setImageFile(lot.image);
        }
        if (lot.operators) {
          setSelectedOperators(lot.operators);
        }
      }).catch(err => {
        setErrorMsg('پارکینگ یافت نشد.');
      }).finally(() => {
        setIsFetching(false);
      });
    }
  }, [id]);

  const handleOperatorToggle = (opName: string) => {
    if (selectedOperators.includes(opName)) {
      setSelectedOperators(selectedOperators.filter(o => o !== opName));
    } else {
      setSelectedOperators([...selectedOperators, opName]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name || !capacity || !pricing || !address || !phone) {
      setErrorMsg('لطفاً تمامی فیلدهای الزامی را پر کنید.');
      return;
    }

    setIsLoading(true);

    try {
      await parkingLotsApi.update(id!, {
        name,
        capacity: parseInt(capacity, 10),
        pricing: parseInt(pricing, 10),
        address,
        phone,
        coords: [parseFloat(lat), parseFloat(lng)],
        operators: selectedOperators,
        ...(imageFile !== null ? { image: imageFile as any } : {})
      });

      navigate('/admin/home');
    } catch (err: any) {
      setErrorMsg(err.message || 'خطا در ویرایش پارکینگ');
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <span className="text-slate-500">در حال دریافت اطلاعات...</span>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="ویرایش پارکینگ">
        <Button variant="outline" icon={<ArrowRight className="h-4 w-4" />} onClick={() => navigate('/admin/home')}>
          بازگشت به داشبورد
        </Button>
      </PageHeader>

      <div className="max-w-4xl w-full mx-auto bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 md:p-8 animate-in fade-in duration-300">
        <form onSubmit={handleSubmit} className="space-y-6 text-right dir-rtl">
          
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-sm font-bold">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <InputField
              label="نام پارکینگ (الزامی)"
              placeholder="مثال: پارکینگ طبقاتی یاس"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <InputField
              label="تلفن تماس پارکینگ (الزامی)"
              placeholder="مثال: ۰۲۱-۲۲۳۳۴۴۵۵"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />

            <InputField
              label="ظرفیت کل خودروها (الزامی)"
              type="number"
              placeholder="مثال: ۱۵۰"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              required
            />



            <InputField
              label="نرخ ورودی و توقف هر ساعت (تومان)"
              type="number"
              placeholder="مثال: ۶۰۰۰"
              value={pricing}
              onChange={(e) => setPricing(e.target.value)}
              required
            />

            <div className="space-y-1">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">تصویر پارکینگ (تغییر عکس)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setImageFile(e.target.files[0]);
                  }
                }}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
              {typeof imageFile === 'string' && imageFile && (
                <p className="text-xs text-slate-500 mt-1">عکس فعلی: {imageFile}</p>
              )}
            </div>
          </div>

          {/* Map Location Picker */}
          <div className="space-y-3">
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              انتخاب موقعیت روی نقشه (الزامی)
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              برای تعیین موقعیت پارکینگ، روی نقطه‌ی مورد نظر در نقشه کلیک کنید.
            </p>
            <div className="h-[300px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm relative z-0">
              <MapContainer 
                center={[parseFloat(lat) || 35.7725, parseFloat(lng) || 51.4116]} 
                zoom={12} 
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <LocationPicker 
                  onLocationSelect={(l, ln) => { 
                    setLat(l.toString()); 
                    setLng(ln.toString()); 
                  }} 
                />
                <Marker position={[parseFloat(lat) || 35.7725, parseFloat(lng) || 51.4116]} />
              </MapContainer>
            </div>
            <div className="flex gap-4 text-xs font-medium text-slate-500 dark:text-slate-400 justify-end bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-lg border border-slate-100 dark:border-slate-700/50">
              <span className="dir-ltr">{parseFloat(lng || '0').toFixed(6)}</span>
              <span>:طول جغرافیایی</span>
              <span className="text-slate-300 dark:text-slate-600">|</span>
              <span className="dir-ltr">{parseFloat(lat || '0').toFixed(6)}</span>
              <span>:عرض جغرافیایی</span>
            </div>
          </div>

          <InputField
            label="آدرس پستی دقیق پارکینگ (الزامی)"
            placeholder="تهران، خیابان..."
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />

          {/* Operator Assignments */}
          <div className="space-y-3">
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">انتخاب اپراتورهای پارکینگ</label>
            {operators.length === 0 ? (
              <p className="text-xs text-slate-400">اپراتوری در سیستم ثبت نشده است.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200/60 dark:border-slate-700/50 max-h-40 overflow-y-auto">
                {operators.map(op => (
                  <label
                    key={op.id}
                    className={`flex items-center gap-2 p-2.5 rounded-lg border-2 cursor-pointer font-bold text-xs transition-all ${
                      selectedOperators.includes(op.name)
                        ? 'border-parkyar-dark dark:border-sky-500 bg-white dark:bg-slate-700 text-parkyar-dark dark:text-sky-400 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-500 dark:text-slate-400 bg-white/50 dark:bg-slate-800/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedOperators.includes(op.name)}
                      onChange={() => handleOperatorToggle(op.name)}
                      className="rounded text-parkyar-dark focus:ring-parkyar-dark h-3.5 w-3.5"
                    />
                    <span>{op.name} ({op.shift === 'morning' ? 'صبح' : op.shift === 'evening' ? 'عصر' : 'شب'})</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-8">
            <Button variant="outline" type="button" onClick={() => navigate('/admin/home')}>
              انصراف
            </Button>
            <Button type="submit" isLoading={isLoading} icon={<Save className="h-4 w-4" />}>
              ذخیره تغییرات
            </Button>
          </div>

        </form>
      </div>
    </div>
  );
};
export default EditParkingLot;
