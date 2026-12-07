import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Camera,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Clock,
  Calendar,
  Fuel,
  Car,
  User,
  Gauge,
  PackageCheck,
  UserCheck,
  UserX,
  FileImage,
  Zap,
  Sparkles,
} from 'lucide-react';
import type {
  Trip,
  Driver,
  Vehicle,
  City,
  Institution,
  Stop,
  FuelLevel,
  AppSettings,
  PatientAttendance,
  ExtraServices,
} from '../types';
import { FUEL_LEVELS, APP_VERSION } from '../types';
import { getDriverSmartContext, type DriverSmartContext } from '../services/driverProfileService';
import { compressImageFile, validateImageFile, checkStorageQuota, canAddPhotoToTrip, MAX_PHOTOS_PER_TRIP, formatBytes, QuotaInfo } from '../utils/imageUtils';
import { maskDate, maskTime, getTodayFormatted, getNowTimeFormatted } from '../utils/formatters';
import { QuickAddModal } from './QuickAddModal';
import { PhotoGalleryWithViewer } from './PhotoViewerModal';

interface TripFormProps {
  initialTrip?: Trip | null;
  drivers: Driver[];
  vehicles: Vehicle[];
  cities: City[];
  institutions: Institution[];
  settings: AppSettings;
  onSave: (trip: Trip) => Promise<void>;
  onCancel: () => void;
  onRefreshData: () => Promise<void>;
}

/**
 * Calcula a duração entre hora de saída e retorno (ex: 06:30 até 17:45 -> 11h 15m)
 */
