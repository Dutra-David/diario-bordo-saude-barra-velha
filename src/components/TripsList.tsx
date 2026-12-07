import React, { useState, useMemo } from 'react';
import {
  Plus,
  Calendar,
  Clock,
  Car,
  User,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Trash2,
  Search,
  Fuel,
  PackageCheck,
  UserX,
  FileImage,
} from 'lucide-react';
import type { Trip, Vehicle, AppSettings } from '../types';
import { APP_VERSION, APP_VERSION_DATE } from '../types';
import { FleetMaintenanceAlerts } from './FleetMaintenanceAlerts';
import { MonthlyClosingBanner } from './MonthlyClosingBanner';

interface TripsListProps {
  trips: Trip[];
  vehicles: Vehicle[];
  settings: AppSettings;
  onRefreshData: () => Promise<void>;
  onClearMonthTrips: (monthKey: string) => Promise<void>;
  onNewTrip: () => void;
  onEditTrip: (trip: Trip) => void;
  onDeleteTrip: (tripId: string) => void;
}

export const TripsList: React.FC<TripsListProps> = ({
  trips,
  vehicles,
  settings,
  onRefreshData,
  onClearMonthTrips,
  onNewTrip,
  onEditTrip,
  onDeleteTrip,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTrips = useMemo(() => {
    if (!searchTerm.trim()) return trips;
    const term = searchTerm.toLowerCase();
    return trips.filter((t) => {
      const matchDate = (t.departureDate || '').toLowerCase().includes(term);
      const matchDriver = (t.driverName || '').toLowerCase().includes(term);
      const matchVehicle = (t.vehiclePlate || '').toLowerCase().includes(term) || (t.vehicleModel || '').toLowerCase().includes(term);
      const matchStops = t.stops?.some(
        (s) => s.cityName.toLowerCase().includes(term) || s.institutionName.toLowerCase().includes(term)
      );
      const matchObs = (t.notes || '').toLowerCase().includes(term);
      const matchExtras = (t.extraServices?.description || '').toLowerCase().includes(term);
      const matchAttendance = (t.patientAttendance?.description || '').toLowerCase().includes(term);
      return matchDate || matchDriver || matchVehicle || matchStops || matchObs || matchExtras || matchAttendance;
    });
  }, [trips, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-100 pb-28 pt-2">
      <div className="max-w-md mx-auto px-3 space-y-3">
        {/* Banner de Fechamento de Mês Pendente */}
        <MonthlyClosingBanner
          trips={trips}
          settings={settings}
          onRefreshData={onRefreshData}
          onClearMonthTrips={onClearMonthTrips}
        />

        {/* Cartão de Ação Rápida no Topo */}
        <div className="bg-gradient-to-r from-blue-900 to-blue-800 text-white p-4 rounded-2xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs uppercase tracking-wider text-blue-200 font-semibold">
                  Diário de Bordo Digital
                </p>
                <span className="bg-amber-400 text-blue-950 font-black text-[10px] px-1.5 py-0.5 rounded-md leading-none shadow-xs">
                  {APP_VERSION}
                </span>
                <span className="text-[10px] text-blue-200 font-medium">
                  {APP_VERSION_DATE}
                </span>
              </div>
              <h2 className="text-xl font-black tracking-tight">Registro de Viagens</h2>
            </div>
            <span className="text-xs bg-blue-700/80 px-2.5 py-1 rounded-full font-bold text-amber-300">
              {trips.length} {trips.length === 1 ? 'viagem' : 'viagens'}
            </span>
          </div>

          <button
            type="button"
            onClick={onNewTrip}
            className="mt-3 w-full h-13 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-black text-base flex items-center justify-center gap-2 shadow-lg transition active:scale-98"
          >
            <Plus className="w-6 h-6 stroke-[3]" />
            <span>+ REGISTRAR NOVA VIAGEM</span>
          </button>
        </div>

        {/* Campo de Busca Rápida */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="Buscar por data, cidade, hospital, motorista..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-12 pl-10 pr-4 text-sm bg-white border border-slate-300 rounded-xl shadow-2xs focus:border-blue-700 focus:outline-hidden"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-3.5 text-xs text-slate-400 font-bold hover:text-slate-600"
            >
              Limpar
            </button>
          )}
        </div>

        {/* Alertas de Manutenção da Frota */}
        <FleetMaintenanceAlerts vehicles={vehicles} trips={trips} />

        {/* Lista de Viagens */}
        {filteredTrips.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 space-y-3">
            <div className="w-14 h-14 bg-blue-50 text-blue-800 rounded-2xl flex items-center justify-center mx-auto">
              <Calendar className="w-7 h-7" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">
              {searchTerm ? 'Nenhuma viagem encontrada' : 'Nenhuma viagem registrada'}
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              {searchTerm
                ? 'Tente buscar com outros termos ou limpe a busca.'
                : 'Toque no botão verde acima para registrar o diário de bordo do dia de trabalho.'}
            </p>
          </div>
        ) : (
          <div role="list" className="space-y-3" aria-label="Lista de viagens registradas">
            {filteredTrips.map((trip) => {
              const kmRodados =
                trip.kmDriven !== undefined && trip.kmDriven !== null
                  ? trip.kmDriven
                  : trip.finalKm !== null && trip.initialKm !== null
                  ? Math.max(0, trip.finalKm - trip.initialKm)
                  : null;

              const isMissedPatient = trip.patientAttendance && !trip.patientAttendance.attended;
              const hasExtras = trip.extraServices?.hasExtraService;

              return (
                <div
                  key={trip.id}
                  className="bg-white rounded-2xl p-3.5 shadow-2xs border border-slate-200 space-y-2.5 transition active:bg-slate-50"
                >
                  {/* Linha superior: Data + Status da Avaria */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-700"></span>
                      <span className="font-black text-slate-900 text-base">
                        {trip.departureDate || 'Data não inf.'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {trip.damageCheck?.hasDamage ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-extrabold text-[11px] border border-amber-300">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                          Avaria ({trip.damageCheck.photos?.length || 0})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold text-[11px] border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Sem avarias
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Badges de Novidades v2 (Paciente Ausente / Serviços Extras) */}
                  {(isMissedPatient || hasExtras) && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {isMissedPatient && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 text-red-900 font-extrabold text-[11px] border border-red-300">
                          <UserX className="w-3.5 h-3.5 text-red-700" />
                          <span>Paciente Ausente</span>
                          {trip.patientAttendance?.photos?.length ? (
                            <span className="flex items-center gap-0.5 text-[10px] text-red-800">
                              • <FileImage className="w-3 h-3" /> {trip.patientAttendance.photos.length}
                            </span>
                          ) : null}
                        </span>
                      )}

                      {hasExtras && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-100 text-blue-900 font-bold text-[11px] border border-blue-300">
                          <PackageCheck className="w-3.5 h-3.5 text-blue-800" />
                          <span>Serviço Extra</span>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Motorista e Veículo */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <User className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="truncate font-semibold">{trip.driverName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Car className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="truncate font-mono font-bold">{trip.vehiclePlate}</span>
                    </div>
                  </div>

                  {/* Horários e KM */}
                  <div className="bg-slate-50 rounded-xl p-2.5 grid grid-cols-3 gap-1 text-center border border-slate-100">
                    <div>
                      <span className="block text-[10px] text-slate-500 font-semibold uppercase">Saída</span>
                      <span className="font-bold text-xs text-slate-800 font-mono">
                        {trip.departureTime || '--:--'}
                      </span>
                      <span className="block text-[10px] text-slate-500">
                        {trip.initialKm !== null ? `${trip.initialKm} km` : '-'}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] text-slate-500 font-semibold uppercase">Retorno</span>
                      <span className="font-bold text-xs text-slate-800 font-mono">
                        {trip.returnTime || '--:--'}
                      </span>
                      <span className="block text-[10px] text-slate-500">
                        {trip.finalKm !== null ? `${trip.finalKm} km` : '-'}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[10px] text-slate-500 font-semibold uppercase">Rodados</span>
                      <span className="font-extrabold text-xs text-blue-900">
                        {kmRodados !== null ? `${kmRodados} km` : '-'}
                      </span>
                      <span className="block text-[10px] text-slate-500">
                        Tanque: {trip.finalFuel || '-'}
                      </span>
                    </div>
                  </div>

                  {/* Paradas (Cidades e Hospitais) */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-600 uppercase flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-red-500" />
                      <span>{trip.originCity || 'Barra Velha'} ➔ Paradas ({trip.stops?.length || 0}):</span>
                    </span>
                    <div className="space-y-1 pl-2 border-l-2 border-blue-200">
                      {trip.stops?.map((stop, sIdx) => (
                        <div key={stop.id || sIdx} className="text-xs text-slate-700 leading-tight">
                          <span className="font-bold text-slate-900">{stop.cityName}:</span>{' '}
                          <span>{stop.institutionName}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Ações: Editar e Excluir com Confirmação */}
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Deseja realmente excluir o registro da viagem de ${trip.departureDate}?`)) {
                          onDeleteTrip(trip.id);
                        }
                      }}
                      className="p-2 text-slate-400 hover:text-red-600 active:bg-red-50 rounded-lg transition"
                      title="Excluir viagem"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditTrip(trip)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-900 font-bold text-xs rounded-lg active:bg-blue-100 transition"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
