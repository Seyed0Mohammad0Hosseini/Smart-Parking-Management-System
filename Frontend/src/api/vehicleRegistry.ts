import { mockDelay } from './client';
import { mockDb } from './mockDb';
import { LogRecord } from '../types';

export const vehicleRegistryApi = {
  listLogs: async (): Promise<LogRecord[]> => {
    return mockDelay(mockDb.getLogRecords());
  },

  registerEntry: async (plate: string, operatorName: string): Promise<LogRecord> => {
    const record = mockDb.registerEntry(plate, operatorName);
    
    // Increment the occupancy of the assigned parking lot if possible
    try {
      const currentOp = mockDb.getOperators().find(o => o.name === operatorName);
      if (currentOp && currentOp.parkingLotId) {
        const lot = mockDb.getParkingLotById(currentOp.parkingLotId);
        if (lot && lot.occupied < lot.capacity) {
          mockDb.updateParkingLot(currentOp.parkingLotId, { occupied: lot.occupied + 1 });
        }
      }
    } catch (e) {
      console.error(e);
    }
    
    return mockDelay(record);
  },

  registerExit: async (plate: string, operatorName: string): Promise<LogRecord> => {
    const record = mockDb.registerExit(plate, operatorName);

    // Decrement the occupancy of the assigned parking lot if possible
    try {
      const currentOp = mockDb.getOperators().find(o => o.name === operatorName);
      if (currentOp && currentOp.parkingLotId) {
        const lot = mockDb.getParkingLotById(currentOp.parkingLotId);
        if (lot && lot.occupied > 0) {
          mockDb.updateParkingLot(currentOp.parkingLotId, { occupied: lot.occupied - 1 });
        }
      }
    } catch (e) {
      console.error(e);
    }
    
    return mockDelay(record);
  }
};
