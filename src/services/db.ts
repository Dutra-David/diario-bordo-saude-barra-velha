import { openDB, type IDBPDatabase } from 'idb';
import type { Driver, Vehicle, City, Institution, Trip, AppSettings, OvertimeRecord } from '../types';
import { APP_VERSION, APP_VERSION_DATE } from '../types';
import { z } from 'zod';

const DB_NAME = 'diario_bordo_saude_bv';
const DB_VERSION = 4;

let dbPromise: Promise<IDBPDatabase> | null = null;

export const DEFAULT_SETTINGS: AppSettings = {
  originCity: 'Barra Velha',
  enablePatientAndPurpose: false, // LGPD desligado por padrão
  includePatientInReport: false,  // Desligado por padrão
  googleDriveFolderUrl: '',
  whatsappNumber: '',
  destinationEmail: '',
};

interface DBSchemaVersion {
  version: number;
  migratedAt: string;
}

export async function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, newVersion, transaction) {
        // v1 -> v2: Schema version tracking + new stores/indices
        if (oldVersion < 1) {
          // v1: Initial schema (handled by createObjectStore below)
        }
        
        if (oldVersion < 2) {
          // v2: Add schema version tracking
          if (!db.objectStoreNames.contains('schema_version')) {
            db.createObjectStore('schema_version', { keyPath: 'version' });
          }
          
          // Add missing indices for better query performance
          if (db.objectStoreNames.contains('trips')) {
            const tripStore = transaction.objectStore('trips');
            if (!tripStore.indexNames.contains('driverName')) {
              tripStore.createIndex('driverName', 'driverName');
            }
            if (!tripStore.indexNames.contains('vehiclePlate')) {
              tripStore.createIndex('vehiclePlate', 'vehiclePlate');
            }
          }
          
          if (db.objectStoreNames.contains('overtime')) {
            const otStore = transaction.objectStore('overtime');
            if (!otStore.indexNames.contains('vehiclePlate')) {
              otStore.createIndex('vehiclePlate', 'vehiclePlate');
            }
          }
        }
        
        // Create all stores if they don't exist (works for fresh install)
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
        if (!db.objectStoreNames.contains('drivers')) {
          const store = db.createObjectStore('drivers', { keyPath: 'id' });
          store.createIndex('name', 'name');
        }
        if (!db.objectStoreNames.contains('vehicles')) {
          const store = db.createObjectStore('vehicles', { keyPath: 'id' });
          store.createIndex('plate', 'plate');
        }
        if (!db.objectStoreNames.contains('cities')) {
          const store = db.createObjectStore('cities', { keyPath: 'id' });
          store.createIndex('name', 'name');
        }
        if (!db.objectStoreNames.contains('institutions')) {
          const store = db.createObjectStore('institutions', { keyPath: 'id' });
          store.createIndex('cityId', 'cityId');
          store.createIndex('name', 'name');
        }
        if (!db.objectStoreNames.contains('trips')) {
          const store = db.createObjectStore('trips', { keyPath: 'id' });
          store.createIndex('departureDate', 'departureDate');
          store.createIndex('createdAt', 'createdAt');
          store.createIndex('driverName', 'driverName');
          store.createIndex('vehiclePlate', 'vehiclePlate');
        }
        if (!db.objectStoreNames.contains('overtime')) {
          const store = db.createObjectStore('overtime', { keyPath: 'id' });
          store.createIndex('date', 'date');
          store.createIndex('type', 'type');
          store.createIndex('createdAt', 'createdAt');
          store.createIndex('vehiclePlate', 'vehiclePlate');
        }
        if (!db.objectStoreNames.contains('schema_version')) {
          db.createObjectStore('schema_version', { keyPath: 'version' });
        }
        if (!db.objectStoreNames.contains('closed_months')) {
          db.createObjectStore('closed_months', { keyPath: 'monthKey' });
        }
      },
    });
  }
  return dbPromise;
}

// Initialize schema version after DB is ready
export async function initializeSchemaVersion(): Promise<void> {
  const db = await getDB();
  const existing = await db.get('schema_version', DB_VERSION);
  if (!existing) {
    await db.put('schema_version', {
      version: DB_VERSION,
      migratedAt: new Date().toISOString(),
    } as DBSchemaVersion);
  }
}

