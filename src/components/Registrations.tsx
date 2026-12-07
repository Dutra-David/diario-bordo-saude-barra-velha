import React, { useState } from 'react';
import {
  Users,
  Car,
  Building2,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  MapPin,
  ChevronRight,
  AlertCircle,
  PenTool,
} from 'lucide-react';
import type { Driver, Vehicle, City, Institution } from '../types';
import { SignaturePad } from './SignaturePad';
import {
  saveDriver,
  deleteDriver,
  saveVehicle,
  deleteVehicle,
  saveCity,
  deleteCity,
  saveInstitution,
  deleteInstitution,
} from '../services/db';

type RegistrationTab = 'drivers' | 'vehicles' | 'places';

interface RegistrationsProps {
  drivers: Driver[];
  vehicles: Vehicle[];
  cities: City[];
  institutions: Institution[];
  onRefreshData: () => Promise<void>;
}

export const Registrations: React.FC<RegistrationsProps> = ({
  drivers,
  vehicles,
  cities,
  institutions,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<RegistrationTab>('drivers');

  // Estados de edição / criação
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [driverNameInput, setDriverNameInput] = useState('');
  const [driverSignature, setDriverSignature] = useState<string | undefined>(undefined);
  const [showSignaturePad, setShowSignaturePad] = useState(false);

  const [editingCity, setEditingCity] = useState<City | null>(null);
  const [cityNameInput, setCityNameInput] = useState('');

  const [selectedCityForInst, setSelectedCityForInst] = useState<string>(cities[0]?.id || '');
  const [editingInstitution, setEditingInstitution] = useState<Institution | null>(null);
  const [instNameInput, setInstNameInput] = useState('');

  // MOTORISTAS
  const handleSaveDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverNameInput.trim()) return;
    const driver: Driver = {
      id: editingDriver?.id || `drv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: driverNameInput.trim(),
      signatureDataUrl: driverSignature || editingDriver?.signatureDataUrl,
      createdAt: editingDriver?.createdAt || Date.now(),
    };
    await saveDriver(driver);
    setEditingDriver(null);
    setDriverNameInput('');
    setDriverSignature(undefined);
    setShowSignaturePad(false);
    await onRefreshData();
  };

  const handleDeleteDriver = async (id: string, name: string) => {
    if (confirm(`Excluir motorista "${name}"?`)) {
      await deleteDriver(id);
      await onRefreshData();
    }
  };

  // VEÍCULOS
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [vehiclePlateInput, setVehiclePlateInput] = useState('');
  const [vehicleModelInput, setVehicleModelInput] = useState('');
  const [lastServiceKmInput, setLastServiceKmInput] = useState('');
  const [serviceIntervalKmInput, setServiceIntervalKmInput] = useState('10000');

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehiclePlateInput.trim() || !vehicleModelInput.trim()) return;
    const vehicle: Vehicle = {
      id: editingVehicle?.id || `veh_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      plate: vehiclePlateInput.trim().toUpperCase(),
      model: vehicleModelInput.trim(),
      lastServiceKm: lastServiceKmInput ? Number(lastServiceKmInput) : undefined,
      serviceIntervalKm: serviceIntervalKmInput ? Number(serviceIntervalKmInput) : 10000,
      createdAt: editingVehicle?.createdAt || Date.now(),
    };
    await saveVehicle(vehicle);
    setEditingVehicle(null);
    setVehiclePlateInput('');
    setVehicleModelInput('');
    setLastServiceKmInput('');
    setServiceIntervalKmInput('10000');
    await onRefreshData();
  };

  const handleDeleteVehicle = async (id: string, plate: string) => {
    if (confirm(`Excluir veículo com placa "${plate}"?`)) {
      await deleteVehicle(id);
      await onRefreshData();
    }
  };

  // CIDADES
  const handleSaveCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityNameInput.trim()) return;
    const city: City = {
      id: editingCity?.id || `city_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: cityNameInput.trim(),
      createdAt: editingCity?.createdAt || Date.now(),
    };
    await saveCity(city);
    setEditingCity(null);
    setCityNameInput('');
    await onRefreshData();
  };

  const handleDeleteCity = async (id: string, name: string) => {
    if (confirm(`Excluir cidade "${name}" e todas as suas instituições vinculadas?`)) {
      await deleteCity(id);
      await onRefreshData();
    }
  };

  // INSTITUIÇÕES
  const handleSaveInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instNameInput.trim() || !selectedCityForInst) return;
    const inst: Institution = {
      id: editingInstitution?.id || `inst_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: instNameInput.trim(),
      cityId: selectedCityForInst,
      createdAt: editingInstitution?.createdAt || Date.now(),
    };
    await saveInstitution(inst);
    setEditingInstitution(null);
    setInstNameInput('');
    await onRefreshData();
  };

  const handleDeleteInstitution = async (id: string, name: string) => {
    if (confirm(`Excluir instituição "${name}"?`)) {
      await deleteInstitution(id);
      await onRefreshData();
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-28 pt-2">
      <div className="max-w-md mx-auto px-3 space-y-3">
        {/* Cabeçalho */}
        <div className="bg-white p-3.5 rounded-2xl shadow-xs border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-extrabold text-blue-900 tracking-wider">
              Cadastros Permanentes
            </span>
            <span className="text-[11px] text-slate-500 font-semibold">Salvo no aparelho</span>
          </div>

          {/* Abas Superiores de Cadastros */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('drivers')}
              className={`py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1 ${
                activeTab === 'drivers'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Motoristas</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('vehicles')}
              className={`py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1 ${
                activeTab === 'vehicles'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              <span>Veículos</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('places')}
              className={`py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1 ${
                activeTab === 'places'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Cidades/Inst.</span>
            </button>
          </div>
        </div>

        {/* 1. ABA MOTORISTAS */}
        {activeTab === 'drivers' && (
          <div className="space-y-3">
            {/* Formulário de Adicionar / Editar */}
            <form
              onSubmit={handleSaveDriver}
              className="bg-white p-3.5 rounded-2xl shadow-xs border border-slate-200 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase">
                  {editingDriver ? 'Editar Motorista' : 'Novo Motorista'}
                </span>
                {editingDriver && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDriver(null);
                      setDriverNameInput('');
                    }}
                    className="text-xs text-red-600 font-semibold"
                  >
                    Cancelar edição
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Nome completo do motorista..."
                  value={driverNameInput}
                  onChange={(e) => setDriverNameInput(e.target.value)}
                  className="flex-1 h-12 px-3 text-sm border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="h-12 px-4 bg-blue-900 text-white rounded-xl font-bold text-xs flex items-center gap-1 shadow-sm active:bg-blue-800 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingDriver ? 'Salvar' : 'Adicionar'}</span>
                </button>
              </div>

              {/* Botão para incluir Assinatura Digital */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowSignaturePad(!showSignaturePad)}
                  className="text-xs text-blue-900 font-bold flex items-center gap-1.5 p-2 rounded-xl bg-blue-50 hover:bg-blue-100 transition border border-blue-200"
                >
                  <PenTool className="w-3.5 h-3.5 text-blue-700" />
                  <span>
                    {driverSignature || editingDriver?.signatureDataUrl
                      ? '✍️ Assinatura Digital Cadastrada (Clique para alterar)'
                      : '+ Opcional: Cadastrar Assinatura Digital'}
                  </span>
                </button>

                {showSignaturePad && (
                  <div className="mt-2 animate-in fade-in">
                    <SignaturePad
                      initialSignature={driverSignature || editingDriver?.signatureDataUrl}
                      onSave={(sig) => {
                        setDriverSignature(sig);
                        setShowSignaturePad(false);
                      }}
                      onCancel={() => setShowSignaturePad(false)}
                    />
                  </div>
                )}
              </div>
            </form>

            {/* Lista de Motoristas */}
            <div className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200 divide-y divide-slate-100">
              <span className="text-[11px] font-bold text-slate-500 uppercase px-2 pb-2 block">
                Motoristas Cadastrados ({drivers.length})
              </span>
              {drivers.length === 0 ? (
                <p className="text-xs text-slate-400 p-4 text-center">Nenhum motorista cadastrado ainda.</p>
              ) : (
                drivers.map((drv) => (
                  <div key={drv.id} className="py-2.5 px-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-900 font-bold flex items-center justify-center text-xs shrink-0">
                        {drv.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-slate-900">{drv.name}</span>
                        {drv.signatureDataUrl && (
                          <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                            <Check className="w-3 h-3" /> Assinatura Digital Cadastrada
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDriver(drv);
                          setDriverNameInput(drv.name);
                          setDriverSignature(drv.signatureDataUrl);
                        }}
                        className="p-2 text-slate-400 hover:text-blue-900 rounded-lg active:bg-slate-100"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDriver(drv.id, drv.name)}
                        className="p-2 text-slate-400 hover:text-red-600 rounded-lg active:bg-red-50"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 2. ABA VEÍCULOS */}
        {activeTab === 'vehicles' && (
          <div className="space-y-3">
            <form
              onSubmit={handleSaveVehicle}
              className="bg-white p-3.5 rounded-2xl shadow-xs border border-slate-200 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase">
                  {editingVehicle ? 'Editar Veículo' : 'Novo Veículo'}
                </span>
                {editingVehicle && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVehicle(null);
                      setVehiclePlateInput('');
                      setVehicleModelInput('');
                    }}
                    className="text-xs text-red-600 font-semibold"
                  >
                    Cancelar edição
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Placa (ex: BRA0A01)"
                  value={vehiclePlateInput}
                  onChange={(e) => setVehiclePlateInput(e.target.value)}
                  className="h-12 px-3 text-sm font-mono uppercase border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
                />
                <input
                  type="text"
                  required
                  placeholder="Modelo (ex: Ambulância Master)"
                  value={vehicleModelInput}
                  onChange={(e) => setVehicleModelInput(e.target.value)}
                  className="h-12 px-3 text-sm border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                    Última Revisão / Óleo (KM)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="Ex: 45000"
                    value={lastServiceKmInput}
                    onChange={(e) => setLastServiceKmInput(e.target.value)}
                    className="h-11 px-3 text-xs font-mono border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden w-full"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                    Intervalo (KM)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="Ex: 10000"
                    value={serviceIntervalKmInput}
                    onChange={(e) => setServiceIntervalKmInput(e.target.value)}
                    className="h-11 px-3 text-xs font-mono border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden w-full"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 bg-blue-900 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1 shadow-xs active:bg-blue-800 mt-1"
              >
                <Plus className="w-4 h-4" />
                <span>{editingVehicle ? 'Salvar Alterações' : 'Cadastrar Veículo'}</span>
              </button>
            </form>

            <div className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200 divide-y divide-slate-100">
              <span className="text-[11px] font-bold text-slate-500 uppercase px-2 pb-2 block">
                Frota Cadastrada ({vehicles.length})
              </span>
              {vehicles.length === 0 ? (
                <p className="text-xs text-slate-400 p-4 text-center">Nenhum veículo cadastrado.</p>
              ) : (
                vehicles.map((veh) => (
                  <div key={veh.id} className="py-2.5 px-2 flex items-center justify-between">
                    <div>
                      <span className="text-sm font-black font-mono text-blue-900 block leading-tight">
                        {veh.plate}
                      </span>
                      <span className="text-xs text-slate-600 block">{veh.model}</span>
                      {veh.lastServiceKm !== undefined && (
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          🔧 Última revisão: {veh.lastServiceKm.toLocaleString('pt-BR')} km (A cada {veh.serviceIntervalKm || 10000} km)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVehicle(veh);
                          setVehiclePlateInput(veh.plate);
                          setVehicleModelInput(veh.model);
                          setLastServiceKmInput(veh.lastServiceKm ? String(veh.lastServiceKm) : '');
                          setServiceIntervalKmInput(veh.serviceIntervalKm ? String(veh.serviceIntervalKm) : '10000');
                        }}
                        className="p-2 text-slate-400 hover:text-blue-900 rounded-lg active:bg-slate-100"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVehicle(veh.id, veh.plate)}
                        className="p-2 text-slate-400 hover:text-red-600 rounded-lg active:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 3. ABA CIDADES & INSTITUIÇÕES */}
        {activeTab === 'places' && (
          <div className="space-y-4">
            {/* Bloco 1: Nova Cidade */}
            <form
              onSubmit={handleSaveCity}
              className="bg-white p-3.5 rounded-2xl shadow-xs border border-slate-200 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-blue-700" />
                  <span>{editingCity ? 'Editar Cidade' : 'Cadastrar Cidade'}</span>
                </span>
                {editingCity && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCity(null);
                      setCityNameInput('');
                    }}
                    className="text-xs text-red-600 font-semibold"
                  >
                    Cancelar
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Nome da cidade (ex: Joinville)..."
                  value={cityNameInput}
                  onChange={(e) => setCityNameInput(e.target.value)}
                  className="flex-1 h-12 px-3 text-sm border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="h-12 px-4 bg-blue-900 text-white rounded-xl font-bold text-xs flex items-center gap-1 shadow-xs active:bg-blue-800 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingCity ? 'Salvar' : 'Adicionar'}</span>
                </button>
              </div>
            </form>

            {/* Bloco 2: Nova Instituição na Cidade Selecionada */}
            <form
              onSubmit={handleSaveInstitution}
              className="bg-white p-3.5 rounded-2xl shadow-xs border border-slate-200 space-y-2.5"
            >
              <span className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-blue-700" />
                <span>Nova Instituição / Hospital</span>
              </span>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-0.5">
                  Cidade Vinculada
                </label>
                <select
                  value={selectedCityForInst}
                  onChange={(e) => setSelectedCityForInst(e.target.value)}
                  className="w-full h-11 px-3 text-sm font-semibold border border-slate-300 rounded-xl bg-slate-50 text-slate-900 focus:bg-white focus:outline-hidden"
                  required
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Nome do hospital ou instituição..."
                  value={instNameInput}
                  onChange={(e) => setInstNameInput(e.target.value)}
                  className="flex-1 h-12 px-3 text-sm border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="h-12 px-4 bg-emerald-600 text-white rounded-xl font-bold text-xs flex items-center gap-1 shadow-xs active:bg-emerald-700 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Cadastrar</span>
                </button>
              </div>
            </form>

            {/* Bloco 3: Listagem agrupada de Cidades e Instituições vinculadas */}
            <div className="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-200 space-y-3">
              <span className="text-xs font-black text-blue-950 uppercase block">
                Cidades e Instituições Cadastradas
              </span>

              <div className="space-y-3">
                {cities.map((city) => {
                  const cityInsts = institutions.filter((i) => i.cityId === city.id);

                  return (
                    <div
                      key={city.id}
                      className="border border-slate-200 rounded-xl p-3 bg-slate-50/60 space-y-2"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-blue-800" />
                          <span className="font-extrabold text-slate-900 text-sm">{city.name}</span>
                          <span className="text-[10px] bg-slate-200 px-1.5 py-0.5 rounded-md font-bold text-slate-600">
                            {cityInsts.length}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCity(city);
                              setCityNameInput(city.name);
                            }}
                            className="p-1 text-slate-400 hover:text-blue-900 rounded-md"
                            title="Editar cidade"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCity(city.id, city.name)}
                            className="p-1 text-slate-400 hover:text-red-600 rounded-md"
                            title="Excluir cidade"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Lista de instituições desta cidade */}
                      {cityInsts.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic pl-1">
                          Nenhuma instituição cadastrada para esta cidade.
                        </p>
                      ) : (
                        <div className="space-y-1 pl-1">
                          {cityInsts.map((inst) => (
                            <div
                              key={inst.id}
                              className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-white border border-slate-200 text-slate-800"
                            >
                              <span className="font-medium truncate pr-2">{inst.name}</span>
                              <button
                                type="button"
                                onClick={() => handleDeleteInstitution(inst.id, inst.name)}
                                className="text-slate-300 hover:text-red-600 active:text-red-700 p-0.5"
                                title="Remover instituição"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
