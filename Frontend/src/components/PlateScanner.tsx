import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, CheckCircle2, Loader2, Upload } from 'lucide-react';
import {
  aiServicesApi,
  RecognizedPlate,
} from '../api/aiServices';

interface PlateScannerProps {
  onDetected: (plate: RecognizedPlate) => void;
  onReset?: () => void;
  title?: string;
  className?: string;
}

const PlateScanner: React.FC<PlateScannerProps> = ({
  onDetected,
  onReset,
  title = 'تشخیص هوشمند پلاک از تصویر',
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRevisionRef = useRef(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recognized, setRecognized] = useState<RecognizedPlate | null>(null);
  const [suggestion, setSuggestion] = useState<RecognizedPlate['suggestion']>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => () => {
    requestRevisionRef.current += 1;
  }, []);

  const handleFile = (selected?: File) => {
    if (!selected) return;
    requestRevisionRef.current += 1;
    setFile(selected);
    setLoading(false);
    setError(null);
    setRecognized(null);
    setSuggestion(null);
    onReset?.();
  };

  const scan = async () => {
    if (!file) {
      setError('ابتدا تصویر خودرو یا پلاک را انتخاب کنید.');
      return;
    }
    const requestRevision = ++requestRevisionRef.current;
    setLoading(true);
    setError(null);
    setRecognized(null);
    setSuggestion(null);
    onReset?.();
    try {
      const result = await aiServicesApi.recognizePlate(file);
      if (requestRevision !== requestRevisionRef.current) return;
      const plate = result.primary_plate;
      if (!plate) {
        setSuggestion(null);
        setError('پلاکی در تصویر پیدا نشد؛ تصویر واضح‌تر و روبه‌رو انتخاب کنید.');
        return;
      }
      if (!plate.is_valid || !plate.parts?.formatted_text) {
        const displayText = plate.suggestion?.display_text || plate.normalized_text || plate.text;
        if (!displayText) {
          setError('پلاک پیدا شد، اما متن آن خوانده نشد؛ تصویر واضح‌تر و روبه‌رو انتخاب کنید.');
          return;
        }
        setSuggestion(plate.suggestion || {
          display_text: displayText,
          raw_candidate: plate.normalized_text || plate.text,
          fields: { city_code: '', three_digit: '', letter: '', two_digit: '' },
          field_confidences: {},
          completeness: 0,
          overall_confidence: plate.ocr_confidence,
          can_autofill: false,
          reason: 'low_confidence',
        });
        setError(null);
        return;
      }
      setSuggestion(null);
      setRecognized(plate);
      onDetected(plate);
    } catch (err: unknown) {
      if (requestRevision !== requestRevisionRef.current) return;
      setError(err instanceof Error ? err.message : 'تشخیص پلاک با خطا مواجه شد.');
    } finally {
      if (requestRevision === requestRevisionRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div className={`rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/20 p-4 dir-rtl ${className}`}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="text-right">
          <h4 className="font-extrabold text-sm text-violet-900 dark:text-violet-200">{title}</h4>
          <p className="text-[11px] text-violet-600 dark:text-violet-400 mt-1">تصویر JPG، PNG یا WEBP تا ۱۰ مگابایت</p>
        </div>
        <Camera className="h-6 w-6 text-violet-600 dark:text-violet-400 shrink-0" />
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />

      <div className="flex flex-col sm:flex-row items-stretch gap-3">
        {preview && (
          <img src={preview} alt="تصویر انتخاب‌شده برای تشخیص پلاک" className="h-20 sm:w-28 rounded-lg object-cover border border-violet-200 dark:border-violet-800" />
        )}
        <div className="flex-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-violet-300 dark:border-violet-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/30"
          >
            <Upload className="h-4 w-4" />
            {file ? 'تغییر تصویر' : 'انتخاب یا گرفتن عکس'}
          </button>
          <button
            type="button"
            onClick={scan}
            disabled={!file || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {loading ? 'در حال پردازش...' : 'تشخیص پلاک'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-2.5">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {recognized && (
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg p-2.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>پلاک در فرم قرار گرفت؛ پیش از ثبت آن را بررسی کنید.</span>
          </div>
          <strong dir="rtl">{recognized.formatted_text || recognized.normalized_text || recognized.text}</strong>
        </div>
      )}

      {suggestion && (
        <div className="mt-3 flex items-start justify-between gap-3 text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-lg p-2.5">
          <div className="flex items-start gap-2 text-right">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              حدس اولیه است و فرم خودکار تغییر نکرد. پلاک را با تصویر مقایسه و دستی اصلاح کنید.
            </span>
          </div>
          <div className="shrink-0 text-left">
            <strong dir="rtl" className="block">{suggestion.display_text}</strong>
            <span className="text-[10px] opacity-80">
              اطمینان {Math.round(suggestion.overall_confidence * 100)}٪
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlateScanner;