function calculateTripDuration(depTime: string, retTime: string): string | null {
  if (!depTime || !retTime) return null;
  const clean = (t: string) => t.trim().replace(/h/i, ':');
  const [dHours, dMinutes] = clean(depTime).split(':').map(Number);
  const [rHours, rMinutes] = clean(retTime).split(':').map(Number);

  if (isNaN(dHours) || isNaN(rHours)) return null;

  const startTotalMinutes = dHours * 60 + (isNaN(dMinutes) ? 0 : dMinutes);
  let endTotalMinutes = rHours * 60 + (isNaN(rMinutes) ? 0 : rMinutes);

  if (endTotalMinutes < startTotalMinutes) {
    endTotalMinutes += 24 * 60; // Passou da meia-noite
  }

  const diffMinutes = endTotalMinutes - startTotalMinutes;
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;

  if (hours === 0 && minutes === 0) return '0h';
  if (minutes === 0) return `${hours}h`;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

export const TripForm: React.FC<TripFormProps> = ({
  initialTrip,
  drivers,
  vehicles,
  cities,
  institutions,
  settings,
  onSave,
  onCancel,
  onRefreshData,
}) => {
  // 1. SAÍDA - NUNCA PREENCHIDAS AUTOMATICAMENTE CONFORME REQUISITO
  const [departureDate, setDepartureDate] = useState(initialTrip?.departureDate || '');
  const [departureTime, setDepartureTime] = useState(initialTrip?.departureTime || '');
  const [driverId, setDriverId] = useState(initialTrip?.driverId || '');
  const [vehicleId, setVehicleId] = useState(initialTrip?.vehicleId || '');
  const [initialKm, setInitialKm] = useState<string>(
    initialTrip?.initialKm !== null && initialTrip?.initialKm !== undefined
      ? String(initialTrip.initialKm)
      : ''
  );
  const [initialFuel, setInitialFuel] = useState<FuelLevel>(initialTrip?.initialFuel || 'Cheio');
  const [originCity, setOriginCity] = useState(initialTrip?.originCity || settings.originCity || 'Barra Velha');

  // 2. VISTORIA DE AVARIAS (Sem avarias por padrão)
  const [hasDamage, setHasDamage] = useState<boolean>(initialTrip?.damageCheck?.hasDamage || false);
  const [damageDescription, setDamageDescription] = useState(initialTrip?.damageCheck?.description || '');
  const [damagePhotos, setDamagePhotos] = useState<string[]>(initialTrip?.damageCheck?.photos || []);
  const [isCompressingDamagePhoto, setIsCompressingDamagePhoto] = useState(false);

  // 3. PARADAS (1 ou mais)
  const [stops, setStops] = useState<Stop[]>(
    initialTrip?.stops && initialTrip.stops.length > 0
      ? initialTrip.stops
      : [
          {
            id: `stop_${Date.now()}`,
            cityId: '',
            cityName: '',
            institutionId: '',
            institutionName: '',
          },
        ]
  );

  // 4. COMPARECIMENTO DO PACIENTE NO PONTO DETERMINADO (v2 - Padrão: compareceu)
  const [patientAttended, setPatientAttended] = useState<boolean>(
    initialTrip?.patientAttendance?.attended !== undefined ? initialTrip.patientAttendance.attended : true
  );
  const [patientAbsenceReason, setPatientAbsenceReason] = useState<string>(
    initialTrip?.patientAttendance?.description || ''
  );
  const [patientPhotos, setPatientPhotos] = useState<string[]>(
    initialTrip?.patientAttendance?.photos || []
  );
  const [isCompressingPatientPhoto, setIsCompressingPatientPhoto] = useState(false);

  // 5. SERVIÇOS EXTRAS (v2 - Padrão: sem serviço extra)
  const [hasExtraService, setHasExtraService] = useState<boolean>(
    initialTrip?.extraServices?.hasExtraService || false
  );
  const [extraServiceDescription, setExtraServiceDescription] = useState<string>(
    initialTrip?.extraServices?.description || ''
  );

  // 6. RETORNO (NUNCA auto-preenchidas)
  const [returnTime, setReturnTime] = useState(initialTrip?.returnTime || '');
  const [finalKm, setFinalKm] = useState<string>(
    initialTrip?.finalKm !== null && initialTrip?.finalKm !== undefined
      ? String(initialTrip.finalKm)
      : ''
  );
  const [finalFuel, setFinalFuel] = useState<FuelLevel>(initialTrip?.finalFuel || '1/2');
  const [notes, setNotes] = useState(initialTrip?.notes || '');

  // CAMPOS OPCIONAIS (Paciente e Finalidade sob LGPD, cálculos automáticos de KM e Duração)
  const [patient, setPatient] = useState(initialTrip?.patient || '');
  const [purpose, setPurpose] = useState(initialTrip?.purpose || '');
  const [manualDuration, setManualDuration] = useState(initialTrip?.duration || '');
  const [manualKmDriven, setManualKmDriven] = useState<string>(
    initialTrip?.kmDriven !== null && initialTrip?.kmDriven !== undefined
      ? String(initialTrip.kmDriven)
      : ''
  );

  // Perfil Inteligente & Autopreenchimento Não-Bloqueante
  const [smartContext, setSmartContext] = useState<DriverSmartContext | null>(null);

  useEffect(() => {
    if (!initialTrip && (driverId || vehicleId)) {
      getDriverSmartContext(driverId, vehicleId).then((ctx) => {
        setSmartContext(ctx);
        if (ctx.suggestedVehicleId && !vehicleId) {
          setVehicleId(ctx.suggestedVehicleId);
        }
        if (!initialKm && ctx.lastKmForVehicle !== null && ctx.lastKmForVehicle !== undefined) {
          setInitialKm(String(ctx.lastKmForVehicle));
        }
      });
    }
  }, [driverId, vehicleId, initialTrip]);

  const handleRepeatLastRoute = () => {
    if (!smartContext?.lastTripForDriver) return;
    const last = smartContext.lastTripForDriver;
    if (last.driverId && !driverId) setDriverId(last.driverId);
    if (last.vehicleId && !vehicleId) setVehicleId(last.vehicleId);
    if (last.stops && last.stops.length > 0) {
      setStops(last.stops.map((s, idx) => ({ ...s, id: `stop_repeat_${Date.now()}_${idx}` })));
    }
    if (last.originCity) setOriginCity(last.originCity);
  };

  // Estado para modais rápidos
  const [quickAddType, setQuickAddType] = useState<'driver' | 'vehicle' | 'city' | 'institution' | null>(null);
  const [quickAddStopIndex, setQuickAddStopIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Storage Quota Indicator Component
  const StorageQuotaIndicator = () => {
    const [quota, setQuota] = useState<QuotaInfo | null>(null);

    useEffect(() => {
      const loadQuota = async () => {
        const q = await checkStorageQuota();
        setQuota(q);
      };
      loadQuota();
      const interval = setInterval(loadQuota, 30000); // Atualiza a cada 30s
      return () => clearInterval(interval);
    }, []);

    if (!quota || quota.quota === 0) return null;

    const percentage = Math.round(quota.percentage * 100);
    const isWarning = quota.isNearLimit && !quota.isOverLimit;
    const isCritical = quota.isOverLimit;

    if (!isWarning && !isCritical) return null;

    return (
      <div className={`flex items-center gap-2 p-2 rounded-xl border ${isCritical ? 'bg-red-50 border-red-300 text-red-900' : 'bg-amber-50 border-amber-300 text-amber-900'}`}>
        <AlertTriangle className={`w-4 h-4 ${isCritical ? 'text-red-600' : 'text-amber-600'}`} />
        <span className="text-xs font-bold flex-1 truncate">
          {isCritical ? 'Armazenamento cheio!' : `Armazenamento em ${percentage}%`}
        </span>
        <span className="text-[10px] font-mono text-slate-500">
          {formatBytes(quota.usage)} / {formatBytes(quota.quota)}
        </span>
      </div>
    );
  };

  // Cálculos automáticos em tempo real baseados nos dados informados
  const calculatedKmDriven =
    initialKm !== '' && finalKm !== '' && !isNaN(Number(initialKm)) && !isNaN(Number(finalKm))
      ? Math.max(0, Number(finalKm) - Number(initialKm))
      : null;

  const calculatedDuration = calculateTripDuration(departureTime, returnTime);

  // Atualiza motorista selecionado se ainda não houver um e existir lista
  useEffect(() => {
    if (!driverId && drivers.length > 0 && !initialTrip) {
      setDriverId(drivers[0].id);
    }
  }, [drivers, driverId, initialTrip]);

  // Atualiza veículo selecionado se ainda não houver um e existir lista
  useEffect(() => {
    if (!vehicleId && vehicles.length > 0 && !initialTrip) {
      setVehicleId(vehicles[0].id);
    }
  }, [vehicles, vehicleId, initialTrip]);

  // Manipulação de Paradas
  const handleAddStop = () => {
    setStops((prev) => [
      ...prev,
      {
        id: `stop_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        cityId: '',
        cityName: '',
        institutionId: '',
        institutionName: '',
      },
    ]);
  };

  const handleRemoveStop = (index: number) => {
    if (stops.length <= 1) {
      alert('A viagem deve ter pelo menos uma parada de destino.');
      return;
    }
    setStops((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveStop = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= stops.length) return;
    const newStops = [...stops];
    const temp = newStops[index];
    newStops[index] = newStops[targetIndex];
    newStops[targetIndex] = temp;
    setStops(newStops);
  };

  const handleCityChangeForStop = (index: number, newCityId: string) => {
    const selectedCity = cities.find((c) => c.id === newCityId);
    setStops((prev) =>
      prev.map((stop, i) => {
        if (i === index) {
          return {
            ...stop,
            cityId: newCityId,
            cityName: selectedCity ? selectedCity.name : '',
            institutionId: '',
            institutionName: '',
          };
        }
        return stop;
      })
    );
  };

  const handleInstitutionChangeForStop = (index: number, newInstId: string) => {
    const selectedInst = institutions.find((inst) => inst.id === newInstId);
    setStops((prev) =>
      prev.map((stop, i) => {
        if (i === index) {
          return {
            ...stop,
            institutionId: newInstId,
            institutionName: selectedInst ? selectedInst.name : '',
          };
        }
        return stop;
      })
    );
  };

  // Captura / Anexo de fotos de avarias (Câmera ou Galeria)
  const handleDamagePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Verificar limite de fotos por viagem
    const tripForValidation = { damageCheck: { photos: damagePhotos }, patientAttendance: { photos: patientPhotos } };
    const limitCheck = canAddPhotoToTrip(tripForValidation, 'damage');
    if (!limitCheck.allowed) {
      alert(limitCheck.reason);
      e.target.value = '';
      return;
    }

    // Verificar quota de armazenamento
    const quota = await checkStorageQuota();
    if (quota.isOverLimit) {
      alert('Armazenamento cheio! Faça backup dos dados antes de adicionar mais fotos.');
      e.target.value = '';
      return;
    }
    if (quota.isNearLimit) {
      const confirmProceed = confirm(
        `Atenção: Armazenamento em ${Math.round(quota.percentage * 100)}% (${formatBytes(quota.usage)} / ${formatBytes(quota.quota)}).\n\nDeseja continuar adicionando fotos? Recomendamos fazer backup primeiro.`
      );
      if (!confirmProceed) {
        e.target.value = '';
        return;
      }
    }

    setIsCompressingDamagePhoto(true);
    try {
      const newPhotoPromises = Array.from(files).map((file) => {
        const validation = validateImageFile(file);
        if (!validation.valid) throw new Error(validation.error);
        return compressImageFile(file, 1024, 0.75);
      });
      const compressedUrls = await Promise.all(newPhotoPromises);
      
      // Verificar se não excede o limite após compressão
      if (damagePhotos.length + compressedUrls.length > MAX_PHOTOS_PER_TRIP) {
        alert(`Limite de ${MAX_PHOTOS_PER_TRIP} fotos por viagem atingido.`);
        return;
      }
      
      setDamagePhotos((prev) => [...prev, ...compressedUrls]);
    } catch (err) {
      alert('Erro ao processar foto: ' + (err instanceof Error ? err.message : 'Tente novamente'));
    } finally {
      setIsCompressingDamagePhoto(false);
      e.target.value = '';
    }
  };

  // Captura / Anexo de fotos de paciente não compareceu (Câmera ou Galeria)
  const handlePatientPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Verificar limite de fotos por viagem
    const tripForValidation = { damageCheck: { photos: damagePhotos }, patientAttendance: { photos: patientPhotos } };
    const limitCheck = canAddPhotoToTrip(tripForValidation, 'patient');
    if (!limitCheck.allowed) {
      alert(limitCheck.reason);
      e.target.value = '';
      return;
    }

    // Verificar quota de armazenamento
    const quota = await checkStorageQuota();
    if (quota.isOverLimit) {
      alert('Armazenamento cheio! Faça backup dos dados antes de adicionar mais fotos.');
      e.target.value = '';
      return;
    }
    if (quota.isNearLimit) {
      const confirmProceed = confirm(
        `Atenção: Armazenamento em ${Math.round(quota.percentage * 100)}% (${formatBytes(quota.usage)} / ${formatBytes(quota.quota)}).\n\nDeseja continuar adicionando fotos? Recomendamos fazer backup primeiro.`
      );
      if (!confirmProceed) {
        e.target.value = '';
        return;
      }
    }

    setIsCompressingPatientPhoto(true);
    try {
      const newPhotoPromises = Array.from(files).map((file) => {
        const validation = validateImageFile(file);
        if (!validation.valid) throw new Error(validation.error);
        return compressImageFile(file, 1024, 0.75);
      });
      const compressedUrls = await Promise.all(newPhotoPromises);
      
      // Verificar se não excede o limite após compressão
      if (patientPhotos.length + compressedUrls.length > MAX_PHOTOS_PER_TRIP) {
        alert(`Limite de ${MAX_PHOTOS_PER_TRIP} fotos por viagem atingido.`);
        return;
      }
      
      setPatientPhotos((prev) => [...prev, ...compressedUrls]);
    } catch (err) {
      alert('Erro ao processar foto: ' + (err instanceof Error ? err.message : 'Tente novamente'));
    } finally {
      setIsCompressingPatientPhoto(false);
      e.target.value = '';
    }
  };

  // Submissão do formulário
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validações essenciais
    if (!departureDate.trim()) {
      setFormError('Por favor, informe a Data de saída.');
      return;
    }
    if (!departureTime.trim()) {
      setFormError('Por favor, informe a Hora de saída.');
      return;
    }
    if (!driverId) {
      setFormError('Selecione ou cadastre um Motorista.');
      return;
    }
    if (!vehicleId) {
      setFormError('Selecione ou cadastre um Veículo.');
      return;
    }

    // Valida paradas
    for (let i = 0; i < stops.length; i++) {
      const st = stops[i];
      if (!st.cityId || !st.institutionId) {
        setFormError(`Preencha a Cidade e a Instituição da Parada ${i + 1}.`);
        return;
      }
    }

    // Se houver avaria marcada, exigir descrição
    if (hasDamage && !damageDescription.trim()) {
      setFormError('Como há avaria marcada no item 2, por favor informe a descrição da avaria.');
      return;
    }

    // Se paciente não compareceu marcado, exigir justificativa
    if (!patientAttended && !patientAbsenceReason.trim()) {
      setFormError('No item 4, como o paciente não compareceu, informe a descrição/justificativa.');
      return;
    }

    // Se houver serviço extra marcado, exigir descrição
    if (hasExtraService && !extraServiceDescription.trim()) {
      setFormError('No item 5, como há serviço extra marcado, informe o que foi realizado.');
      return;
    }

    const currentDriver = drivers.find((d) => d.id === driverId);
    const currentVehicle = vehicles.find((v) => v.id === vehicleId);

    const tripData: Trip = {
      id: initialTrip?.id || `trip_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      // 1. Saída
      departureDate: departureDate.trim(),
      departureTime: departureTime.trim(),
      driverId,
      driverName: currentDriver?.name || 'Não informado',
      vehicleId,
      vehiclePlate: currentVehicle?.plate || 'Não informada',
      vehicleModel: currentVehicle?.model || 'Não informado',
      initialKm: initialKm !== '' && !isNaN(Number(initialKm)) ? Number(initialKm) : null,
      initialFuel,
      originCity: originCity.trim() || 'Barra Velha',

      // 2. Vistoria
      damageCheck: {
        hasDamage,
        description: hasDamage ? damageDescription.trim() : '',
        photos: hasDamage ? damagePhotos : [],
      },

      // 3. Paradas
      stops,

      // 4. Comparecimento do paciente (v2)
      patientAttendance: {
        attended: patientAttended,
        description: !patientAttended ? patientAbsenceReason.trim() : '',
        photos: !patientAttended ? patientPhotos : [],
      },

      // 5. Serviços extras (v2)
      extraServices: {
        hasExtraService,
        description: hasExtraService ? extraServiceDescription.trim() : '',
      },

      // 6. Retorno
      returnTime: returnTime.trim(),
      finalKm: finalKm !== '' && !isNaN(Number(finalKm)) ? Number(finalKm) : null,
      finalFuel,
      notes: notes.trim(),

      // Opcionais (cálculos automáticos de KM rodados e Duração da viagem)
      patient: settings.enablePatientAndPurpose ? patient.trim() : undefined,
      purpose: settings.enablePatientAndPurpose ? purpose.trim() : undefined,
      duration: calculatedDuration || manualDuration.trim() || undefined,
      kmDriven:
        calculatedKmDriven !== null
          ? calculatedKmDriven
          : manualKmDriven !== '' && !isNaN(Number(manualKmDriven))
          ? Number(manualKmDriven)
          : undefined,

      version: APP_VERSION,
      driverSignatureDataUrl: currentDriver?.signatureDataUrl || smartContext?.driverSignatureDataUrl,
      createdAt: initialTrip?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    setIsSaving(true);
    try {
      await onSave(tripData);
    } catch (err) {
      setFormError('Erro ao salvar viagem: ' + (err instanceof Error ? err.message : 'Tente novamente'));
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-28 pt-2">
      <div className="max-w-md mx-auto px-3 space-y-4">
        {/* Barra superior de ações */}
        <div className="flex items-center justify-between bg-white p-3 rounded-2xl shadow-xs border border-slate-200">
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-1.5 text-slate-700 font-bold text-sm px-3 py-2 rounded-xl active:bg-slate-100 transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-500" />
            Voltar
          </button>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-blue-950 text-base">
              {initialTrip ? 'Editar Diário' : 'Registro de Viagem'}
            </span>
            <span className="bg-amber-400 text-blue-950 font-black text-[10px] px-2 py-0.5 rounded-md leading-none shadow-xs">
              Versão 6
            </span>
          </div>
          <div className="w-8"></div>
        </div>

        {formError && (
          <div className="bg-red-50 border-2 border-red-400 p-3 rounded-xl flex items-start gap-2.5 text-red-900 text-sm animate-shake">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Atenção:</p>
              <p>{formError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Banner de Sugestão Inteligente (Apenas em Novas Viagens) */}
          {!initialTrip && smartContext?.lastTripForDriver && (
            <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-3 rounded-2xl shadow-xs border border-blue-800 flex items-center justify-between animate-in fade-in">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-400 text-blue-950 flex items-center justify-center font-black shrink-0">
                  <Sparkles className="w-4 h-4 text-blue-950" />
                </div>
                <div>
                  <span className="text-xs font-bold block leading-tight">
                    Repetir última rota de {smartContext.lastTripForDriver.driverName}?
                  </span>
                  <span className="text-[10px] text-blue-200 block">
                    {smartContext.lastTripForDriver.stops.map((s) => s.cityName).join(' ➔ ') || 'Itinerário recente'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRepeatLastRoute}
                className="py-1.5 px-3 bg-amber-400 hover:bg-amber-300 text-blue-950 rounded-xl text-xs font-black shadow-xs active:scale-95 transition shrink-0"
              >
                Carregar
              </button>
            </div>
          )}

          {/* SEÇÃO 1: SAÍDA DE BARRA VELHA */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-blue-900 font-bold text-sm uppercase tracking-wide">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-black">
                1
              </span>
              <span>Saída de Barra Velha</span>
            </div>

            {/* Origem */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Origem da Viagem
              </label>
              <input
                type="text"
                value={originCity}
                onChange={(e) => setOriginCity(e.target.value)}
                placeholder="Barra Velha"
                className="w-full h-11 px-3 text-sm bg-slate-50 border border-slate-300 rounded-xl font-medium focus:bg-white focus:border-blue-700 focus:outline-hidden"
              />
            </div>

            {/* Data e Hora de Saída (com máscara automática ao digitar) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>Data Saída *</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setDepartureDate(getTodayFormatted())}
                    className="text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 px-2 py-0.5 rounded-md transition"
                    title="Preencher com a data de hoje"
                  >
                    Hoje
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="DD/MM/AAAA"
                  maxLength={10}
                  value={departureDate}
                  onChange={(e) => setDepartureDate(maskDate(e.target.value))}
                  className="w-full h-12 px-3 text-base font-semibold border-2 border-slate-300 rounded-xl focus:border-blue-800 focus:outline-hidden bg-white text-slate-900 font-mono"
                />
                <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
                  Barras inseridas automáticas
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>Hora Saída *</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setDepartureTime(getNowTimeFormatted())}
                    className="text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 px-2 py-0.5 rounded-md transition"
                    title="Preencher com o horário de agora"
                  >
                    Agora
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="HH:MM"
                  maxLength={5}
                  value={departureTime}
                  onChange={(e) => setDepartureTime(maskTime(e.target.value))}
                  className="w-full h-12 px-3 text-base font-semibold border-2 border-slate-300 rounded-xl focus:border-blue-800 focus:outline-hidden bg-white text-slate-900 font-mono"
                />
                <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
                  Dois pontos (:) automático
                </span>
              </div>
            </div>

            {/* Motorista */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span>Motorista *</span>
                </label>
                <button
                  type="button"
                  onClick={() => setQuickAddType('driver')}
                  className="text-xs font-bold text-blue-800 flex items-center gap-0.5 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Novo Motorista
                </button>
              </div>
              <select
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                required
                className="w-full h-12 px-3 text-base border-2 border-slate-300 rounded-xl focus:border-blue-800 focus:outline-hidden bg-white text-slate-900 font-medium"
              >
                <option value="" disabled>Selecione o motorista...</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Veículo */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase">
                  <Car className="w-3.5 h-3.5 text-blue-600" />
                  <span>Veículo *</span>
                </label>
                <button
                  type="button"
                  onClick={() => setQuickAddType('vehicle')}
                  className="text-xs font-bold text-blue-800 flex items-center gap-0.5 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Novo Veículo
                </button>
              </div>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                required
                className="w-full h-12 px-3 text-base border-2 border-slate-300 rounded-xl focus:border-blue-800 focus:outline-hidden bg-white text-slate-900 font-medium"
              >
                <option value="" disabled>Selecione o veículo...</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plate} — {v.model}
                  </option>
                ))}
              </select>
            </div>

            {/* KM Inicial */}
            <div>
              <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase mb-1">
                <Gauge className="w-3.5 h-3.5 text-blue-600" />
                <span>KM Inicial (Painel)</span>
              </label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="Ex: 85420"
                value={initialKm}
                onChange={(e) => setInitialKm(e.target.value)}
                className="w-full h-12 px-3 text-base font-bold font-mono border-2 border-slate-300 rounded-xl focus:border-blue-800 focus:outline-hidden bg-white text-slate-900"
              />
              {!initialTrip && smartContext?.lastKmForVehicle !== null && smartContext?.lastKmForVehicle !== undefined && (
                <div className="flex items-center justify-between mt-1.5 px-1">
                  <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-600" />
                    Sugerido da última viagem: {smartContext.lastKmForVehicle.toLocaleString('pt-BR')} km
                  </span>
                  {initialKm !== String(smartContext.lastKmForVehicle) && (
                    <button
                      type="button"
                      onClick={() => setInitialKm(String(smartContext.lastKmForVehicle))}
                      className="text-[10px] font-black text-blue-800 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-md transition"
                    >
                      Usar Sugestão
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Nível do Tanque de Saída */}
            <div>
              <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase mb-1.5">
                <Fuel className="w-3.5 h-3.5 text-blue-600" />
                <span>Nível do Tanque (Saída)</span>
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {FUEL_LEVELS.map((lvl) => {
                  const isSelected = initialFuel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setInitialFuel(lvl)}
                      className={`h-12 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center border-2 ${
                        isSelected
                          ? 'bg-blue-900 text-white border-blue-900 shadow-md scale-102'
                          : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-200'
                      }`}
                    >
                      <Fuel className={`w-3.5 h-3.5 mb-0.5 ${isSelected ? 'text-amber-300' : 'text-slate-400'}`} />
                      <span>{lvl}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SEÇÃO 2: VISTORIA DE AVARIAS */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2 text-blue-900 font-bold text-sm uppercase tracking-wide">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-black">
                  2
                </span>
                <span>Vistoria de Avarias</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                Antes de sair
              </span>
            </div>

            {/* Botões de toque: Sem avarias (padrão) vs Há avarias */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setHasDamage(false);
                  setDamagePhotos([]);
                  setDamageDescription('');
                }}
                className={`h-14 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all ${
                  !hasDamage
                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-md ring-2 ring-emerald-300'
                    : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-100'
                }`}
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Sem avarias (OK)</span>
              </button>

              <button
                type="button"
                onClick={() => setHasDamage(true)}
                className={`h-14 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all ${
                  hasDamage
                    ? 'bg-amber-600 text-white border-amber-700 shadow-md ring-2 ring-amber-300'
                    : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-100'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
                <span>Com avaria</span>
              </button>
            </div>

            {/* Bloco expandido de avarias */}
            {hasDamage && (
              <div className="pt-3 space-y-3 bg-amber-50/60 p-3.5 rounded-xl border border-amber-200 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-amber-950 uppercase">
                    Descrição da Avaria *
                  </label>
                  {/* Botão rápido: Inserir "Avaria já relatada" (SOLICITADO PELO USUÁRIO) */}
                  <button
                    type="button"
                    onClick={() => {
                      setDamageDescription((prev) =>
                        prev.trim() ? `${prev.trim()} (Avaria já relatada)` : 'Avaria já relatada'
                      );
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-amber-200 hover:bg-amber-300 text-amber-950 rounded-lg text-xs font-extrabold active:scale-95 transition shadow-2xs border border-amber-300"
                    title="Preenche automaticamente como avaria já relatada anteriormente"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-700" />
                    <span>Avaria já relatada</span>
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={damageDescription}
                  onChange={(e) => setDamageDescription(e.target.value)}
                  placeholder="Ex: Avaria já relatada (ou descreva aranhão, lanterna trincada...)"
                  className="w-full p-2.5 text-sm bg-white border-2 border-amber-300 rounded-xl focus:border-amber-600 focus:outline-hidden"
                />

                {/* Captura de Foto com Câmera ou Galeria */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-amber-950 uppercase">
                      Fotos da Avaria ({damagePhotos.length} / {MAX_PHOTOS_PER_TRIP})
                    </label>
                    {isCompressingDamagePhoto && (
                      <span className="text-xs text-amber-800 font-semibold animate-pulse">
                        Processando foto...
                      </span>
                    )}
                  </div>

                  {/* Indicador de Quota de Armazenamento */}
                  <StorageQuotaIndicator />

                  <div className="flex gap-2">
                    {/* Botão Câmera nativa */}
                    <label className="flex-1 h-12 bg-amber-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:bg-amber-700 shadow-xs">
                      <Camera className="w-4 h-4" />
                      <span>Tirar Foto (Câmera)</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleDamagePhotoUpload}
                        className="hidden"
                      />
                    </label>

                    {/* Botão Galeria */}
                    <label className="h-12 px-3 bg-white border-2 border-amber-400 text-amber-900 rounded-xl font-bold text-xs flex items-center justify-center gap-1 cursor-pointer active:bg-amber-100">
                      <FileImage className="w-4 h-4" />
                      <span>Galeria</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleDamagePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Galeria Segura com Visualizador em Tela Cheia e Confirmação de Exclusão */}
                  <PhotoGalleryWithViewer
                    photos={damagePhotos}
                    title="Fotos da Avaria"
                    onRemovePhoto={(index) => {
                      setDamagePhotos((prev) => prev.filter((_, i) => i !== index));
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* SEÇÃO 3: PARADAS (CIDADE + INSTITUIÇÃO) */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2 text-blue-900 font-bold text-sm uppercase tracking-wide">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-black">
                  3
                </span>
                <span>Paradas ({stops.length})</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-600">
                Sem horário por parada
              </span>
            </div>

            <div className="space-y-3">
              {stops.map((stop, sIdx) => {
                const availableInstitutions = institutions.filter(
                  (inst) => inst.cityId === stop.cityId
                );

                return (
                  <div
                    key={stop.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 relative"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-blue-900 uppercase">
                        Parada {sIdx + 1}
                      </span>

                      {/* Botões de Reordenação e Remoção */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveStop(sIdx, 'up')}
                          disabled={sIdx === 0}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-300 text-slate-700 flex items-center justify-center disabled:opacity-30 active:bg-slate-100"
                          title="Subir parada"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveStop(sIdx, 'down')}
                          disabled={sIdx === stops.length - 1}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-300 text-slate-700 flex items-center justify-center disabled:opacity-30 active:bg-slate-100"
                          title="Descer parada"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveStop(sIdx)}
                          className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center active:bg-red-100 ml-1"
                          title="Remover parada"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Cidade da Parada */}
                    <div>
                      <div className="flex items-center justify-between mb-0.5">
                        <label className="text-[11px] font-bold text-slate-700 uppercase flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-blue-600" />
                          <span>Cidade Destino</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setQuickAddType('city')}
                          className="text-[10px] font-bold text-blue-800 hover:underline"
                        >
                          + Nova Cidade
                        </button>
                      </div>
                      <select
                        value={stop.cityId}
                        onChange={(e) => handleCityChangeForStop(sIdx, e.target.value)}
                        required
                        className="w-full h-11 px-3 text-sm font-semibold border border-slate-300 rounded-xl bg-white text-slate-900 focus:border-blue-700 focus:outline-hidden"
                      >
                        <option value="">Selecione a cidade...</option>
                        {cities.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Instituição da Parada */}
                    <div>
                      <div className="flex items-center justify-between mb-0.5">
                        <label className="text-[11px] font-bold text-slate-700 uppercase">
                          Instituição / Hospital
                        </label>
                        {stop.cityId && (
                          <button
                            type="button"
                            onClick={() => {
                              setQuickAddStopIndex(sIdx);
                              setQuickAddType('institution');
                            }}
                            className="text-[10px] font-bold text-blue-800 hover:underline"
                          >
                            + Cadastrar nesta cidade
                          </button>
                        )}
                      </div>

                      <select
                        value={stop.institutionId}
                        onChange={(e) => handleInstitutionChangeForStop(sIdx, e.target.value)}
                        disabled={!stop.cityId}
                        required
                        className="w-full h-11 px-3 text-sm font-medium border border-slate-300 rounded-xl bg-white text-slate-900 focus:border-blue-700 focus:outline-hidden disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <option value="">
                          {stop.cityId
                            ? availableInstitutions.length > 0
                              ? 'Selecione a instituição...'
                              : 'Nenhuma cadastrada (cadastre acima)'
                            : 'Escolha a cidade primeiro...'}
                        </option>
                        {availableInstitutions.map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleAddStop}
              className="w-full h-12 rounded-xl border-2 border-dashed border-blue-400 bg-blue-50/60 text-blue-900 font-bold text-sm flex items-center justify-center gap-1.5 active:bg-blue-100 transition"
            >
              <Plus className="w-4 h-4 text-blue-700" />
              <span>Adicionar Mais Uma Parada</span>
            </button>
          </div>

          {/* NOVO ITEM 4: COMPARECIMENTO DO PACIENTE NO PONTO DETERMINADO */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2 text-blue-900 font-bold text-sm uppercase tracking-wide">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-black">
                  4
                </span>
                <span>Comparecimento do Paciente</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                No ponto determinado
              </span>
            </div>

            {/* Botões rápidos: Compareceu (padrão) vs Não Compareceu */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setPatientAttended(true);
                  setPatientAbsenceReason('');
                  setPatientPhotos([]);
                }}
                className={`h-14 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all ${
                  patientAttended
                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-md ring-2 ring-emerald-300'
                    : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-100'
                }`}
              >
                <UserCheck className="w-5 h-5" />
                <span>Sim, compareceu</span>
              </button>

              <button
                type="button"
                onClick={() => setPatientAttended(false)}
                className={`h-14 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all ${
                  !patientAttended
                    ? 'bg-red-600 text-white border-red-700 shadow-md ring-2 ring-red-300'
                    : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-100'
                }`}
              >
                <UserX className="w-5 h-5" />
                <span>Não compareceu</span>
              </button>
            </div>

            {/* Se Não Compareceu: Abre justificativa e comprovante fotográfico do local */}
            {!patientAttended && (
              <div className="pt-3 space-y-3 bg-red-50/60 p-3.5 rounded-xl border border-red-200 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-red-950 uppercase">
                    Registro de Ausência *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setPatientAbsenceReason((prev) =>
                        prev.trim()
                          ? prev
                          : 'Paciente não compareceu no ponto e horário determinado.'
                      );
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-red-200 hover:bg-red-300 text-red-950 rounded-lg text-xs font-extrabold active:scale-95 transition shadow-2xs border border-red-300"
                  >
                    <Zap className="w-3.5 h-3.5 text-red-700" />
                    <span>Inserir texto padrão</span>
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={patientAbsenceReason}
                  onChange={(e) => setPatientAbsenceReason(e.target.value)}
                  placeholder="Ex: Paciente não compareceu no ponto e horário determinado. Tentado contato sem retorno..."
                  className="w-full p-2.5 text-sm bg-white border-2 border-red-300 rounded-xl focus:border-red-600 focus:outline-hidden"
                />

                {/* Comprovante fotográfico do local */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div>
                      <label className="text-xs font-bold text-red-950 uppercase block">
                        Foto Comprovante do Local ({patientPhotos.length} / {MAX_PHOTOS_PER_TRIP})
                      </label>
                      <span className="text-[10px] text-red-700">
                        Tire foto da fachada/ponto para comprovar que esteve no local no horário
                      </span>
                    </div>
                    {isCompressingPatientPhoto && (
                      <span className="text-xs text-red-800 font-semibold animate-pulse">
                        Processando foto...
                      </span>
                    )}
                  </div>

                  {/* Indicador de Quota de Armazenamento */}
                  <StorageQuotaIndicator />

                  <div className="flex gap-2">
                    {/* Câmera */}
                    <label className="flex-1 h-12 bg-red-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:bg-red-700 shadow-xs">
                      <Camera className="w-4 h-4" />
                      <span>Tirar Foto no Ponto</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handlePatientPhotoUpload}
                        className="hidden"
                      />
                    </label>

                    {/* Galeria */}
                    <label className="h-12 px-3 bg-white border-2 border-red-400 text-red-900 rounded-xl font-bold text-xs flex items-center justify-center gap-1 cursor-pointer active:bg-red-100">
                      <FileImage className="w-4 h-4" />
                      <span>Galeria</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handlePatientPhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Galeria Segura com Visualizador em Tela Cheia e Confirmação de Exclusão */}
                  <PhotoGalleryWithViewer
                    photos={patientPhotos}
                    title="Comprovantes Fotográficos"
                    onRemovePhoto={(index) => {
                      setPatientPhotos((prev) => prev.filter((_, i) => i !== index));
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* NOVO ITEM 5: SERVIÇOS EXTRAS */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2 text-blue-900 font-bold text-sm uppercase tracking-wide">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-black">
                  5
                </span>
                <span>Serviços Extras</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                Remédios, equipamentos, etc.
              </span>
            </div>

            {/* Botões rápidos: Sem serviço extra (padrão) vs Com serviço extra */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setHasExtraService(false);
                  setExtraServiceDescription('');
                }}
                className={`h-14 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all ${
                  !hasExtraService
                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-md ring-2 ring-emerald-300'
                    : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-100'
                }`}
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Sem serviço extra</span>
              </button>

              <button
                type="button"
                onClick={() => setHasExtraService(true)}
                className={`h-14 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all ${
                  hasExtraService
                    ? 'bg-blue-800 text-white border-blue-900 shadow-md ring-2 ring-blue-300'
                    : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-100'
                }`}
              >
                <PackageCheck className="w-5 h-5" />
                <span>Com serviço extra</span>
              </button>
            </div>

            {/* Campo expandido para descrição de serviço extra */}
            {hasExtraService && (
              <div className="pt-3 space-y-3 bg-blue-50/60 p-3.5 rounded-xl border border-blue-200 animate-in fade-in duration-150">
                <label className="block text-xs font-bold text-blue-950 uppercase">
                  Descrição do Serviço Extra *
                </label>

                {/* Tags de atalho rápido para tarefas comuns */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setExtraServiceDescription('Fui retirar remédios na farmácia de alto custo/HU');
                    }}
                    className="text-[11px] font-bold bg-white border border-blue-300 text-blue-900 px-2 py-1 rounded-lg active:bg-blue-100"
                  >
                    + Retirar remédios no HU
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExtraServiceDescription('Transporte de cadeira de rodas/órteses para o centro de reabilitação');
                    }}
                    className="text-[11px] font-bold bg-white border border-blue-300 text-blue-900 px-2 py-1 rounded-lg active:bg-blue-100"
                  >
                    + Cadeira de rodas / Órteses
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExtraServiceDescription('Entrega/retirada de exames e malote na Regional de Saúde');
                    }}
                    className="text-[11px] font-bold bg-white border border-blue-300 text-blue-900 px-2 py-1 rounded-lg active:bg-blue-100"
                  >
                    + Malote / Regional de Saúde
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={extraServiceDescription}
                  onChange={(e) => setExtraServiceDescription(e.target.value)}
                  placeholder="Ex: Fui retirar remédio no HU Florianópolis; transporte de cadeira de rodas..."
                  className="w-full p-2.5 text-sm bg-white border-2 border-blue-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
                />
              </div>
            )}
          </div>

          {/* SEÇÃO 6: RETORNO A BARRA VELHA */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-blue-900 font-bold text-sm uppercase tracking-wide">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-black">
                6
              </span>
              <span>Retorno a Barra Velha</span>
            </div>

            {/* Hora e KM de Retorno (DIGITADAS, NUNCA AUTO-PREENCHIDAS) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>Hora Retorno</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setReturnTime(getNowTimeFormatted())}
                    className="text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 px-2 py-0.5 rounded-md transition"
                    title="Preencher com o horário de agora"
                  >
                    Agora
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="HH:MM"
                  maxLength={5}
                  value={returnTime}
                  onChange={(e) => setReturnTime(maskTime(e.target.value))}
                  className="w-full h-12 px-3 text-base font-semibold border-2 border-slate-300 rounded-xl focus:border-blue-800 focus:outline-hidden bg-white text-slate-900 font-mono"
                />
                <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
                  Dois pontos (:) automático
                </span>
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase mb-1">
                  <Gauge className="w-3.5 h-3.5 text-blue-600" />
                  <span>KM Final (Painel)</span>
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="Ex: 85680"
                  value={finalKm}
                  onChange={(e) => setFinalKm(e.target.value)}
                  className="w-full h-12 px-3 text-base font-bold font-mono border-2 border-slate-300 rounded-xl focus:border-blue-800 focus:outline-hidden bg-white text-slate-900"
                />
              </div>
            </div>

            {/* Nível do Tanque Retorno */}
            <div>
              <label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase mb-1.5">
                <Fuel className="w-3.5 h-3.5 text-blue-600" />
                <span>Nível do Tanque (Retorno)</span>
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {FUEL_LEVELS.map((lvl) => {
                  const isSelected = finalFuel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setFinalFuel(lvl)}
                      className={`h-12 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center border-2 ${
                        isSelected
                          ? 'bg-blue-900 text-white border-blue-900 shadow-md scale-102'
                          : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-200'
                      }`}
                    >
                      <Fuel className={`w-3.5 h-3.5 mb-0.5 ${isSelected ? 'text-amber-300' : 'text-slate-400'}`} />
                      <span>{lvl}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Observações da Viagem */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Observações
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Trânsito intenso na BR-101; abastecido 30 litros no posto conveniado..."
                className="w-full p-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
              />
            </div>
          </div>

          {/* CAMPOS OPCIONAIS (PODEM FICAR EM BRANCO) */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-blue-900 font-bold text-sm uppercase tracking-wide">
                Campos Opcionais
              </span>
              <span className="text-[11px] text-slate-500 font-semibold bg-slate-100 px-2 py-0.5 rounded-full">
                Podem ficar em branco
              </span>
            </div>

            {/* LGPD: PACIENTE E FINALIDADE SÓ APARECEM SE ATIVADOS EM CONFIGURAÇÕES */}
            {settings.enablePatientAndPurpose && (
              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200 space-y-2">
                <span className="text-[11px] font-bold text-amber-900 uppercase block">
                  Dados de Identificação de Paciente (LGPD)
                </span>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-0.5">
                    Nome do Paciente / Acompanhante
                  </label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={patient}
                    onChange={(e) => setPatient(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-0.5">
                    Finalidade / Consulta / Exame
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Hemodiálise, Quimioterapia, Consulta Oftalmo..."
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>
            )}

            {/* CÁLCULOS AUTOMÁTICOS: KM RODADOS E DURAÇÃO DA VIAGEM */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1">
                <span className="text-[10px] font-black text-blue-900 uppercase block tracking-wider">
                  KM Rodados
                </span>
                <div className="text-base font-extrabold text-blue-950 font-mono">
                  {calculatedKmDriven !== null
                    ? `${calculatedKmDriven} km`
                    : manualKmDriven
                    ? `${manualKmDriven} km`
                    : '—'}
                </div>
                <span className="text-[10px] text-blue-700 block font-medium leading-tight">
                  {calculatedKmDriven !== null
                    ? '⚡ Calculado (Final - Inicial)'
                    : 'Preencha KM Inicial e Final'}
                </span>
              </div>

              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
                <span className="text-[10px] font-black text-emerald-900 uppercase block tracking-wider">
                  Duração da Viagem
                </span>
                <div className="text-base font-extrabold text-emerald-950 font-mono">
                  {calculatedDuration ? calculatedDuration : manualDuration ? manualDuration : '—'}
                </div>
                <span className="text-[10px] text-emerald-700 block font-medium leading-tight">
                  {calculatedDuration
                    ? '⚡ Calculada (Saída e Retorno)'
                    : 'Preencha os horários'}
                </span>
              </div>
            </div>
          </div>

          {/* SEÇÃO 7: ASSINATURA DIGITAL DO CONDUTOR */}
          {(() => {
            const sig = drivers.find((d) => d.id === driverId)?.signatureDataUrl;
            if (!sig) return null;
            return (
              <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2 text-blue-900 font-bold text-sm uppercase tracking-wide">
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-black">
                      7
                    </span>
                    <span>Assinatura Digital</span>
                  </div>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Validada
                  </span>
                </div>
                <div className="flex items-center gap-3 p-2 bg-slate-50 rounded-xl border border-slate-200">
                  <img src={sig} alt="Assinatura do motorista" className="h-12 w-auto object-contain bg-white rounded border border-slate-200 p-1" />
                  <div className="text-[11px] text-slate-600 leading-tight">
                    <span className="font-bold text-slate-800 block">
                      {drivers.find((d) => d.id === driverId)?.name}
                    </span>
                    <span>Assinatura do perfil vinculada a este registro.</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* BOTÕES DE AÇÃO FIXOS NA BASE */}
          <div className="fixed bottom-0 left-0 right-0 p-3 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-xl z-40">
            <div className="max-w-md mx-auto flex gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="w-28 h-13 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm active:bg-slate-100 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 h-13 rounded-xl bg-emerald-600 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-lg active:bg-emerald-700 transition disabled:opacity-50"
              >
                <Save className="w-5 h-5" />
                <span>{isSaving ? 'Salvando...' : 'Salvar Diário de Bordo'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Modal de cadastro rápido */}
      <QuickAddModal
        isOpen={quickAddType !== null}
        type={quickAddType || 'driver'}
        cities={cities}
        preselectedCityId={
          quickAddStopIndex !== null ? stops[quickAddStopIndex]?.cityId : undefined
        }
        onClose={() => {
          setQuickAddType(null);
          setQuickAddStopIndex(null);
        }}
        onSuccess={async (newItemId) => {
          await onRefreshData();
          if (quickAddType === 'driver') {
            setDriverId(newItemId);
          } else if (quickAddType === 'vehicle') {
            setVehicleId(newItemId);
          } else if (quickAddType === 'city' && quickAddStopIndex !== null) {
            handleCityChangeForStop(quickAddStopIndex, newItemId);
          } else if (quickAddType === 'institution' && quickAddStopIndex !== null) {
            handleInstitutionChangeForStop(quickAddStopIndex, newItemId);
          }
          setQuickAddType(null);
          setQuickAddStopIndex(null);
        }}
      />
    </div>
  );
};
