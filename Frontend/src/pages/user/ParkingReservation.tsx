import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { parkingLotsApi } from '../../api/parkingLots';
import { vehiclesApi } from '../../api/vehicles';
import { reservationsApi } from '../../api/reservations';
import { ParkingLot, Vehicle } from '../../types';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import InputField from '../../components/InputField';
import SelectField from '../../components/SelectField';
import Modal from '../../components/Modal';
import DatePicker from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import { MapPin, Info, DollarSign, Calendar, Clock, CheckCircle2, Navigation, AlertCircle } from 'lucide-react';

// Fix Leaflet marker icon asset issue in bundler
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Helper to center map dynamically on selection
const ChangeMapCenter: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 14);
  }, [center, map]);
  return null;
};

export const ParkingReservation: React.FC = () => {
  const navigate = useNavigate();
  const [parkingLots, setParkingLots] = useState<ParkingLot[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedLot, setSelectedLot] = useState<ParkingLot | null>(null);
  
  // Modals state
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  // Booking Form State
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingDuration, setBookingDuration] = useState('2'); // default 2 hours
  const [bookingTime, setBookingTime] = useState('12:00');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Map settings
  const [mapCenter, setMapCenter] = useState<[number, number]>([35.7725, 51.4116]); // Tehran Milad Parking
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Load parking lots and user vehicles
    parkingLotsApi.getNearby().then(setParkingLots).catch(console.error);
    vehiclesApi.list().then(data => {
      const approved = data.filter(v => v.status === 'approved');
      setVehicles(approved);
      if (approved.length > 0) {
        setSelectedVehicleId(approved[0].id);
      }
    }).catch(console.error);

    // DatePicker will handle initial value natively, no need to set Miladi string
    setBookingDate('');
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery) return;

    // Simple search match
    const match = parkingLots.find(p => p.name.includes(searchQuery) || p.address.includes(searchQuery));
    if (match) {
      setMapCenter(match.coords);
      setSelectedLot(match);
    }
  };

  const handleLotSelect = (lot: ParkingLot) => {
    setSelectedLot(lot);
    setMapCenter(lot.coords);
  };

  const handleBookClick = () => {
    if (vehicles.length === 0) {
      setErrorMsg('برای رزرو ابتدا باید یک خودروی تایید شده ثبت کنید.');
      return;
    }
    setErrorMsg(null);
    setShowBookingModal(true);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLot || !selectedVehicleId) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    const vehicle = vehicles.find(v => v.id === selectedVehicleId);
    if (!vehicle) return;

    const hours = parseInt(bookingDuration, 10);
    const totalCost = selectedLot.pricing * hours;

    // Date is already in Persian format YYYY/MM/DD from DatePicker
    const persianDate = bookingDate;

    // Create timeRange: e.g. "12:00 - 14:00"
    const startHour = parseInt(bookingTime.split(':')[0], 10);
    const startMin = bookingTime.split(':')[1];
    const endHour = (startHour + hours) % 24;
    const timeRange = `${bookingTime} - ${String(endHour).padStart(2, '0')}:${startMin}`;

    try {
      await reservationsApi.add({
        parkingLotId: selectedLot.id,
        parkingLotName: selectedLot.name,
        vehicleId: vehicle.id,
        vehiclePlate: vehicle.plate,
        date: persianDate,
        timeRange,
        cost: totalCost
      });

      setShowBookingModal(false);
      setShowSuccessModal(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'خطا در ثبت رزرو');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Pricing calculation
  const totalCost = selectedLot ? selectedLot.pricing * parseInt(bookingDuration, 10) : 0;

  return (
    <div className="flex-1 flex flex-col relative">
      <PageHeader title="رزرو جای پارک جدید">
        {/* Search bar */}
        <form onSubmit={handleSearch} className="flex gap-2 dir-rtl">
          <input
            type="text"
            placeholder="جستجوی پارکینگ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-parkyar-accent"
          />
          <Button type="submit" variant="outline">
            جستجو
          </Button>
        </form>
      </PageHeader>

      {/* Main Split Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[500px]">
        {/* Map panel (Left 2 cols) */}
        <div className="lg:col-span-2 rounded-2xl overflow-hidden border border-slate-200/80 shadow-inner h-[500px] lg:h-full relative">
          <MapContainer center={mapCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {parkingLots.map((lot) => (
              <Marker
                key={lot.id}
                position={lot.coords}
                eventHandlers={{
                  click: () => handleLotSelect(lot)
                }}
              >
                <Popup>
                  <div className="text-right dir-rtl font-sans p-1">
                    <h5 className="font-extrabold text-sm text-slate-800">{lot.name}</h5>
                    <p className="text-xs text-slate-500 mt-1">{lot.address}</p>
                    <div className="flex items-center justify-between mt-2.5 text-xs border-t border-slate-100 pt-2 font-bold text-slate-700">
                      <span>ظرفیت: {lot.capacity - lot.occupied} خالی</span>
                      <span className="text-parkyar-accent">{lot.pricing.toLocaleString('fa-IR')} ت/ساعت</span>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
            <ChangeMapCenter center={mapCenter} />
          </MapContainer>
        </div>

        {/* Details Panel (Right 1 col) */}
        <div className="bg-slate-50/50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between text-right dir-rtl">
          {selectedLot ? (
            <div className="space-y-6">
              {/* Image & Title */}
              <div className="space-y-3">
                <img
                  src={selectedLot.image}
                  alt={selectedLot.name}
                  className="w-full h-40 object-cover rounded-xl shadow-sm border border-slate-200"
                />
                <h3 className="text-lg font-black text-slate-800">{selectedLot.name}</h3>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                  <span className="text-xs text-slate-400 block mb-1">ظرفیت خالی</span>
                  <span className="font-extrabold text-slate-700 text-base">
                    {selectedLot.capacity - selectedLot.occupied} / {selectedLot.capacity}
                  </span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                  <span className="text-xs text-slate-400 block mb-1">نرخ هر ساعت</span>
                  <span className="font-extrabold text-emerald-600 text-base">
                    {selectedLot.pricing.toLocaleString('fa-IR')} <span className="text-xs">تومان</span>
                  </span>
                </div>
              </div>

              {/* Address details */}
              <div className="space-y-2 text-sm text-slate-600">
                <div className="flex items-start gap-2 justify-end">
                  <span className="leading-relaxed">{selectedLot.address}</span>
                  <MapPin className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                </div>
                <div className="flex items-center gap-2 justify-end">
                  <span>تلفن تماس: {selectedLot.phone}</span>
                  <Info className="h-5 w-5 text-slate-400 shrink-0" />
                </div>
              </div>

              {/* Action */}
              <div className="space-y-2">
                {errorMsg && !showBookingModal && (
                  <div className="bg-red-50 border border-red-200 text-red-600 px-3 py-2 rounded-lg flex items-center gap-2 text-xs font-bold justify-center">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                <Button
                  onClick={handleBookClick}
                  className="w-full"
                  disabled={selectedLot.capacity === selectedLot.occupied}
                >
                  {selectedLot.capacity === selectedLot.occupied ? 'ظرفیت تکمیل' : 'انتخاب و رزرو جای پارک'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 py-12">
              <Navigation className="h-12 w-12 text-slate-300 animate-pulse mb-3" />
              <p className="text-sm">جهت رزرو جای پارک، یکی از پارکینگ‌های روی نقشه را انتخاب کنید.</p>
            </div>
          )}
        </div>
      </div>

      {/* Booking Form Modal */}
      <Modal isOpen={showBookingModal} onClose={() => setShowBookingModal(false)} title="رزرو نهایی جای پارک">
        <form onSubmit={handleBookingSubmit} className="space-y-4">
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 mb-2">
            <h4 className="font-extrabold text-sm text-slate-800 mb-1">{selectedLot?.name}</h4>
            <p className="text-xs text-slate-500">{selectedLot?.address}</p>
          </div>

          <SelectField
            label="انتخاب خودرو"
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            options={vehicles.map(v => ({ value: v.id, label: `${v.name} - ${v.plate}` }))}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5 dir-rtl">
              <label className="text-sm font-medium text-parkyar-text dark:text-slate-300">تاریخ رزرو</label>
              <DatePicker
                calendar={persian}
                locale={persian_fa}
                value={bookingDate}
                onChange={(date) => setBookingDate(date?.format?.("YYYY/MM/DD") || '')}
                inputClass="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm text-center bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-parkyar-accent transition-colors"
                containerStyle={{ width: '100%' }}
                format="YYYY/MM/DD"
                placeholder="انتخاب تاریخ"
              />
            </div>
            <InputField
              label="ساعت ورود"
              type="time"
              value={bookingTime}
              onChange={(e) => setBookingTime(e.target.value)}
              required
            />
          </div>

          <SelectField
            label="مدت زمان توقف"
            value={bookingDuration}
            onChange={(e) => setBookingDuration(e.target.value)}
            options={[
              { value: '1', label: '۱ ساعت' },
              { value: '2', label: '۲ ساعت' },
              { value: '3', label: '۳ ساعت' },
              { value: '4', label: '۴ ساعت' },
              { value: '6', label: '۶ ساعت' },
              { value: '8', label: '۸ ساعت' },
              { value: '12', label: '۱۲ ساعت' },
              { value: '24', label: '۲۴ ساعت (شبانه روزی)' }
            ]}
            required
          />

          {/* Pricing Calc Summary */}
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex items-center justify-between text-emerald-800 font-bold mt-6">
            <div className="flex items-center gap-1">
              <span className="text-lg">{totalCost.toLocaleString('fa-IR')}</span>
              <span className="text-xs">تومان</span>
            </div>
            <span className="text-sm">کل هزینه برآورد شده:</span>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setShowBookingModal(false)}>
              انصراف
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              پرداخت آنلاین و ثبت نهایی
            </Button>
          </div>
        </form>
      </Modal>

      {/* Success Modal */}
      <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)} title="رزرو با موفقیت انجام شد">
        <div className="flex flex-col items-center gap-4 text-center py-6 dir-rtl">
          <CheckCircle2 className="h-16 w-16 text-emerald-500 animate-bounce" />
          <h4 className="font-extrabold text-lg text-slate-800">پرداخت و ثبت رزرو موفق</h4>
          <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
            جای پارک شما در <strong>{selectedLot?.name}</strong> با موفقیت رزرو گردید. می‌توانید جزئیات آن را در صفحه اصلی پنل کاربری مشاهده نمایید.
          </p>
          <div className="flex gap-4 mt-6">
            <Button variant="outline" onClick={() => setShowSuccessModal(false)}>
              بستن
            </Button>
            <Button onClick={() => { setShowSuccessModal(false); navigate('/user/home'); }}>
              مشاهده رزروهای فعال
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
export default ParkingReservation;
