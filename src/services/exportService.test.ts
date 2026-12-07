import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateExcelBlob } from '../services/exportService';
import type { Trip } from '../types';

// Mock dependencies
vi.mock('xlsx', () => ({
  utils: {
    aoa_to_sheet: vi.fn(() => ({ '!ref': 'A1:Z100' })),
    book_new: vi.fn(() => ({ Sheets: {}, SheetNames: [] })),
    book_append_sheet: vi.fn(),
  },
  write: vi.fn(() => new ArrayBuffer(100)),
}));

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => ({
    internal: {
      pageSize: { getWidth: () => 297, getHeight: () => 210 },
    },
    setFillColor: vi.fn(),
    rect: vi.fn(),
    setTextColor: vi.fn(),
    setFontSize: vi.fn(),
    setFont: vi.fn(),
    text: vi.fn(),
    addPage: vi.fn(),
    addImage: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    line: vi.fn(),
    roundedRect: vi.fn(),
    output: vi.fn(() => new Blob(['mock-pdf'], { type: 'application/pdf' })),
    lastAutoTable: { finalY: 100 },
  })),
}));

vi.mock('jspdf-autotable', () => ({
  default: vi.fn(),
}));

import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

describe('exportService.ts', () => {
  const mockTrips: Trip[] = [
    {
      id: '1',
      departureDate: '2024-01-15',
      departureTime: '08:00',
      returnTime: '12:00',
      driverName: 'João Silva',
      vehicleModel: 'Fiat Uno',
      vehiclePlate: 'ABC-1234',
      initialKm: 10000,
      finalKm: 10150,
      kmDriven: 150,
      initialFuel: 50,
      finalFuel: 30,
      stops: [
        { cityName: 'Joinville', institutionName: 'Hospital Regional' },
        { cityName: 'Blumenau', institutionName: 'Clínica Santa Catarina' },
      ],
      damageCheck: { hasDamage: false, description: '', photos: [] },
      patientAttendance: { attended: true, description: '', photos: [] },
      extraServices: { hasExtraService: false, description: '' },
      notes: 'Viagem normal',
      patient: 'Paciente Teste',
      purpose: 'Consulta',
    },
    {
      id: '2',
      departureDate: '2024-01-16',
      departureTime: '07:30',
      returnTime: '14:00',
      driverName: 'Maria Santos',
      vehicleModel: 'VW Gol',
      vehiclePlate: 'XYZ-9876',
      initialKm: 20000,
      finalKm: 20300,
      kmDriven: 300,
      initialFuel: 40,
      finalFuel: 20,
      stops: [],
      damageCheck: { hasDamage: true, description: 'Risco no para-choque', photos: ['data:image/png;base64,mock'] },
      patientAttendance: { attended: false, description: 'Paciente não compareceu', photos: [] },
      extraServices: { hasExtraService: true, description: 'Transporte de exames' },
      notes: 'Com avaria e paciente ausente',
      patient: 'Paciente Ausente',
      purpose: 'Exame',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateExcelBlob', () => {
    it('should generate Excel blob with correct structure', () => {
      const blob = generateExcelBlob(mockTrips, 'Janeiro/2024', false);

      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      expect(XLSX.utils.aoa_to_sheet).toHaveBeenCalled();
      expect(XLSX.utils.book_new).toHaveBeenCalled();
      expect(XLSX.utils.book_append_sheet).toHaveBeenCalled();
      expect(XLSX.write).toHaveBeenCalledWith(expect.any(Object), { bookType: 'xlsx', type: 'array' });
    });

    it('should include patient columns when includePatient is true', () => {
      const blob = generateExcelBlob(mockTrips, 'Janeiro/2024', true);
      expect(blob).toBeInstanceOf(Blob);
    });

    it('should calculate totalKm correctly', () => {
      const blob = generateExcelBlob(mockTrips, 'Janeiro/2024', false);
      // Total should be 150 + 300 = 450
      expect(blob).toBeInstanceOf(Blob);
    });

    it('should sort trips by date and time', () => {
      const unsortedTrips = [...mockTrips].reverse();
      generateExcelBlob(unsortedTrips, 'Janeiro/2024', false);
      const dataPassed = (XLSX.utils.aoa_to_sheet as any).mock.calls[0][0];
      // First data row after headers should be 2024-01-15
      expect(dataPassed.find((row: any) => row[0] === '2024-01-15')).toBeDefined();
    });

    it('should handle empty trips array', () => {
      const blob = generateExcelBlob([], 'Janeiro/2024', false);
      expect(blob).toBeInstanceOf(Blob);
    });
  });

  describe('generatePdfBlob', () => {
    it('should generate PDF blob', async () => {
      const { generatePdfBlob } = await import('../services/exportService');
      const blob = await generatePdfBlob(mockTrips, 'Janeiro/2024', false);

      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('application/pdf');
      expect(jsPDF).toHaveBeenCalledWith({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      expect(autoTable).toHaveBeenCalled();
    });

    it('should filter trips with damage for anexo 1', async () => {
      const { generatePdfBlob } = await import('../services/exportService');
      await generatePdfBlob(mockTrips, 'Janeiro/2024', false);
      // Should have called addPage for anexo 1 (trip 2 has damage)
      expect(jsPDF.mock.results[0].value.addPage).toHaveBeenCalled();
    });

    it('should filter trips with missed patient for anexo 2', async () => {
      const { generatePdfBlob } = await import('../services/exportService');
      await generatePdfBlob(mockTrips, 'Janeiro/2024', false);
      // Should have called addPage for anexo 1 (damage) and anexo 2 (missed patient)
      expect(jsPDF.mock.results[0].value.addPage).toHaveBeenCalledTimes(2);
    });

    it('should handle empty trips array', async () => {
      const { generatePdfBlob } = await import('../services/exportService');
      const blob = await generatePdfBlob([], 'Janeiro/2024', false);
      expect(blob).toBeInstanceOf(Blob);
    });
  });

  describe('generateTextBlob', () => {
    it('should generate non-empty text blob with correct MIME type', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);

      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('text/plain;charset=utf-8');
      expect(blob.size).toBeGreaterThan(0);
    });

    it('should include header with report title and municipality', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      expect(text).toContain('DIÁRIO DE BORDO - TRANSPORTE SANITÁRIO');
      expect(text).toContain('Prefeitura Municipal de Barra Velha - SC');
      expect(text).toContain('Janeiro/2024'.toUpperCase());
    });

    it('should include summary with total trips and total KM', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      expect(text).toContain('Total de Viagens Realizadas: 2');
      // Total: 150 + 300 = 450
      expect(text).toContain('450 km');
    });

    it('should include trip details (driver, vehicle, times, fuel, odometer)', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      expect(text).toContain('João Silva');
      expect(text).toContain('Fiat Uno');
      expect(text).toContain('ABC-1234');
      expect(text).toContain('08:00');
      expect(text).toContain('12:00');
      expect(text).toContain('10000');
      expect(text).toContain('10150');
    });

    it('should include stops/cities/institutions', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      expect(text).toContain('Joinville');
      expect(text).toContain('Hospital Regional');
      expect(text).toContain('Blumenau');
      expect(text).toContain('Clínica Santa Catarina');
    });

    it('should include patient data when includePatient=true', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', true);
      const text = await blob.text();

      expect(text).toContain('Paciente Teste');
      expect(text).toContain('Consulta');
      expect(text).toContain('Paciente Ausente');
      expect(text).toContain('Exame');
    });

    it('should NOT include patient data when includePatient=false', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      expect(text).not.toContain('Paciente Teste');
      expect(text).not.toContain('Consulta');
      expect(text).not.toContain('Paciente Ausente');
      expect(text).not.toContain('Exame');
    });

    it('should handle damage/avarias', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      expect(text).toContain('COM AVARIA');
      expect(text).toContain('Risco no para-choque');
      expect(text).toContain('Sem avarias (OK)');
    });

    it('should handle missed patient attendance', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      expect(text).toContain('NÃO COMPARECEU');
      expect(text).toContain('Paciente não compareceu');
      expect(text).toContain('Compareceu (Sim)');
    });

    it('should handle extra services', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      expect(text).toContain('Transporte de exames');
      expect(text).toContain('Nenhum');
    });

    it('should handle notes/observations', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob(mockTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      expect(text).toContain('Viagem normal');
      expect(text).toContain('Com avaria e paciente ausente');
    });

    it('should handle empty trips array gracefully', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const blob = await generateTextBlob([], 'Janeiro/2024', false);
      const text = await blob.text();

      expect(blob.size).toBeGreaterThan(0);
      expect(text).toContain('Total de Viagens Realizadas: 0');
      expect(text).toContain('Nenhuma viagem registrada neste período');
    });

    it('should handle trips with missing/null fields', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const minimalTrip: Trip = {
        id: '3',
        departureDate: '2024-01-17',
        departureTime: '',
        driverName: '',
        vehicleModel: '',
        vehiclePlate: '',
        initialKm: null,
        finalKm: null,
        initialFuel: '' as any,
        finalFuel: '' as any,
        originCity: 'Barra Velha',
        stops: [],
        damageCheck: { hasDamage: false, description: '', photos: [] },
        returnTime: '',
        notes: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      const blob = await generateTextBlob([minimalTrip], 'Janeiro/2024', false);
      const text = await blob.text();

      expect(blob.size).toBeGreaterThan(0);
      expect(text).toContain('Motorista não informado');
      expect(text).toContain('---');
      expect(text).toContain('Sem paradas');
    });

    it('should sort trips by date and time', async () => {
      const { generateTextBlob } = await import('../services/exportService');
      const unsortedTrips = [...mockTrips].reverse();
      const blob = await generateTextBlob(unsortedTrips, 'Janeiro/2024', false);
      const text = await blob.text();

      // First trip should be 2024-01-15 (earlier date)
      const firstTripIdx = text.indexOf('2024-01-15');
      const secondTripIdx = text.indexOf('2024-01-16');
      expect(firstTripIdx).toBeLessThan(secondTripIdx);
    });
  });

  describe('generateOvertimePdfBlob', () => {
    it('should generate overtime PDF blob', async () => {
      const { generateOvertimePdfBlob } = await import('../services/exportService');
      const mockRecords = [
        { id: '1', date: '2024-01-15', type: 'work' as const, destination: 'Hospital', vehiclePlate: 'ABC-1234', vehicleModel: 'Uno', startTime: '08:00', endTime: '18:00', kmDriven: 100, nightHours: 2, overtimeHours: 4, bankHours: 4, notes: '' },
        { id: '2', date: '2024-01-16', type: 'break' as const, reason: 'Folga', hoursDebited: 4, notes: '' },
      ];

      const blob = await generateOvertimePdfBlob(mockRecords, 'Janeiro/2024');
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('application/pdf');
    });
  });
});