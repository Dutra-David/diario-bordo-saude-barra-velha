import React, { useState } from 'react';
import { X, Plus, Save } from 'lucide-react';
import type { City } from '../types';
import { saveDriver, saveVehicle, saveCity, saveInstitution } from '../services/db';

type QuickAddType = 'driver' | 'vehicle' | 'city' | 'institution';

interface QuickAddModalProps {
  type: QuickAddType;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newItemId: string) => void;
  cities?: City[];
  preselectedCityId?: string;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  type,
  isOpen,
  onClose,
  onSuccess,
  cities = [],
  preselectedCityId = '',
}) => {
  const [driverName, setDriverName] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [cityName, setCityName] = useState('');
  const [instName, setInstName] = useState('');
  const [instCityId, setInstCityId] = useState(preselectedCityId || (cities[0]?.id ?? ''));

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    if (type === 'driver') {
      if (!driverName.trim()) return;
      await saveDriver({ id, name: driverName.trim(), createdAt: Date.now() });
      setDriverName('');
      onSuccess(id);
    } else if (type === 'vehicle') {
      if (!vehiclePlate.trim() || !vehicleModel.trim()) return;
      await saveVehicle({
        id,
        plate: vehiclePlate.trim().toUpperCase(),
        model: vehicleModel.trim(),
        createdAt: Date.now(),
      });
      setVehiclePlate('');
      setVehicleModel('');
      onSuccess(id);
    } else if (type === 'city') {
      if (!cityName.trim()) return;
      await saveCity({ id, name: cityName.trim(), createdAt: Date.now() });
      setCityName('');
      onSuccess(id);
    } else if (type === 'institution') {
      if (!instName.trim() || !instCityId) return;
      await saveInstitution({
        id,
        name: instName.trim(),
        cityId: instCityId,
        createdAt: Date.now(),
      });
      setInstName('');
      onSuccess(id);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-blue-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-base">
            <Plus className="w-5 h-5 text-amber-300" />
            <span>
              {type === 'driver' && 'Cadastrar Motorista'}
              {type === 'vehicle' && 'Cadastrar Veículo'}
              {type === 'city' && 'Cadastrar Cidade'}
              {type === 'institution' && 'Cadastrar Instituição'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-blue-200 hover:text-white hover:bg-blue-800 transition"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {type === 'driver' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Nome do Motorista
              </label>
              <input
                type="text"
                autoFocus
                required
                placeholder="Ex: João da Silva"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="w-full h-12 px-3 text-base border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
              />
            </div>
          )}

          {type === 'vehicle' && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Placa do Veículo
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  placeholder="Ex: RLK-3E21"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                  className="w-full h-12 px-3 text-base font-mono uppercase border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Modelo / Identificação
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Renault Master Ambulância"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  className="w-full h-12 px-3 text-base border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
                />
              </div>
            </>
          )}

          {type === 'city' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Nome da Cidade
              </label>
              <input
                type="text"
                autoFocus
                required
                placeholder="Ex: Curitiba"
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                className="w-full h-12 px-3 text-base border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
              />
            </div>
          )}

          {type === 'institution' && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Cidade Vinculada
                </label>
                <select
                  value={instCityId}
                  onChange={(e) => setInstCityId(e.target.value)}
                  className="w-full h-12 px-3 text-base border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden bg-white"
                  required
                >
                  <option value="" disabled>Selecione a cidade...</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nome da Instituição / Hospital
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  placeholder="Ex: Policlínica Municipal"
                  value={instName}
                  onChange={(e) => setInstName(e.target.value)}
                  className="w-full h-12 px-3 text-base border-2 border-slate-300 rounded-xl focus:border-blue-700 focus:outline-hidden"
                />
              </div>
            </>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-12 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm active:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 h-12 rounded-xl bg-blue-900 text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-md active:bg-blue-800"
            >
              <Save className="w-4 h-4" />
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
