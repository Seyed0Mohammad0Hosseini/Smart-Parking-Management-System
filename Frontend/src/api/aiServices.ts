import { API_BASE_URL, fetchWithAuth } from './client';

export interface RecognizedPlateParts {
  city_code: string;
  three_digit: string;
  letter: string;
  two_digit: string;
  formatted_text: string;
}

export interface PlateSuggestion {
  display_text: string;
  raw_candidate: string;
  fields: {
    city_code: string;
    three_digit: string;
    letter: string;
    two_digit: string;
  };
  field_confidences: Record<string, number>;
  completeness: number;
  overall_confidence: number;
  can_autofill: false;
  reason: string;
}

export interface RecognizedPlate {
  text: string;
  normalized_text: string;
  formatted_text?: string | null;
  status: 'valid' | 'needs_review';
  is_valid: boolean;
  ocr_confidence: number;
  confidence?: number | null;
  detector?: string;
  parts?: RecognizedPlateParts | null;
  suggestion?: PlateSuggestion | null;
}

export interface PlateRecognitionResponse {
  count: number;
  detector: string;
  primary_plate: RecognizedPlate | null;
  plates: RecognizedPlate[];
}

export type CongestionLevel = 'low' | 'medium' | 'high' | 'very_high';

export interface CongestionPrediction {
  parking_id: string;
  datetime: string;
  capacity: number;
  congestion_percent: number;
  estimated_occupied_spaces: number;
  estimated_free_spaces: number;
  level: CongestionLevel;
}

export interface CongestionResponse {
  parking: { id: number; name: string; capacity: number };
  source: 'model' | 'live_occupancy';
  model_ready: boolean;
  fallback_reason?: string | null;
  predictions: CongestionPrediction[];
}

const responseError = async (response: Response, fallback: string) => {
  const payload = await response.json().catch(() => ({}));
  const detail = payload?.detail;
  if (Array.isArray(detail)) {
    return detail.map((item: unknown) => {
      if (typeof item === 'object' && item !== null && 'msg' in item) {
        return String((item as { msg: unknown }).msg);
      }
      return String(item);
    }).join('، ');
  }
  return detail || fallback;
};

export const aiServicesApi = {
  recognizePlate: async (image: File): Promise<PlateRecognitionResponse> => {
    const formData = new FormData();
    formData.append('image', image);
    const response = await fetchWithAuth(`${API_BASE_URL}/ai/plate-recognition/`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) {
      throw new Error(await responseError(response, 'تشخیص پلاک با خطا مواجه شد.'));
    }
    return response.json();
  },

  getCongestion: async (
    parkingId?: string,
    when?: string,
    hours: number = 4,
    intervalMinutes: number = 60,
  ): Promise<CongestionResponse> => {
    const params = new URLSearchParams({
      hours: String(hours),
      interval_minutes: String(intervalMinutes),
    });
    if (parkingId) params.set('parking_id', parkingId);
    if (when) params.set('when', when);

    const response = await fetchWithAuth(`${API_BASE_URL}/ai/congestion/?${params}`);
    if (!response.ok) {
      throw new Error(await responseError(response, 'دریافت تخمین شلوغی ممکن نشد.'));
    }
    return response.json();
  },
};
