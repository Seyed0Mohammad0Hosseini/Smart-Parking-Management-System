import { API_BASE_URL, fetchWithAuth } from './client';
import { LogRecord } from '../types';

export const vehicleRegistryApi = {
  listLogs: async (): Promise<LogRecord[]> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/traffic/history/`);
      if (!response.ok) throw new Error('خطا در دریافت لیست ترددها');
      
      const resData = await response.json();
      const logs: LogRecord[] = [];
      
      if (resData.results && Array.isArray(resData.results)) {
        resData.results.forEach((record: any) => {
          if (record.entry_time) {
            logs.push({
              id: `${record.record_id}_entry`,
              plate: record.plate_number,
              type: 'entry',
              timestamp: new Date(record.entry_time).toLocaleString('fa-IR'),
              _rawDate: new Date(record.entry_time).getTime(),
              operatorName: record.entry_operator_username || 'اپراتور'
            } as any);
          }
          if (record.exit_time) {
            logs.push({
              id: `${record.record_id}_exit`,
              plate: record.plate_number,
              type: 'exit',
              timestamp: new Date(record.exit_time).toLocaleString('fa-IR'),
              _rawDate: new Date(record.exit_time).getTime(),
              operatorName: record.exit_operator_username || record.entry_operator_username || 'اپراتور'
            } as any);
          }
        });
      }
      
      // Sort by newest first and limit to 10
      logs.sort((a: any, b: any) => b._rawDate - a._rawDate);
      
      return logs.slice(0, 10).map((log: any) => {
        delete log._rawDate;
        return log;
      });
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
