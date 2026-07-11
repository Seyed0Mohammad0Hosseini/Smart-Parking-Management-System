import React, { useState, useEffect, useCallback } from 'react';

interface LicensePlateInputProps {
  onChange: (plateString: string) => void;
  initialPlate?: string;
}

const cityCodes = [
  'ایران ۱۱',
  'ایران ۲۲',
  'ایران ۳۳',
  'ایران ۴۴',
  'ایران ۶۸',
  'ایران ۷۷',
  'ایران ۸۸',
  'ایران ۹۹',
];

const letters = [
  'الف', 'ب', 'پ', 'ت', 'ث', 'ج', 'چ', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'ژ', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ک', 'گ', 'ل', 'م', 'ن', 'و', 'ه', 'ی'
];

// Convert English digits to Persian digits
const toPersianDigits = (str: string): string => {
  return str.replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
};

// Strip non-digit characters (both English and Persian)
const stripNonDigits = (str: string): string => {
  return str.replace(/[^0-9۰-۹]/g, '');
};

const parseInitialPlate = (initialPlate?: string) => {
  const defaults = {
    cityCode: cityCodes[4],
    twoDigit: '',
    letter: letters[1],
    threeDigit: '',
  };
  if (!initialPlate) return defaults;

  const parts = initialPlate.split(' - ');
  if (parts.length !== 2) return defaults;
  const cityCode = parts[0].trim();
  const rest = parts[1].trim().split(/\s+/);
  if (rest.length < 3) return defaults;
  return {
    cityCode,
    threeDigit: rest[0],
    letter: rest[1],
    twoDigit: rest[2],
  };
};

const LicensePlateInput: React.FC<LicensePlateInputProps> = ({ onChange, initialPlate }) => {
  const initial = parseInitialPlate(initialPlate);
  const [cityCode, setCityCode] = useState(initial.cityCode);
  const [twoDigit, setTwoDigit] = useState(initial.twoDigit);
  const [letter, setLetter] = useState(initial.letter);
  const [threeDigit, setThreeDigit] = useState(initial.threeDigit);

  // Parse initial plate if provided
  useEffect(() => {
    if (initialPlate) {
      const parsed = parseInitialPlate(initialPlate);
      setCityCode(parsed.cityCode);
      setThreeDigit(parsed.threeDigit);
      setLetter(parsed.letter);
      setTwoDigit(parsed.twoDigit);
    }
  }, [initialPlate]);

  const buildPlateString = useCallback(() => {
    return `${cityCode} - ${threeDigit} ${letter} ${twoDigit}`;
  }, [cityCode, twoDigit, letter, threeDigit]);

  // Fire onChange whenever any field changes
  useEffect(() => {
    onChange(buildPlateString());
  }, [cityCode, twoDigit, letter, threeDigit, onChange, buildPlateString]);

  const handleTwoDigitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = stripNonDigits(e.target.value);
    const persian = toPersianDigits(cleaned);
    if (persian.length <= 2) {
      setTwoDigit(persian);
    }
  };

  const handleThreeDigitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = stripNonDigits(e.target.value);
    const persian = toPersianDigits(cleaned);
    if (persian.length <= 3) {
      setThreeDigit(persian);
    }
  };

  const selectClass =
    'bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-parkyar-text dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-parkyar-accent transition-colors';
  const inputClass =
    'bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-center text-parkyar-text dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-parkyar-accent transition-colors font-bold';

  return (
    <div
      className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-600"
      dir="rtl"
    >
      <label className="block text-sm font-medium text-parkyar-text dark:text-slate-300 mb-3">
        شماره پلاک
      </label>
      <div className="flex items-center gap-2 flex-wrap justify-center">
        {/* City code dropdown */}
        <select
          value={cityCode}
          onChange={(e) => setCityCode(e.target.value)}
          className={`${selectClass} w-28`}
        >
          {!cityCodes.includes(cityCode) && (
            <option value={cityCode}>{cityCode}</option>
          )}
          {cityCodes.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>

        {/* Separator dash */}
        <span className="text-parkyar-text dark:text-slate-400 font-bold text-lg select-none">
          —
        </span>

        {/* 3-digit input */}
        <input
          type="text"
          value={threeDigit}
          onChange={handleThreeDigitChange}
          placeholder="۰۰۰"
          maxLength={3}
          className={`${inputClass} w-16`}
          inputMode="numeric"
        />

        {/* Letter dropdown */}
        <select
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
          className={`${selectClass} w-16 text-center`}
        >
          {letters.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        {/* 2-digit input */}
        <input
          type="text"
          value={twoDigit}
          onChange={handleTwoDigitChange}
          placeholder="۰۰"
          maxLength={2}
          className={`${inputClass} w-12`}
          inputMode="numeric"
        />
      </div>
    </div>
  );
};

export default LicensePlateInput;
