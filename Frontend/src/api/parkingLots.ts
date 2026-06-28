import { mockDelay, mockError } from './client';
import { mockDb } from './mockDb';
import { ParkingLot } from '../types';

export const parkingLotsApi = {
  list: async (): Promise<ParkingLot[]> => {
    return mockDelay(mockDb.getParkingLots());
  },

  get: async (id: string): Promise<ParkingLot> => {
    const lot = mockDb.getParkingLotById(id);
    if (!lot) return mockError('پارکینگ یافت نشد');
    return mockDelay(lot);
  },

  add: async (lot: Omit<ParkingLot, 'id' | 'occupied'>): Promise<ParkingLot> => {
    const newLot = mockDb.addParkingLot(lot);
    return mockDelay(newLot);
  },

  update: async (id: string, lot: Partial<ParkingLot>): Promise<ParkingLot> => {
    try {
      const updatedLot = mockDb.updateParkingLot(id, lot);
      return mockDelay(updatedLot);
    } catch (e: any) {
      return mockError(e.message || 'خطا در ویرایش پارکینگ');
    }
  },

  getNearby: async (): Promise<ParkingLot[]> => {
    // Return all active parking lots for map markers
    const activeLots = mockDb.getParkingLots().filter(p => p.status === 'active');
    return mockDelay(activeLots);
  }
};
