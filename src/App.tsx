/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, Suspense, lazy, useMemo } from 'react';
import type { Trip, Driver, Vehicle, City, Institution, AppSettings } from './types';
import {
  initializeDatabase,
  getSettings,
  saveSettings,
  getDrivers,
  getVehicles,
  getCities,
  getInstitutions,
  getTrips,
  saveTrip,
  deleteTrip,
  DEFAULT_SETTINGS,
} from './services/db';
import { Header } from './components/Header';
import { BottomNav, type TabKey } from './components/BottomNav';
import { TripsList } from './components/TripsList';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PWAUpdateToast } from './components/PWAUpdateToast';
import { AppUpdateBanner } from './components/AppUpdateBanner';
import { logger, createComponentLogger } from './utils/logger';

// Logger do App
const appLog = createComponentLogger('App');

// Lazy loading para componentes pesados (code splitting)
const TripForm = lazy(() => import('./components/TripForm').then(m => ({ default: m.TripForm })));
const MonthlyReport = lazy(() => import('./components/MonthlyReport').then(m => ({ default: m.MonthlyReport })));
const Registrations = lazy(() => import('./components/Registrations').then(m => ({ default: m.Registrations })));
const SettingsAndBackup = lazy(() => import('./components/SettingsAndBackup').then(m => ({ default: m.SettingsAndBackup })));
const OvertimeControl = lazy(() => import('./components/OvertimeControl').then(m => ({ default: m.OvertimeControl })));

// Fallback de carregamento leve
const LazyFallback = () => (
  <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
    <div className="bg-white p-6 rounded-2xl shadow-md flex flex-col items-center gap-3">
      <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      <p className="text-sm font-bold text-slate-800">Carregando módulo...</p>
      <span className="text-xs text-slate-500">Carregando recursos necessários</span>
    </div>
  </div>
);

// Componente interno com ErrorBoundary
function AppContent() {
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('trips');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);

  // Handle PWA shortcuts and deep links via URL params
  const handleUrlParams = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const tab = params.get('tab') as TabKey | null;
    
    if (action === 'new-trip') {
      setIsFormOpen(true);
      setEditingTrip(null);
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (tab && ['trips', 'overtime', 'report', 'registrations', 'settings'].includes(tab)) {
      setActiveTab(tab);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Estados locais do banco IndexedDB
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);

  // Carrega todos os dados do banco local
  const loadAllData = useCallback(async () => {
    return appLog.trackAsync('loadAllData', async () => {
      await initializeDatabase();
      const [loadedSettings, loadedDrivers, loadedVehicles, loadedCities, loadedInsts, loadedTrips] =
        await Promise.all([
          getSettings(),
          getDrivers(),
          getVehicles(),
          getCities(),
          getInstitutions(),
          getTrips(),
        ]);

      setSettings(loadedSettings);
      setDrivers(loadedDrivers);
      setVehicles(loadedVehicles);
      setCities(loadedCities);
      setInstitutions(loadedInsts);
      setTrips(loadedTrips);
    });
  }, [appLog]);

  useEffect(() => {
    loadAllData()
      .catch((err) => {
        appLog.error('Erro ao carregar dados iniciais', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
    handleUrlParams();
  }, [loadAllData, handleUrlParams]);

  // Ações de Viagem
  const handleNewTrip = () => {
    appLog.info('Nova viagem iniciada');
    setEditingTrip(null);
    setIsFormOpen(true);
  };

  const handleEditTrip = (trip: Trip) => {
    appLog.info('Editando viagem', { tripId: trip.id });
    setEditingTrip(trip);
    setIsFormOpen(true);
  };

  const handleSaveTrip = async (trip: Trip) => {
    await appLog.trackAsync('saveTrip', async () => {
      await saveTrip(trip);
      await loadAllData();
    }, { tripId: trip.id });
    setIsFormOpen(false);
    setEditingTrip(null);
  };

  const handleDeleteTrip = async (tripId: string) => {
    await appLog.trackAsync('deleteTrip', async () => {
      await deleteTrip(tripId);
      await loadAllData();
    }, { tripId });
  };

  const handleUpdateSettings = async (newSettings: AppSettings) => {
    await appLog.trackAsync('updateSettings', async () => {
      await saveSettings(newSettings);
      setSettings(newSettings);
    });
  };

  const handleClearMonthTrips = async (monthKey: string) => {
    await appLog.trackAsync('clearMonthTrips', async () => {
      const allTrips = await getTrips();
      for (const t of allTrips) {
        if (t.departureDate.includes(monthKey.split('-').reverse().join('/')) || t.departureDate.startsWith(monthKey)) {
          await deleteTrip(t.id);
        }
      }
      await loadAllData();
    }, { monthKey });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl shadow-md flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
          <p className="text-sm font-bold text-slate-800">Carregando Diário de Bordo...</p>
          <span className="text-xs text-slate-500">Acessando memória local</span>
        </div>
      </div>
    );
  }

  // Se o formulário de viagem estiver aberto, renderiza o TripForm em tela cheia com scroll natural
  if (isFormOpen) {
    return (
      <div className="min-h-screen bg-slate-100">
        <Suspense fallback={<LazyFallback />}>
          <TripForm
            initialTrip={editingTrip}
            drivers={drivers}
            vehicles={vehicles}
            cities={cities}
            institutions={institutions}
            settings={settings}
            onSave={handleSaveTrip}
            onCancel={() => {
              setIsFormOpen(false);
              setEditingTrip(null);
            }}
            onRefreshData={loadAllData}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <AppUpdateBanner />
      <Header />

      <main className="flex-1">
        {activeTab === 'trips' && (
          <TripsList
            trips={trips}
            vehicles={vehicles}
            settings={settings}
            onRefreshData={loadAllData}
            onClearMonthTrips={handleClearMonthTrips}
            onNewTrip={handleNewTrip}
            onEditTrip={handleEditTrip}
            onDeleteTrip={handleDeleteTrip}
          />
        )}

        {activeTab === 'overtime' && (
          <Suspense fallback={<LazyFallback />}>
            <OvertimeControl
              vehicles={vehicles}
              cities={cities}
              settings={settings}
              onRefreshData={loadAllData}
            />
          </Suspense>
        )}

        {activeTab === 'report' && (
          <Suspense fallback={<LazyFallback />}>
            <MonthlyReport
              trips={trips}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
            />
          </Suspense>
        )}

        {activeTab === 'registrations' && (
          <Suspense fallback={<LazyFallback />}>
            <Registrations
              drivers={drivers}
              vehicles={vehicles}
              cities={cities}
              institutions={institutions}
              onRefreshData={loadAllData}
            />
          </Suspense>
        )}

        {activeTab === 'settings' && (
          <Suspense fallback={<LazyFallback />}>
            <SettingsAndBackup
              settings={settings}
              trips={trips}
              onUpdateSettings={handleUpdateSettings}
              onRefreshData={loadAllData}
            />
          </Suspense>
        )}
      </main>

      <BottomNav
        currentTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
      <PWAUpdateToast />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary
      onError={(error, errorInfo, correlationId) => {
        logger.error('Erro não capturado no App', { correlationId }, error);
      }}
    >
      <AppContent />
    </ErrorBoundary>
  );
}
