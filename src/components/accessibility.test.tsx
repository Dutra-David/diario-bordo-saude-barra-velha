import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';

// Import components to test
import { Header } from '../components/Header';
import { BottomNav } from '../components/BottomNav';
import { TripsList } from '../components/TripsList';
import { MonthlyReport } from '../components/MonthlyReport';
import { SettingsAndBackup } from '../components/SettingsAndBackup';
import { TripForm } from '../components/TripForm';
import { Registrations } from '../components/Registrations';
import { OvertimeControl } from '../components/OvertimeControl';
import { PdfViewerModal } from '../components/PdfViewerModal';
import { ExportChoiceModal } from '../components/ExportChoiceModal';

describe('Accessibility Tests (WCAG 2.1 AA) - Functional', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Header Component', () => {
    it('should have proper heading hierarchy', () => {
      render(<TestWrapper><Header /></TestWrapper>);
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toBeInTheDocument();
    });

    it('should have accessible logo/branding', () => {
      render(<TestWrapper><Header /></TestWrapper>);
      const brand = screen.getByText(/Diário de Bordo/i);
      expect(brand).toBeInTheDocument();
    });
  });

  describe('BottomNav Component', () => {
    it('should have proper navigation role', () => {
      render(
        <TestWrapper>
          <BottomNav currentTab="trips" onSelectTab={vi.fn()} />
        </TestWrapper>
      );
      const nav = screen.getByRole('navigation');
      expect(nav).toBeInTheDocument();
    });

    it('should indicate current tab with aria-current', () => {
      render(
        <TestWrapper>
          <BottomNav currentTab="trips" onSelectTab={vi.fn()} />
        </TestWrapper>
      );
      const currentTab = screen.getByRole('button', { name: /viagens/i });
      expect(currentTab).toHaveAttribute('aria-current', 'page');
    });

    it('should have accessible labels for all tabs', () => {
      render(
        <TestWrapper>
          <BottomNav currentTab="trips" onSelectTab={vi.fn()} />
        </TestWrapper>
      );
      expect(screen.getByRole('button', { name: /viagens/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /horas extras/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /relatório/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /cadastros/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /ajustes/i })).toBeInTheDocument();
    });
  });

  describe('TripsList Component', () => {
    it('should have proper list semantics', () => {
      render(
        <TestWrapper>
          <TripsList
            trips={mockTrips}
            onNewTrip={vi.fn()}
            onEditTrip={vi.fn()}
            onDeleteTrip={vi.fn()}
          />
        </TestWrapper>
      );
      const list = screen.getByRole('list');
      expect(list).toBeInTheDocument();
    });

    it('should have accessible action buttons', () => {
      render(
        <TestWrapper>
          <TripsList
            trips={mockTrips}
            onNewTrip={vi.fn()}
            onEditTrip={vi.fn()}
            onDeleteTrip={vi.fn()}
          />
        </TestWrapper>
      );
      expect(screen.getByRole('button', { name: /nova viagem/i })).toBeInTheDocument();
    });
  });

  describe('MonthlyReport Component', () => {
    it('should have accessible form controls', () => {
      render(
        <TestWrapper>
          <MonthlyReport
            trips={mockTrips}
            settings={mockSettings}
            onUpdateSettings={vi.fn().mockResolvedValue(undefined)}
          />
        </TestWrapper>
      );
      expect(screen.getByRole('combobox')).toBeInTheDocument();
      expect(screen.getByRole('checkbox')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /gerar e abrir pdf/i })).toBeInTheDocument();
    });

    it('should have accessible metrics display', () => {
      render(
        <TestWrapper>
          <MonthlyReport
            trips={mockTrips}
            settings={mockSettings}
            onUpdateSettings={vi.fn().mockResolvedValue(undefined)}
          />
        </TestWrapper>
      );
      expect(screen.getByText(/viagens/i)).toBeInTheDocument();
      expect(screen.getByText(/km total/i)).toBeInTheDocument();
      expect(screen.getByText(/avarias/i)).toBeInTheDocument();
      expect(screen.getByText(/ausentes/i)).toBeInTheDocument();
    });
  });

  describe('SettingsAndBackup Component', () => {
    it('should have accessible form inputs', () => {
      render(
        <TestWrapper>
          <SettingsAndBackup
            settings={mockSettings}
            trips={mockTrips}
            onUpdateSettings={vi.fn().mockResolvedValue(undefined)}
            onRefreshData={vi.fn().mockResolvedValue(undefined)}
          />
        </TestWrapper>
      );
      expect(screen.getByLabelText(/cidade de origem/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/pasta do google drive/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/whatsapp/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    });
  });

  describe('TripForm Component', () => {
    it('should have proper form labels', () => {
      render(
        <TestWrapper>
          <TripForm
            initialTrip={null}
            drivers={mockDrivers}
            vehicles={mockVehicles}
            cities={mockCities}
            institutions={mockInstitutions}
            settings={mockSettings}
            onSave={vi.fn().mockResolvedValue(undefined)}
            onCancel={vi.fn()}
            onRefreshData={vi.fn().mockResolvedValue(undefined)}
          />
        </TestWrapper>
      );
      expect(screen.getByLabelText(/data sa[ií]da/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/hora sa[ií]da/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/motorista/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/ve[ií]culo/i)).toBeInTheDocument();
    });

    it('should have required field indicators', () => {
      render(
        <TestWrapper>
          <TripForm
            initialTrip={null}
            drivers={mockDrivers}
            vehicles={mockVehicles}
            cities={mockCities}
            institutions={mockInstitutions}
            settings={mockSettings}
            onSave={vi.fn().mockResolvedValue(undefined)}
            onCancel={vi.fn()}
            onRefreshData={vi.fn().mockResolvedValue(undefined)}
          />
        </TestWrapper>
      );
      // Check for required field indicators (asterisk or aria-required)
      const requiredFields = screen.getAllByText('*');
      expect(requiredFields.length).toBeGreaterThan(0);
    });
  });

  describe('Registrations Component', () => {
    it('should have accessible tabs', () => {
      render(
        <TestWrapper>
          <Registrations
            drivers={mockDrivers}
            vehicles={mockVehicles}
            cities={mockCities}
            institutions={mockInstitutions}
            onRefreshData={vi.fn().mockResolvedValue(undefined)}
          />
        </TestWrapper>
      );
      expect(screen.getByRole('tablist')).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /motoristas/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /ve[ií]culos/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /cidades/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /institui[cç][aã]oes/i })).toBeInTheDocument();
    });
  });

  describe('OvertimeControl Component', () => {
    it('should have accessible form controls', () => {
      render(
        <TestWrapper>
          <OvertimeControl
            vehicles={mockVehicles}
            cities={mockCities}
            settings={mockSettings}
            onRefreshData={vi.fn().mockResolvedValue(undefined)}
          />
        </TestWrapper>
      );
      expect(screen.getByLabelText(/data/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/destino/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/ve[ií]culo/i)).toBeInTheDocument();
    });
  });

  describe('PdfViewerModal Component', () => {
    it('should have proper modal semantics', () => {
      render(
        <TestWrapper>
          <PdfViewerModal
            isOpen={true}
            blob={mockBlob}
            filename="test.pdf"
            title="Relatório"
            onClose={vi.fn()}
          />
        </TestWrapper>
      );
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /fechar/i })).toBeInTheDocument();
    });
  });

  describe('ExportChoiceModal Component', () => {
    it('should have proper modal semantics', () => {
      render(
        <TestWrapper>
          <ExportChoiceModal
            isOpen={true}
            blob={mockBlob}
            type="pdf"
            title="PDF Gerado"
            filename="test.pdf"
            settings={mockSettings}
            summaryText="Resumo"
            onUpdateSettings={vi.fn().mockResolvedValue(undefined)}
            onClose={vi.fn()}
          />
        </TestWrapper>
      );
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /fechar/i })).toBeInTheDocument();
    });
  });

  describe('Global Accessibility', () => {
    it('should have skip link for keyboard navigation', () => {
      render(
        <TestWrapper>
          <Header />
          <main><TripsList trips={[]} onNewTrip={vi.fn()} onEditTrip={vi.fn()} onDeleteTrip={vi.fn()} /></main>
          <BottomNav currentTab="trips" onSelectTab={vi.fn()} />
        </TestWrapper>
      );
      // Skip link should be first focusable element
      const skipLink = screen.getByText(/pular para o conte[uú]do/i);
      expect(skipLink).toBeInTheDocument();
    });

    it('should have proper language attribute', () => {
      render(
        <TestWrapper>
          <Header />
        </TestWrapper>
      );
      expect(document.documentElement).toHaveAttribute('lang', 'pt-BR');
    });

    it('should have proper viewport meta tag', () => {
      render(<TestWrapper><Header /></TestWrapper>);
      const viewport = document.querySelector('meta[name="viewport"]');
      expect(viewport).toBeInTheDocument();
      expect(viewport).toHaveAttribute('content', expect.stringContaining('width=device-width'));
    });
  });
});

