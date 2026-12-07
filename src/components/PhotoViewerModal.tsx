import React, { useState } from 'react';
import { X, Trash2, ZoomIn, AlertTriangle, Eye } from 'lucide-react';

interface PhotoViewerModalProps {
  photos: string[];
  title?: string;
  onRemovePhoto?: (index: number) => void;
  canRemove?: boolean;
}

export const PhotoGalleryWithViewer: React.FC<PhotoViewerModalProps> = ({
  photos,
  title = 'Fotos Anexadas',
  onRemovePhoto,
  canRemove = true,
}) => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [photoIndexToDelete, setPhotoIndexToDelete] = useState<number | null>(null);

  if (photos.length === 0) return null;

  return (
    <div className="space-y-2 mt-2">
      <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-0.5">
        <span>{title} ({photos.length})</span>
        <span className="text-[10px] text-blue-700">Toque na foto para ampliar</span>
      </div>

      {/* Grid de miniaturas */}
      <div className="grid grid-cols-3 gap-2">
        {photos.map((photoUrl, pIdx) => (
          <div
            key={pIdx}
            className="relative aspect-square rounded-xl overflow-hidden border-2 border-slate-300 bg-slate-100 shadow-2xs group"
          >
            {/* Toque na foto para ampliar (NÃO apaga a foto!) */}
            <button
              type="button"
              onClick={() => setSelectedPhotoIndex(pIdx)}
              className="w-full h-full block focus:outline-hidden"
              title="Toque para ampliar e visualizar"
            >
              <img
                src={photoUrl}
                alt={`Foto ${pIdx + 1}`}
                className="w-full h-full object-cover transition-transform group-active:scale-105"
              />
              <div className="absolute inset-0 bg-black/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <ZoomIn className="w-5 h-5 text-white drop-shadow-md" />
              </div>
            </button>

            {/* Botão de Lixeira - separado e com confirmação obrigatória */}
            {canRemove && onRemovePhoto && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotoIndexToDelete(pIdx);
                }}
                className="absolute top-1.5 right-1.5 w-7 h-7 bg-red-600/90 hover:bg-red-700 text-white rounded-full flex items-center justify-center shadow-md active:scale-90 transition"
                title="Excluir foto"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* MODAL 1: VISUALIZADOR DE FOTO EM TELA CHEIA (SEM RISCO DE EXCLUIR) */}
      {selectedPhotoIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex flex-col justify-between p-3 animate-in fade-in">
          <div className="flex items-center justify-between text-white pb-2">
            <span className="text-sm font-bold">
              Visualizando Foto {selectedPhotoIndex + 1} de {photos.length}
            </span>
            <button
              type="button"
              onClick={() => setSelectedPhotoIndex(null)}
              className="p-2 rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95 transition"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center overflow-auto p-2">
            <img
              src={photos[selectedPhotoIndex]}
              alt="Foto ampliada"
              className="max-h-[75vh] max-w-full object-contain rounded-xl shadow-2xl"
            />
          </div>

          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => setSelectedPhotoIndex(null)}
              className="h-12 px-8 bg-white text-slate-900 rounded-xl font-extrabold text-sm shadow-lg active:scale-95"
            >
              Fechar Visualização
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: CONFIRMAÇÃO DE EXCLUSÃO DE FOTO (PREVINE ACIDENTES) */}
      {photoIndexToDelete !== null && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in zoom-in-95">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border-2 border-red-200 space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h4 className="text-base font-extrabold text-slate-900">
                Excluir esta foto?
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Você tem certeza que quer jogar fora esta foto? Esta ação não pode ser desfeita.
              </p>
            </div>

            {/* Miniatura de confirmação */}
            <div className="w-24 h-24 mx-auto rounded-xl overflow-hidden border border-slate-300">
              <img
                src={photos[photoIndexToDelete]}
                alt="Foto a excluir"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPhotoIndexToDelete(null)}
                className="h-12 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm rounded-xl active:scale-95 transition"
              >
                Não, manter
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onRemovePhoto && photoIndexToDelete !== null) {
                    onRemovePhoto(photoIndexToDelete);
                  }
                  setPhotoIndexToDelete(null);
                }}
                className="h-12 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl active:scale-95 shadow-md flex items-center justify-center gap-1.5 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>Sim, excluir</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
