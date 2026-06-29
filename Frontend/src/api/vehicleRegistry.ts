import { API_BASE_URL, fetchWithAuth } from './client';
import { LogRecord } from '../types';

export const vehicleRegistryApi = {
  listLogs: async (): Promise<LogRecord[]> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/traffic/history/`);
      if (!response.ok) throw new Error('خطا در دریافت لیست ترددها');
      
      const resData = await response.json();
      const logs: LogRecord[] = [];
      
      if (resData.data && Array.isArray(resData.data)) {
        resData.data.forEach((record: any) => {
          if (record.entry_time) {
            logs.push({
              id: `${record.id}_entry`,
              plate: record.vehicle_plate_number,
              type: 'entry',
              timestamp: new Date(record.entry_time).toLocaleString('fa-IR'),
              operatorName: record.entry_operator_name || 'اپراتور'
            });
          }
          if (record.exit_time) {
            logs.push({
              id: `${record.id}_exit`,
              plate: record.vehicle_plate_number,
              type: 'exit',
              timestamp: new Date(record.exit_time).toLocaleString('fa-IR'),
              operatorName: record.exit_operator_name || record.entry_operator_name || 'اپراتور'
            });
          }
        });
      }
      
      return logs; // Let it render as is, usually backend sorts by latest
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  registerEntry: async (plate: string, operatorName: string): Promise<LogRecord> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/traffic/entry/`, {
        method: 'POST',
        body: JSON.stringify({ plate_number: plate })
      });
      
      const resData = await response.json();
      if (!response.ok) throw new Error(resData.message || 'خطا در ثبت ورود');
      
      return {
        id: `${resData.data?.id || Date.now()}_entry`,
        plate: plate,
        type: 'entry',
        timestamp: new Date().toLocaleString('fa-IR'),
        operatorName: operatorName
      };
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  registerExit: async (plate: string, operatorName: string): Promise<LogRecord> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/traffic/exit/`, {
        method: 'POST',
        body: JSON.stringify({ plate_number: plate })
      });
      
      const resData = await response.json();
      if (!response.ok) throw new Error(resData.message || 'خطا در ثبت خروج');
      
      return {
        id: `${resData.data?.id || Date.now()}_exit`,
        plate: plate,
        type: 'exit',
        timestamp: new Date().toLocaleString('fa-IR'),
        operatorName: operatorName
      };
    } catch (error: any) {
      return Promise.reject(error);
    }
  }
};
