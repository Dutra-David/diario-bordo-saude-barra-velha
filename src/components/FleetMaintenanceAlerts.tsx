import React from 'react';
import { Wrench, AlertTriangle, CheckCircle2, Car } from 'lucide-react';
import type { Vehicle, Trip } from '../types';

interface FleetMaintenanceAlertsProps {
  vehicles: Vehicle[];
  trips: Trip[];
}

interface VehicleMaintenanceStatus {
  vehicle: Vehicle;
  currentKm: number;
  lastServiceKm: number;
  intervalKm: number;
  kmUntilNextService: number;
  status: 'ok' | 'warning' | 'overdue';
}

export const FleetMaintenanceAlerts: React.FC<FleetMaintenanceAlertsProps> = ({
  vehicles,
  trips,
}) => {
  // Calcula o KM atual de cada veículo com base na viagem mais recente
  const statuses: VehicleMaintenanceStatus[] = vehicles.map((veh) => {
    // Encontra o maior finalKm ou initialKm para este veículo
    const vehTrips = trips.filter((t) => t.vehicleId === veh.id || t.vehiclePlate === veh.plate);
    let maxKm = veh.lastServiceKm || 0;

    vehTrips.forEach((t) => {
      if (t.finalKm !== null && t.finalKm !== undefined && t.finalKm > maxKm) {
        maxKm = t.finalKm;
      }
      if (t.initialKm !== null && t.initialKm !== undefined && t.initialKm > maxKm) {
        maxKm = t.initialKm;
      }
    });

    const lastService = veh.lastServiceKm || 0;
    const interval = veh.serviceIntervalKm || 10000;
    const nextServiceAt = lastService + interval;
    const kmUntilNext = nextServiceAt - maxKm;

    let status: 'ok' | 'warning' | 'overdue' = 'ok';
    if (kmUntilNext <= 0) {
      status = 'overdue';
    } else if (kmUntilNext <= 1000) {
      status = 'warning';
    }

    return {
      vehicle: veh,
      currentKm: maxKm,
      lastServiceKm: lastService,
      intervalKm: interval,
      kmUntilNextService: kmUntilNext,
      status,
    };
  });

  const alerts = statuses.filter((s) => s.status !== 'ok');

  if (alerts.length === 0) {
    return (
      <div className="bg-emerald-50/80 border border-emerald-200 p-3.5 rounded-2xl flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-100" />
        </div>
        <div>
          <span className="text-xs font-black text-emerald-950 uppercase block">
            Manutenção da Frota em Dia
          </span>
          <span className="text-[11px] text-emerald-800 font-medium block">
            Nenhum veículo precisa de troca de óleo ou revisão no momento.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <Wrench className="w-4 h-4 text-amber-600" />
        <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
          Alertas de Manutenção da Frota ({alerts.length})
        </span>
      </div>

      {alerts.map((item, idx) => {
        const isOverdue = item.status === 'overdue';
        return (
          <div
            key={idx}
            className={`p-3.5 rounded-2xl border-2 shadow-xs flex items-start gap-3 ${
              isOverdue
                ? 'bg-red-50 border-red-300 text-red-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                isOverdue ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-black text-xs font-mono">
                  {item.vehicle.plate} • {item.vehicle.model}
                </span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                    isOverdue ? 'bg-red-200 text-red-900' : 'bg-amber-200 text-amber-900'
                  }`}
                >
                  {isOverdue ? 'Revisão Vencida' : 'Próximo da Revisão'}
                </span>
              </div>

              <p className="text-[11px] font-semibold mt-1 leading-tight">
                {isOverdue
                  ? `Ultrapassou o limite de revisão em ${Math.abs(item.kmUntilNextService).toLocaleString('pt-BR')} km!`
                  : `Faltam apenas ${item.kmUntilNextService.toLocaleString('pt-BR')} km para a troca de óleo/revisão.`}
              </p>

              <div className="flex items-center gap-3 mt-1.5 text-[10px] opacity-80 font-mono">
                <span>KM Atual: {item.currentKm.toLocaleString('pt-BR')} km</span>
                <span>•</span>
                <span>Última Revisão: {item.lastServiceKm.toLocaleString('pt-BR')} km</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
