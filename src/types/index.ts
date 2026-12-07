export const APP_VERSION = '1.15.16';
export const APP_VERSION_DATE = '2026-03-31';

export type FuelLevel = 'Vazio' | '1/4' | '1/2' | '3/4' | 'Cheio';

export const FUEL_LEVELS: FuelLevel[] = ['Vazio', '1/4', '1/2', '3/4', 'Cheio'];

export interface Driver {
  id: string;
  name: string;
  createdAt: number;
  signatureDataUrl?: string;
  pinCode?: string;
  preferredVehicleId?: string;
}

export interface Vehicle {
  id: string;
  plate: string;
  model: string;
  lastServiceKm?: number;
  serviceIntervalKm?: number;
  createdAt: number;
}

export interface City {
  id: string;
  name: string;
  createdAt: number;
}

export interface Institution {
  id: string;
  name: string;
  cityId: string;
  createdAt: number;
}

export interface Stop {
  id: string;
  cityId: string;
  cityName: string;
  institutionId: string;
  institutionName: string;
}

export interface TripDamage {
  hasDamage: boolean;
  description?: string;
  photos: string[]; // Base64 data URLs
}

export interface PatientAttendance {
  attended: boolean; // Padrão: true (Sim, compareceu no ponto)
  description?: string; // Motivo / justificativa da ausência
  photos?: string[]; // Fotos tiradas no local (câmera ou galeria)
}

export interface ExtraServices {
  hasExtraService: boolean; // Padrão: false (Sem serviço extra)
  description?: string; // Ex: Retirada de remédio no HU, cadeira de rodas, etc.
}

export interface Trip {
  id: string;
  // 1. Saída (NUNCA auto-preenchidas)
  departureDate: string; // Ex: '29/09/2026' ou '2026-09-29'
  departureTime: string; // Ex: '06:30'
  driverId: string;
  driverName: string;
  vehicleId: string;
  vehiclePlate: string;
  vehicleModel: string;
  initialKm: number | null;
  initialFuel: FuelLevel;
  originCity: string; // Padrão: Barra Velha

  // 2. Vistoria de avarias
  damageCheck: TripDamage;

  // 3. Paradas (1 ou mais)
  stops: Stop[];

  // 4. Comparecimento do Paciente no ponto determinado (v2)
  patientAttendance?: PatientAttendance;

  // 5. Serviços Extras (v2)
  extraServices?: ExtraServices;

  // 6. Retorno a Barra Velha
  returnTime: string; // Ex: '17:45'
  finalKm: number | null;
  finalFuel: FuelLevel;
  notes: string;

  // Campos opcionais (podem ficar em branco)
  patient?: string;
  purpose?: string;
  consumption?: string;
  duration?: string;
  kmDriven?: number | null;

  version?: string; // 'v1' | 'v2'
  driverSignatureDataUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  originCity: string;
  enablePatientAndPurpose: boolean; // LGPD desligado por padrão
  includePatientInReport: boolean; // Desligado por padrão
  googleDriveFolderUrl?: string; // Link da pasta do Google Drive configurada pelo motorista
  whatsappNumber?: string; // Número de WhatsApp da Chefia/Coordenação (ex: 47999998888)
  destinationEmail?: string; // E-mail da Coordenação/Secretaria para envio de relatórios
}

export type OvertimeRecordType = 'work' | 'time_off';

export interface OvertimeRecord {
  id: string;
  type: OvertimeRecordType; // 'work' = trabalho/viagem com horas extras/banco; 'time_off' = folga tirada do banco
  date: string; // Ex: '2026-10-15' ou '15/10/2026'

  // Campos de trabalho / viagem ('work')
  destination?: string; // Para onde foi a viagem ou descrição do serviço
  vehicleId?: string; // ID do carro selecionado dos cadastros
  vehiclePlate?: string; // Placa do carro
  vehicleModel?: string; // Modelo do carro
  initialKm?: number | null; // KM Inicial
  finalKm?: number | null; // KM Final
  kmDriven?: number | null; // KM Rodado
  startTime?: string; // Hora de entrada (ex: '07:00')
  endTime?: string; // Hora de saída (ex: '19:30')
  totalHoursWorked?: string; // Duração total calculada (ex: '12h 30m')
  nightHours?: number; // Horas noturnas (ex: 1, 2, 3...)
  overtimeHours?: number; // Horas extras a receber (ex: 2.5)
  bankHours?: number; // Horas para o banco de horas (+)

  // Campos de folga / retirada ('time_off')
  hoursDebited?: number; // Horas tiradas de folga (-)
  reason?: string; // Motivo da folga (ex: 'Folga compensatória')

  notes?: string; // Observações gerais
  createdAt: number;
  updatedAt: number;
}
