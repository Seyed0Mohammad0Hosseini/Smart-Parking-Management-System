import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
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
import CongestionCard from '../../components/CongestionCard';
import { aiServicesApi, CongestionResponse } from '../../api/aiServices';
import DatePicker, { DateObject } from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import { MapPin, Info, CheckCircle2, Navigation, AlertCircle, Building2 } from 'lucide-react';
import { API_BASE_URL } from '../../api/client';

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

// Map click handler helper
const MapEventsHandler: React.FC<{ onMapClick: (lat: number, lng: number) => void }> = ({ onMapClick }) => {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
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
  const [bookingDate, setBookingDate] = useState<DateObject | null>(null);
  const [bookingDuration, setBookingDuration] = useState('2'); // default 2 hours
  const [bookingTime, setBookingTime] = useState('12:00');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [congestion, setCongestion] = useState<CongestionResponse | null>(null);
  const [congestionLoading, setCongestionLoading] = useState(false);
  const [congestionError, setCongestionError] = useState<string | null>(null);

  // Map settings
  const [mapCenter, setMapCenter] = useState<[number, number]>([35.7725, 51.4116]); // Tehran Milad Parking
  const [searchQuery, setSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [searchTargetLocation, setSearchTargetLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const loadCongestion = async (lot: ParkingLot, when: Date = new Date(), hours: number = 4) => {
    setCongestionLoading(true);
    setCongestionError(null);
    try {
      const result = await aiServicesApi.getCongestion(lot.id, when.toISOString(), hours);
      setCongestion(result);
    } catch (err: unknown) {
      setCongestion(null);
      setCongestionError(err instanceof Error ? err.message : 'دریافت تخمین شلوغی ممکن نشد.');
    } finally {
      setCongestionLoading(false);
    }
  };

  const handleMapClick = async (lat: number, lng: number) => {
    const newLoc: [number, number] = [lat, lng];
    setSearchTargetLocation(newLoc);
    setMapCenter(newLoc);
    try {
      const nearbyLots = await parkingLotsApi.getNearby(lat, lng, 5); // 5km radius
      setParkingLots(nearbyLots);
    } catch (e) {
      console.error(e);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('مرورگر شما از قابلیت مکان‌یابی پشتیبانی نمی‌کند.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const newLoc: [number, number] = [latitude, longitude];
        setUserLocation(newLoc);
        
        // Also act as if we clicked on our own location
        setSearchTargetLocation(newLoc);
        setMapCenter(newLoc);
        try {
          const nearbyLots = await parkingLotsApi.getNearby(latitude, longitude, 5); // 5km radius
          setParkingLots(nearbyLots);
        } catch (e) {
          console.error(e);
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        console.error(error);
        alert('خطا در یافتن موقعیت مکانی شما. لطفا دسترسی موقعیت را بررسی کنید.');
        setIsLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  useEffect(() => {
    // Load ALL parking lots initially if location is not set
    parkingLotsApi.getNearby().then(setParkingLots).catch(console.error);
    vehiclesApi.list().then(data => {
      setVehicles(data);
      if (data.length > 0) {
        setSelectedVehicleId(data[0].vehicle_id);
      }
    }).catch(console.error);

    // DatePicker will handle initial value natively
    setBookingDate(new DateObject({ calendar: persian, locale: persian_fa }));
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery) return;
    
    setIsSearching(true);
    try {
      // 1. Try to find local match first
      const match = parkingLots.find(p => p.name.includes(searchQuery) || p.address.includes(searchQuery));
      if (match) {
        handleLotSelect(match);
        setIsSearching(false);
        return;
      }

      // 2. Geocode using OpenStreetMap Nominatim
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery + ' تهران')}&limit=1`);
      const data = await response.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        await handleMapClick(lat, lng);
      } else {
        alert('موقعیت مورد نظر در نقشه یافت نشد.');
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleLotSelect = (lot: ParkingLot) => {
    setSelectedLot(lot);
    setMapCenter(lot.coords);
    loadCongestion(lot);
  };

  const handleBookClick = () => {
    if (vehicles.length === 0) {
      setErrorMsg('برای رزرو ابتدا باید یک خودروی تایید شده ثبت کنید.');
      return;
    }
    setErrorMsg(null);
    setShowBookingModal(true);
  };

  useEffect(() => {
    if (!showBookingModal || !selectedLot || !bookingDate) return;
    const start = bookingDate.toDate();
    const [hour, minute] = bookingTime.split(':').map(Number);
    start.setHours(hour, minute, 0, 0);
    const timer = window.setTimeout(() => {
      loadCongestion(selectedLot, start, Math.min(parseInt(bookingDuration, 10) || 4, 24));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [showBookingModal, selectedLot, bookingDate, bookingTime, bookingDuration]);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLot || !selectedVehicleId) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    const vehicle = vehicles.find(v => String(v.vehicle_id) === String(selectedVehicleId));
    if (!vehicle) return;

    const hours = parseInt(bookingDuration, 10);
    if (!bookingDate) {
      setErrorMsg('لطفا تاریخ رزرو را مشخص کنید.');
      setIsSubmitting(false);
      return;
    }

    const baseDate = bookingDate.toDate();
    const startHour = parseInt(bookingTime.split(':')[0], 10);
    const startMin = parseInt(bookingTime.split(':')[1], 10);
    
    const startTime = new Date(baseDate);
    startTime.setHours(startHour, startMin, 0, 0);
    
    const endTime = new Date(baseDate);
    endTime.setHours(startHour + hours, startMin, 0, 0);

    try {
      await reservationsApi.add(
        selectedLot.id,
        startTime.toISOString(),
        endTime.toISOString(),
        vehicle.vehicle_id
      );

      setShowBookingModal(false);
      setShowSuccessModal(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در ثبت رزرو');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Pricing calculation
  const totalCost = selectedLot ? selectedLot.pricing * parseInt(bookingDuration, 10) : 0;

  return (
    <div className="flex-1 flex flex-col relative">
      <PageHeader title="رزرو جای پارک جدید">
        {/* Search bar & Locate Me */}
        <div className="flex gap-2 dir-rtl">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              placeholder="جستجوی پارکینگ یا محله..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-right text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-parkyar-accent"
            />
            <Button type="submit" variant="outline" isLoading={isSearching}>
              جستجو
            </Button>
          </form>
          <Button type="button" onClick={handleLocateMe} isLoading={isLocating} variant="secondary" className="flex items-center gap-2">
            <Navigation className="w-4 h-4" />
            موقعیت من
          </Button>
        </div>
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
            <MapEventsHandler onMapClick={handleMapClick} />
            {userLocation && (
              <Marker
                position={userLocation}
                icon={L.divIcon({
                  html: `<div style="width: 20px; height: 20px; background-color: #3b82f6; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 10px rgba(0,0,0,0.5);"></div>`,
                  className: '',
                  iconSize: [20, 20],
                  iconAnchor: [10, 10]
                })}
              >
                <Popup>
                  <div className="text-right dir-rtl font-sans p-1 font-bold text-sm">
                    موقعیت فعلی شما
                  </div>
                </Popup>
              </Marker>
            )}
            {searchTargetLocation && (
              <Marker
                position={searchTargetLocation}
                icon={L.divIcon({
                  html: `<div style="width: 20px; height: 20px; background-color: #ef4444; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 10px rgba(0,0,0,0.5);"></div>`,
                  className: '',
                  iconSize: [20, 20],
                  iconAnchor: [10, 10]
                })}
              >
                <Popup>
                  <div className="text-right dir-rtl font-sans p-1 font-bold text-sm">
                    موقعیت جستجو
                  </div>
                </Popup>
              </Marker>
            )}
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
        <div className="bg-slate-50/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 flex flex-col justify-between text-right dir-rtl">
          {selectedLot ? (
            <div className="space-y-6">
              {/* Image & Title */}
              <div className="space-y-3">
                {selectedLot.image && selectedLot.image !== 'null' && selectedLot.image !== 'undefined' ? (
                  <img
                    src={selectedLot.image.startsWith('http') ? selectedLot.image : (selectedLot.image.startsWith('/') ? `${new URL(API_BASE_URL || 'http://localhost:8000').origin}${selectedLot.image}` : `${API_BASE_URL}${selectedLot.image}`)}
                    alt={selectedLot.name}
                    className="w-full h-40 object-cover rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1506521788723-8681148d29bf?auto=format&fit=crop&w=600&h=400&q=80';
                    }}
                  />
                ) : (
                  <div className="w-full h-40 bg-slate-100 dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                    <Building2 className="w-12 h-12 text-slate-400 dark:text-slate-500" />
                  </div>
                )}
                <h3 className="text-lg font-black text-slate-800 dark:text-slate-100">{selectedLot.name}</h3>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-700 p-3 rounded-xl border border-slate-100 dark:border-slate-600 shadow-sm">
                  <span className="text-xs text-slate-400 dark:text-slate-400 block mb-1">ظرفیت خالی</span>
                  <span className="font-extrabold text-slate-700 dark:text-slate-200 text-base flex flex-row-reverse justify-end gap-1">
                    <span>{selectedLot.capacity}</span>
                    <span>/</span>
                    <span>{selectedLot.capacity - selectedLot.occupied}</span>
                  </span>
                </div>
                <div className="bg-white dark:bg-slate-700 p-3 rounded-xl border border-slate-100 dark:border-slate-600 shadow-sm">
                  <span className="text-xs text-slate-400 dark:text-slate-400 block mb-1">نرخ هر ساعت</span>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-base">
                    {selectedLot.pricing.toLocaleString('fa-IR')} <span className="text-xs text-slate-500 dark:text-slate-400">تومان</span>
                  </span>
                </div>
              </div>

              <CongestionCard
                data={congestion}
                loading={congestionLoading}
                error={congestionError}
              />

              {/* Address details */}
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-2 justify-end">
                  <span className="leading-relaxed">{selectedLot.address}</span>
                  <MapPin className="h-5 w-5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                </div>
                <div className="flex items-center gap-2 justify-end">
                  <span>تلفن تماس: <span className="dir-ltr inline-block">{selectedLot.phone}</span></span>
                  <Info className="h-5 w-5 text-slate-400 dark:text-slate-500 shrink-0" />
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

          <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 mb-2">
            <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 mb-1">{selectedLot?.name}</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">{selectedLot?.address}</p>
          </div>

          <CongestionCard
            data={congestion}
            loading={congestionLoading}
            error={congestionError}
            title="پیش‌بینی شلوغی در زمان رزرو"
          />

          <SelectField
            label="انتخاب خودرو"
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            options={vehicles.map(v => ({ value: v.vehicle_id, label: `${v.brand} (پلاک: ${v.plate_number})` }))}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5 dir-rtl">
              <label className="text-sm font-medium text-parkyar-text dark:text-slate-300">تاریخ رزرو</label>
              <DatePicker
                calendar={persian}
                locale={persian_fa}
                value={bookingDate}
                onChange={(date) => setBookingDate(date as DateObject)}
                inputClass="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2.5 text-sm text-center bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-parkyar-accent transition-colors"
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
          <div className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-100 dark:border-emerald-800 rounded-xl p-4 flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-bold mt-6">
            <span className="text-sm">کل هزینه برآورد شده:</span>
            <div className="flex items-center gap-1">
              <span className="text-lg">{totalCost.toLocaleString('fa-IR')}</span>
              <span className="text-xs">تومان</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
            <Button variant="outline" type="button" onClick={() => setShowBookingModal(false)}>
              انصراف
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              ثبت رزرو جای پارک
            </Button>
          </div>
        </form>
      </Modal>

      {/* Success Modal */}
      <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)} title="رزرو با موفقیت ثبت شد">
        <div className="flex flex-col items-center gap-4 text-center py-6 dir-rtl">
          <CheckCircle2 className="h-16 w-16 text-emerald-500 animate-bounce" />
          <h4 className="font-extrabold text-lg text-slate-800 dark:text-slate-100">رزرو با موفقیت ایجاد شد</h4>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
            جای پارک شما در <strong>{selectedLot?.name}</strong> برای زمان انتخاب شده با موفقیت رزرو گردید. شما می‌توانید در زمان مقرر مراجعه کرده و هزینه را پرداخت نمایید.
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
