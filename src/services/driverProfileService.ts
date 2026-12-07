/**
 * Serviço isolado para Perfil Inteligente do Motorista e Autopreenchimento de Viagens.
 * Consulta o histórico sem alterar dados nem bloquear o formulário.
 */

import { getDB, getTrips } from './db';
import type { Trip, Driver, Stop } from '../types';

export interface DriverSmartContext {
  lastTripForDriver?: Trip;
  lastKmForVehicle?: number | null;
  suggestedVehicleId?: string;
  suggestedStops?: Stop[];
  driverSignatureDataUrl?: string;
}

/**
 * Busca a última viagem realizada por um motorista específico
 */
export async function getLastTripForDriver(driverId: string): Promise<Trip | undefined> {
  try {
    const trips = await getTrips();
    return trips.find((t) => t.driverId === driverId);
  } catch {
    return undefined;
  }
}

/**
 * Busca o último KM final registrado para um veículo específico
 */
export async function getLastKmForVehicle(vehicleId: string): Promise<number | null> {
  try {
    const trips = await getTrips();
    const lastVehicleTrip = trips.find(
      (t) => t.vehicleId === vehicleId && t.finalKm !== null && t.finalKm !== undefined
    );
    return lastVehicleTrip ? lastVehicleTrip.finalKm : null;
  } catch {
    return null;
  }
}

/**
 * Retorna o contexto inteligente completo para sugestão não-bloqueante no formulário
 */
export async function getDriverSmartContext(
  driverId: string,
  selectedVehicleId?: string
): Promise<DriverSmartContext> {
  try {
    const db = await getDB();
    const driver = (await db.get('drivers', driverId)) as Driver | undefined;
    const lastDriverTrip = await getLastTripForDriver(driverId);

    const vehicleIdToUse = selectedVehicleId || driver?.preferredVehicleId || lastDriverTrip?.vehicleId;
    const lastKm = vehicleIdToUse ? await getLastKmForVehicle(vehicleIdToUse) : null;

    return {
      lastTripForDriver: lastDriverTrip,
      lastKmForVehicle: lastKm,
      suggestedVehicleId: vehicleIdToUse,
      suggestedStops: lastDriverTrip?.stops || [],
      driverSignatureDataUrl: driver?.signatureDataUrl,
    };
  } catch {
    return {};
  }
}