// Inicializa sementes caso o banco esteja vazio
export async function initializeDatabase(): Promise<void> {
  const db = await getDB();

  // Initialize schema version tracking
  await initializeSchemaVersion();

  // Settings
  const existingSettings = await db.get('settings', 'app_config');
  if (!existingSettings) {
    await db.put('settings', DEFAULT_SETTINGS, 'app_config');
  }

  // Cidades iniciais de referência
  const citiesCount = await db.count('cities');
  if (citiesCount === 0) {
    const defaultCities: City[] = [
      { id: 'city_bv', name: 'Barra Velha', createdAt: Date.now() },
      { id: 'city_joi', name: 'Joinville', createdAt: Date.now() },
      { id: 'city_fln', name: 'Florianópolis', createdAt: Date.now() },
      { id: 'city_bnu', name: 'Blumenau', createdAt: Date.now() },
      { id: 'city_itj', name: 'Itajaí', createdAt: Date.now() },
      { id: 'city_jgs', name: 'Jaraguá do Sul', createdAt: Date.now() },
    ];

    const txC = db.transaction('cities', 'readwrite');
    for (const c of defaultCities) {
      await txC.store.put(c);
    }
    await txC.done;

    // Instituições de saúde comuns
    const defaultInstitutions: Institution[] = [
      // Barra Velha
      { id: 'inst_bv_1', name: 'Pronto Atendimento Municipal (PA 24h)', cityId: 'city_bv', createdAt: Date.now() },
      { id: 'inst_bv_2', name: 'Secretaria Municipal de Saúde', cityId: 'city_bv', createdAt: Date.now() },
      // Joinville
      { id: 'inst_joi_1', name: 'Hospital Municipal São José', cityId: 'city_joi', createdAt: Date.now() },
      { id: 'inst_joi_2', name: 'Hospital Regional Hans Dieter Schmidt', cityId: 'city_joi', createdAt: Date.now() },
      { id: 'inst_joi_3', name: 'Hospital Infantil Dr. Jeser Amarante Faria', cityId: 'city_joi', createdAt: Date.now() },
      { id: 'inst_joi_4', name: 'Maternidade Darcy Vargas', cityId: 'city_joi', createdAt: Date.now() },
      // Florianópolis
      { id: 'inst_fln_1', name: 'CEPON (Oncologia)', cityId: 'city_fln', createdAt: Date.now() },
      { id: 'inst_fln_2', name: 'Hospital Governador Celso Ramos', cityId: 'city_fln', createdAt: Date.now() },
      { id: 'inst_fln_3', name: 'Hospital Infantil Joana de Gusmão', cityId: 'city_fln', createdAt: Date.now() },
      { id: 'inst_fln_4', name: 'Hospital Nereu Ramos', cityId: 'city_fln', createdAt: Date.now() },
      { id: 'inst_fln_5', name: 'Hospital Universitário Polydoro Ernani (HU/UFSC)', cityId: 'city_fln', createdAt: Date.now() },
      // Blumenau
      { id: 'inst_bnu_1', name: 'Hospital Santo Antônio', cityId: 'city_bnu', createdAt: Date.now() },
      { id: 'inst_bnu_2', name: 'Hospital Santa Isabel', cityId: 'city_bnu', createdAt: Date.now() },
      // Itajaí
      { id: 'inst_itj_1', name: 'Hospital e Maternidade Marieta Konder Bornhausen', cityId: 'city_itj', createdAt: Date.now() },
      { id: 'inst_itj_2', name: 'Hospital Infantil Pequeno Anjo', cityId: 'city_itj', createdAt: Date.now() },
      // Jaraguá do Sul
      { id: 'inst_jgs_1', name: 'Hospital São José de Jaraguá', cityId: 'city_jgs', createdAt: Date.now() },
      { id: 'inst_jgs_2', name: 'Hospital Jaraguá', cityId: 'city_jgs', createdAt: Date.now() },
    ];

    const txI = db.transaction('institutions', 'readwrite');
    for (const inst of defaultInstitutions) {
      await txI.store.put(inst);
    }
    await txI.done;
  }

  // Veículos de exemplo para começar
  const vehCount = await db.count('vehicles');
  if (vehCount === 0) {
    const defaultVehicles: Vehicle[] = [
      { id: 'veh_1', plate: 'RLK-3E21', model: 'Renault Master Ambulância', createdAt: Date.now() },
      { id: 'veh_2', plate: 'RDZ-9B44', model: 'Fiat Ducato Van Saúde', createdAt: Date.now() },
      { id: 'veh_3', plate: 'MGB-4512', model: 'Spin Transporte Sanitário', createdAt: Date.now() },
    ];
    const txV = db.transaction('vehicles', 'readwrite');
    for (const v of defaultVehicles) {
      await txV.store.put(v);
    }
    await txV.done;
  }

  // Motoristas de exemplo para começar
  const driversCount = await db.count('drivers');
  if (driversCount === 0) {
    const defaultDrivers: Driver[] = [
      { id: 'drv_1', name: 'Motorista Municipal (Saúde)', createdAt: Date.now() },
    ];
    const txD = db.transaction('drivers', 'readwrite');
    for (const d of defaultDrivers) {
      await txD.store.put(d);
    }
    await txD.done;
  }
}

