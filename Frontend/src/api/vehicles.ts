import { mockDelay } from './client';
import { mockDb } from './mockDb';
import { Vehicle } from '../types';

export const vehiclesApi = {
  list: async (): Promise<Vehicle[]> => {
    return mockDelay(mockDb.getVehicles());
  },

  add: async (name: string, plate: string, owner: string): Promise<Vehicle> => {
    const newVehicle = mockDb.addVehicle({ name, plate, owner });
    return mockDelay(newVehicle);
  },

  delete: async (id: string): Promise<{ success: boolean }> => {
    mockDb.deleteVehicle(id);
    return mockDelay({ success: true });
  }
};
