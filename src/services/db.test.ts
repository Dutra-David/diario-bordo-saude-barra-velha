import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockOpenDB = vi.fn();

vi.mock('idb', () => ({
  get openDB() {
    return mockOpenDB;
  },
  deleteDB: vi.fn(),
  wrap: vi.fn((obj) => obj),
  unwrap: vi.fn((obj) => obj),
}));

import { getDB, getTrips, saveTrip, deleteTrip, exportDatabaseToJSON, importDatabaseFromJSON } from '../services/db';

describe('db.ts - IndexedDB Service', () => {
  let mockDB: any;
  let mockTx: any;
  let mockStore: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockStore = {
      getAll: vi.fn().mockResolvedValue([]),
      get: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockResolvedValue(undefined),
      add: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
      index: vi.fn().mockReturnThis(),
      count: vi.fn().mockResolvedValue(0),
    };

    mockTx = {
      done: Promise.resolve(),
      objectStore: vi.fn().mockReturnValue(mockStore),
      store: mockStore,
    };

    mockDB = {
      transaction: vi.fn().mockReturnValue(mockTx),
      objectStoreNames: { contains: vi.fn().mockReturnValue(true) },
      close: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      getAll: vi.fn().mockResolvedValue([]),
      get: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      count: vi.fn().mockResolvedValue(0),
    };

    mockOpenDB.mockResolvedValue(mockDB);
  });

  describe('getDB', () => {
    it('should open database with correct version', async () => {
      await getDB();
      expect(mockOpenDB).toHaveBeenCalledWith('diario_bordo_saude_bv', 2, expect.any(Object));
    });

    it('should return db instance', async () => {
      const db = await getDB();
      expect(db).toBe(mockDB);
    });
  });

  describe('getTrips', () => {
    it('should return all trips from store', async () => {
      const mockTrips = [
        { id: '1', departureDate: '2024-01-15', driverName: 'João' },
        { id: '2', departureDate: '2024-01-16', driverName: 'Maria' },
      ];
      mockDB.getAll.mockResolvedValue(mockTrips);

      const trips = await getTrips();
      expect(trips).toEqual(mockTrips);
      expect(mockDB.getAll).toHaveBeenCalledWith('trips');
    });

    it('should return empty array on error', async () => {
      mockDB.getAll.mockRejectedValue(new Error('DB error'));
      const trips = await getTrips();
      expect(trips).toEqual([]);
    });
  });

  describe('saveTrip', () => {
    it('should add trip to store', async () => {
      const trip = { id: 'new-1', departureDate: '2024-01-17', driverName: 'Pedro' };
      await saveTrip(trip);
      expect(mockDB.put).toHaveBeenCalledWith('trips', trip);
    });
  });

  describe('deleteTrip', () => {
    it('should delete trip by id', async () => {
      await deleteTrip('trip-1');
      expect(mockDB.delete).toHaveBeenCalledWith('trips', 'trip-1');
    });
  });

  describe('exportDatabaseToJSON', () => {
    it('should export all stores as JSON', async () => {
      const mockData = {
        trips: [{ id: '1' }],
        drivers: [{ id: 'd1' }],
        vehicles: [{ id: 'v1' }],
        settings: [{ id: 's1' }],
        cities: [{ id: 'c1' }],
        institutions: [{ id: 'i1' }],
        overtime: [{ id: 'o1' }],
      };

      let callIndex = 0;
      mockDB.getAll.mockImplementation(() => {
        const keys = Object.keys(mockData);
        return Promise.resolve(mockData[keys[callIndex++]] || []);
      });
      mockDB.get.mockResolvedValue({ id: 'app_config', ...mockData.settings[0] });

      const json = await exportDatabaseToJSON();
      const parsed = JSON.parse(json);
      expect(parsed.version).toBeDefined();
      expect(parsed.exportedAt).toBeDefined();
      expect(parsed.trips).toEqual([{ id: '1' }]);
    });
  });

  describe('importDatabaseFromJSON', () => {
    it('should import valid JSON backup', async () => {
      const backup = {
        version: 3,
        exportedAt: new Date().toISOString(),
        trips: [{ id: '1', departureDate: '2024-01-15' }],
        drivers: [],
        vehicles: [],
        settings: {},
        cities: [],
        institutions: [],
        overtime: [],
      };

      await importDatabaseFromJSON(JSON.stringify(backup));
      expect(mockDB.put).toHaveBeenCalledWith('trips', expect.objectContaining({ id: '1', departureDate: '2024-01-15' }));
    });

    it('should return error on invalid JSON', async () => {
      const result = await importDatabaseFromJSON('invalid json');
      expect(result.success).toBe(false);
      expect(result.message).toContain('Falha na importação');
    });

    it('should return error on missing required fields', async () => {
      const backup = { version: 3, trips: null }; // missing data
      const result = await importDatabaseFromJSON(JSON.stringify(backup));
      expect(result.success).toBe(false);
      expect(result.message).toContain('dados de viagens ausentes');
    });
  });
});