// SETTINGS
export async function getSettings(): Promise<AppSettings> {
  const db = await getDB();
  const cfg = await db.get('settings', 'app_config');
  return cfg || DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', settings, 'app_config');
}

// MOTORISTAS
export async function getDrivers(): Promise<Driver[]> {
  const db = await getDB();
  const list = await db.getAll('drivers');
  return list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export async function saveDriver(driver: Driver): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('drivers', 'readwrite');
  await tx.store.put(driver);
  await tx.done;
}

export async function deleteDriver(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('drivers', id);
}

// VEÍCULOS
export async function getVehicles(): Promise<Vehicle[]> {
  const db = await getDB();
  const list = await db.getAll('vehicles');
  return list.sort((a, b) => a.plate.localeCompare(b.plate, 'pt-BR'));
}

export async function saveVehicle(vehicle: Vehicle): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('vehicles', 'readwrite');
  await tx.store.put(vehicle);
  await tx.done;
}

export async function deleteVehicle(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('vehicles', id);
}

// CIDADES
export async function getCities(): Promise<City[]> {
  const db = await getDB();
  const list = await db.getAll('cities');
  return list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export async function saveCity(city: City): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('cities', 'readwrite');
  await tx.store.put(city);
  await tx.done;
}

export async function deleteCity(id: string): Promise<void> {
  const db = await getDB();
  // Deleta a cidade e todas as instituições vinculadas a ela
  const tx = db.transaction(['cities', 'institutions'], 'readwrite');
  await tx.objectStore('cities').delete(id);
  const insts = await tx.objectStore('institutions').index('cityId').getAll(id);
  for (const inst of insts) {
    await tx.objectStore('institutions').delete(inst.id);
  }
  await tx.done;
}

// INSTITUIÇÕES
export async function getInstitutions(cityId?: string): Promise<Institution[]> {
  const db = await getDB();
  if (cityId) {
    const list = await db.getAllFromIndex('institutions', 'cityId', cityId);
    return list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }
  const list = await db.getAll('institutions');
  return list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export async function saveInstitution(institution: Institution): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('institutions', 'readwrite');
  await tx.store.put(institution);
  await tx.done;
}

export async function deleteInstitution(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('institutions', id);
}

// VIAGENS
export async function getTrips(): Promise<Trip[]> {
  const db = await getDB();
  const list = await db.getAll('trips');
  // Ordena pelas viagens mais recentes primeiro (data decrescente, depois createdAt)
  return list.sort((a, b) => {
    if (a.departureDate !== b.departureDate) {
      return b.departureDate.localeCompare(a.departureDate);
    }
    return (b.departureTime || '').localeCompare(a.departureTime || '');
  });
}

export async function getTripById(id: string): Promise<Trip | undefined> {
  const db = await getDB();
  return db.get('trips', id);
}

export async function saveTrip(trip: Trip): Promise<void> {
  const db = await getDB();
  await db.put('trips', trip);
}

export async function deleteTrip(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('trips', id);
}

// CONTROLE DE HORAS EXTRAS E BANCO DE HORAS
export async function getOvertimeRecords(): Promise<OvertimeRecord[]> {
  const db = await getDB();
  const list = await db.getAll('overtime');
  return list.sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.createdAt - a.createdAt;
  });
}

export async function saveOvertimeRecord(record: OvertimeRecord): Promise<void> {
  const db = await getDB();
  await db.put('overtime', record);
}

export async function deleteOvertimeRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('overtime', id);
}

// EXPORTAÇÃO E IMPORTAÇÃO TOTAL DE BACKUP COM RETROCOMPATIBILIDADE (v1, v2 e v5)
export interface BackupData {
  version: number;
  appVersion?: string;
  exportedAt: string;
  dbSchemaVersion?: number; // Nova: versão do schema do IndexedDB
  minAppVersion?: string; // Versão mínima do app necessária para restaurar
  settings: AppSettings;
  drivers: Driver[];
  vehicles: Vehicle[];
  cities: City[];
  institutions: Institution[];
  trips: Trip[];
  overtime?: OvertimeRecord[];
}