// Wrapper component for testing
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>
    {children}
  </BrowserRouter>
);

// Mock data
const mockTrips = [
  {
    id: '1',
    departureDate: '2024-01-15',
    departureTime: '08:00',
    returnTime: '12:00',
    driverName: 'João Silva',
    vehiclePlate: 'ABC-1234',
    vehicleModel: 'Fiat Uno',
    initialKm: 10000,
    finalKm: 10150,
    kmDriven: 150,
    initialFuel: 'Cheio',
    finalFuel: '1/2',
    stops: [{ cityName: 'Joinville', institutionName: 'Hospital Regional' }],
    damageCheck: { hasDamage: false, description: '', photos: [] },
    patientAttendance: { attended: true, description: '', photos: [] },
    extraServices: { hasExtraService: false, description: '' },
    notes: 'Viagem normal',
  },
];

const mockDrivers = [
  { id: '1', name: 'João Silva', createdAt: Date.now() },
  { id: '2', name: 'Maria Santos', createdAt: Date.now() },
];

const mockVehicles = [
  { id: '1', plate: 'ABC-1234', model: 'Fiat Uno', createdAt: Date.now() },
  { id: '2', plate: 'XYZ-9876', model: 'VW Gol', createdAt: Date.now() },
];

const mockCities = [
  { id: '1', name: 'Barra Velha', createdAt: Date.now() },
  { id: '2', name: 'Joinville', createdAt: Date.now() },
];

const mockInstitutions = [
  { id: '1', name: 'Hospital Regional', cityId: '2', createdAt: Date.now() },
];

const mockSettings = {
  originCity: 'Barra Velha',
  enablePatientAndPurpose: false,
  includePatientInReport: false,
  googleDriveFolderUrl: '',
  whatsappNumber: '',
  destinationEmail: '',
};

const mockOvertimeRecords = [
  { id: '1', date: '2024-01-15', type: 'work' as const, destination: 'Hospital', vehiclePlate: 'ABC-1234', vehicleModel: 'Uno', startTime: '08:00', endTime: '18:00', kmDriven: 100, nightHours: 2, overtimeHours: 4, bankHours: 4, notes: '' },
];

const mockBlob = new Blob(['mock pdf'], { type: 'application/pdf' });