// Zod Schema para validação rigorosa de backup
const BackupDataSchema = z.object({
  version: z.number().int().positive(),
  appVersion: z.string().optional(),
  exportedAt: z.string().datetime(),
  dbSchemaVersion: z.number().int().positive().optional(),
  minAppVersion: z.string().optional(),
  settings: z.object({
    originCity: z.string(),
    enablePatientAndPurpose: z.boolean(),
    includePatientInReport: z.boolean(),
    googleDriveFolderUrl: z.string(),
    whatsappNumber: z.string(),
    destinationEmail: z.string(),
  }),
  drivers: z.array(z.object({
    id: z.string(),
    name: z.string(),
    createdAt: z.number().optional(),
  })),
  vehicles: z.array(z.object({
    id: z.string(),
    plate: z.string(),
    model: z.string(),
    createdAt: z.number().optional(),
  })),
  cities: z.array(z.object({
    id: z.string(),
    name: z.string(),
    createdAt: z.number().optional(),
  })),
  institutions: z.array(z.object({
    id: z.string(),
    name: z.string(),
    cityId: z.string(),
    createdAt: z.number().optional(),
  })),
  trips: z.array(z.object({
    id: z.string(),
    departureDate: z.string(),
    departureTime: z.string().optional(),
    driverId: z.string().optional(),
    driverName: z.string().optional(),
    vehicleId: z.string().optional(),
    vehiclePlate: z.string().optional(),
    vehicleModel: z.string().optional(),
    initialKm: z.number().nullable().optional(),
    finalKm: z.number().nullable().optional(),
    initialFuel: z.string().optional(),
    finalFuel: z.string().optional(),
    damageCheck: z.object({
      hasDamage: z.boolean(),
      description: z.string().optional(),
      photos: z.array(z.string()).optional(),
    }).optional(),
    patientAttendance: z.object({
      attended: z.boolean(),
      description: z.string().optional(),
      photos: z.array(z.string()).optional(),
    }).optional(),
    extraServices: z.object({
      hasExtraService: z.boolean(),
      description: z.string().optional(),
    }).optional(),
    notes: z.string().optional(),
    patient: z.string().optional(),
    purpose: z.string().optional(),
    duration: z.string().optional(),
    kmDriven: z.number().optional(),
    version: z.string().optional(),
    createdAt: z.number().optional(),
    updatedAt: z.number().optional(),
  })),
  overtime: z.array(z.object({
    id: z.string(),
    date: z.string(),
    type: z.enum(['work', 'break']),
    destination: z.string().optional(),
    vehiclePlate: z.string().optional(),
    vehicleModel: z.string().optional(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    kmDriven: z.number().optional(),
    nightHours: z.number().optional(),
    overtimeHours: z.number().optional(),
    bankHours: z.number().optional(),
    hoursDebited: z.number().optional(),
    reason: z.string().optional(),
    notes: z.string().optional(),
    createdAt: z.number().optional(),
    updatedAt: z.number().optional(),
  })).optional(),
});

const BACKUP_SCHEMA_VERSION = 3;
const MIN_APP_VERSION_FOR_BACKUP = '6.0.0';

export async function exportDatabaseToJSON(): Promise<string> {
  const db = await getDB();
  const settings = (await db.get('settings', 'app_config')) || DEFAULT_SETTINGS;
  const drivers = await db.getAll('drivers');
  const vehicles = await db.getAll('vehicles');
  const cities = await db.getAll('cities');
  const institutions = await db.getAll('institutions');
  const trips = await db.getAll('trips');
  const overtime = await db.getAll('overtime');
  const schemaVersion = await db.get('schema_version', DB_VERSION);

  const backup: BackupData = {
    version: BACKUP_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    minAppVersion: MIN_APP_VERSION_FOR_BACKUP,
    exportedAt: new Date().toISOString(),
    dbSchemaVersion: schemaVersion?.version,
    settings,
    drivers,
    vehicles,
    cities,
    institutions,
    trips,
    overtime,
  };

  return JSON.stringify(backup, null, 2);
}

export async function importDatabaseFromJSON(jsonString: string): Promise<{
  success: boolean;
  message: string;
  count: number;
  migratedFromV1: boolean;
}> {
  try {
    // 1. Parse JSON
    let rawData: unknown;
    try {
      rawData = JSON.parse(jsonString);
    } catch {
      return {
        success: false,
        message: 'Arquivo de backup inválido: JSON malformado.',
        count: 0,
        migratedFromV1: false,
      };
    }

    // 2. Validação rigorosa com Zod
    const parseResult = BackupDataSchema.safeParse(rawData);
    if (!parseResult.success) {
      const errors = parseResult.error.issues.map((e: z.ZodIssue) => `${e.path.join('.')}: ${e.message}`).join('; ');
      return {
        success: false,
        message: `Backup inválido (estrutura): ${errors}`,
        count: 0,
        migratedFromV1: false,
      };
    }

    const data = parseResult.data as BackupData;

    // 3. Verificação de compatibilidade forward (versão futura)
    const backupSchemaVersion = data.version || 1;
    if (backupSchemaVersion > BACKUP_SCHEMA_VERSION) {
      return {
        success: false,
        message: `Backup versão ${backupSchemaVersion} requer app compatível com schema v${backupSchemaVersion}+. Atualize o aplicativo. (App atual: schema v${BACKUP_SCHEMA_VERSION})`,
        count: 0,
        migratedFromV1: false,
      };
    }

    // 4. Verificação de versão mínima do app (se especificada no backup)
    if (data.minAppVersion) {
      const backupMinVersion = data.minAppVersion.split('.').map(Number);
      const currentVersion = APP_VERSION.split('.').map(Number);
      for (let i = 0; i < Math.max(backupMinVersion.length, currentVersion.length); i++) {
        const b = backupMinVersion[i] || 0;
        const c = currentVersion[i] || 0;
        if (c < b) {
          return {
            success: false,
            message: `Backup requer app versão ${data.minAppVersion}+. Versão atual: ${APP_VERSION}. Atualize o aplicativo.`,
            count: 0,
            migratedFromV1: false,
          };
        } else if (c > b) {
          break; // current > min, OK
        }
      }
    }

    if (!data.trips || !Array.isArray(data.trips)) {
      return {
        success: false,
        message: 'Arquivo de backup inválido: dados de viagens ausentes.',
        count: 0,
        migratedFromV1: false,
      };
    }

    const db = await getDB();

    if (data.settings) {
      await db.put('settings', data.settings, 'app_config');
    }

    if (Array.isArray(data.drivers)) {
      const tx = db.transaction('drivers', 'readwrite');
      for (const d of data.drivers) {
        await tx.store.put(d);
      }
      await tx.done;
    }

    if (Array.isArray(data.vehicles)) {
      const tx = db.transaction('vehicles', 'readwrite');
      for (const v of data.vehicles) {
        await tx.store.put(v);
      }
      await tx.done;
    }

    if (Array.isArray(data.cities)) {
      const tx = db.transaction('cities', 'readwrite');
      for (const c of data.cities) {
        await tx.store.put(c);
      }
      await tx.done;
    }

    if (Array.isArray(data.institutions)) {
      const tx = db.transaction('institutions', 'readwrite');
      for (const i of data.institutions) {
        await tx.store.put(i);
      }
      await tx.done;
    }

    // Migração transparente de viagens antigas para a v2
    const txTrips = db.transaction('trips', 'readwrite');
    for (const rawTrip of data.trips) {
      const migratedTrip: Trip = {
        ...rawTrip,
        // Garante vistoria de avarias
        damageCheck: rawTrip.damageCheck || { hasDamage: false, photos: [] },
        // Garante comparecimento de paciente (novo na v2)
        patientAttendance: rawTrip.patientAttendance || {
          attended: true,
          description: '',
          photos: [],
        },
        // Garante serviços extras (novo na v2)
        extraServices: rawTrip.extraServices || {
          hasExtraService: false,
          description: '',
        },
        version: 'v2',
      };
      await txTrips.store.put(migratedTrip);
    }
    await txTrips.done;

    // Restaura registros de horas extras e banco de horas
    if (Array.isArray(data.overtime)) {
      const txOvertime = db.transaction('overtime', 'readwrite');
      for (const ot of data.overtime) {
        await txOvertime.store.put(ot);
      }
      await txOvertime.done;
    }

    // Initialize schema version after import (use backup's version or current)
    const targetSchemaVersion = data.dbSchemaVersion || DB_VERSION;
    await db.put('schema_version', {
      version: targetSchemaVersion,
      migratedAt: new Date().toISOString(),
    } as DBSchemaVersion);

    // Detecta se é backup de versão anterior para mensagem de migração
    const isPreviousVersion = (data.version || 1) < BACKUP_SCHEMA_VERSION;

    const versionNotice = isPreviousVersion
      ? ' (Detectado backup de versão anterior: dados adaptados automaticamente para a v2)'
      : '';

    return {
      success: true,
      message: `Backup restaurado com sucesso! (${data.trips.length} viagens recuperadas)${versionNotice}`,
      count: data.trips.length,
      migratedFromV1: isPreviousVersion,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Erro ao processar arquivo';
    return {
      success: false,
      message: `Falha na importação: ${errorMsg}`,
      count: 0,
      migratedFromV1: false,
    };
  }
}
