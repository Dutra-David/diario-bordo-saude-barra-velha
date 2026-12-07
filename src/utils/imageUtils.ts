/**
 * Utilitários para compressão e manipulação de fotos de avarias.
 * Garante que fotos tiradas no celular fiquem leves (~100-200kb)
 * sem travar o IndexedDB, o WebView ou a geração de PDF.
 * Inclui validação de quota e limites de armazenamento.
 */

export const MAX_IMAGE_DIMENSION = 1200;
export const JPEG_QUALITY = 0.7;
export const MAX_PHOTOS_PER_TRIP = 50;
export const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
export const QUOTA_WARNING_THRESHOLD = 0.8; // 80%

export interface QuotaInfo {
  usage: number;
  quota: number;
  percentage: number;
  isNearLimit: boolean;
  isOverLimit: boolean;
}

export async function compressImageFile(
  file: File,
  maxDimension = MAX_IMAGE_DIMENSION,
  quality = JPEG_QUALITY
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler arquivo da foto'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Erro ao carregar imagem para compressão'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível inicializar canvas'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        
        // Validar tamanho final
        const sizeBytes = Math.round((dataUrl.length * 3) / 4); // base64 ~33% overhead
        if (sizeBytes > MAX_PHOTO_SIZE_BYTES) {
          // Tentar com qualidade menor
          const reducedQuality = Math.max(0.3, quality * 0.7);
          const retryDataUrl = canvas.toDataURL('image/jpeg', reducedQuality);
          const retrySize = Math.round((retryDataUrl.length * 3) / 4);
          if (retrySize > MAX_PHOTO_SIZE_BYTES) {
            reject(new Error(`Foto muito grande (${Math.round(sizeBytes / 1024)}KB). Máximo: ${MAX_PHOTO_SIZE_BYTES / 1024}KB`));
            return;
          }
          resolve(retryDataUrl);
          return;
        }
        
        resolve(dataUrl);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  // Tipo MIME
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Formato não suportado. Use JPG, PNG ou WebP.' };
  }

  // Tamanho original (antes da compressão)
  if (file.size > 50 * 1024 * 1024) { // 50MB raw
    return { valid: false, error: 'Arquivo muito grande. Máximo 50MB.' };
  }

  return { valid: true };
}

export async function checkStorageQuota(): Promise<QuotaInfo> {
  if (!('storage' in navigator) || !('estimate' in navigator.storage)) {
    return {
      usage: 0,
      quota: 0,
      percentage: 0,
      isNearLimit: false,
      isOverLimit: false,
    };
  }

  try {
    const estimate = await navigator.storage.estimate();
    const usage = estimate.usage || 0;
    const quota = estimate.quota || 0;
    const percentage = quota > 0 ? usage / quota : 0;

    return {
      usage,
      quota,
      percentage,
      isNearLimit: percentage >= QUOTA_WARNING_THRESHOLD,
      isOverLimit: percentage >= 1,
    };
  } catch {
    return {
      usage: 0,
      quota: 0,
      percentage: 0,
      isNearLimit: false,
      isOverLimit: false,
    };
  }
}

export function countTripPhotos(trip: { damageCheck?: { photos?: string[] }; patientAttendance?: { photos?: string[] } }): number {
  let count = 0;
  if (trip.damageCheck?.photos) count += trip.damageCheck.photos.length;
  if (trip.patientAttendance?.photos) count += trip.patientAttendance.photos.length;
  return count;
}

export function canAddPhotoToTrip(
  trip: { damageCheck?: { photos?: string[] }; patientAttendance?: { photos?: string[] } },
  photoType: 'damage' | 'patient'
): { allowed: boolean; reason?: string } {
  const currentCount = countTripPhotos(trip);
  
  if (currentCount >= MAX_PHOTOS_PER_TRIP) {
    return {
      allowed: false,
      reason: `Limite de ${MAX_PHOTOS_PER_TRIP} fotos por viagem atingido.`,
    };
  }

  return { allowed: true };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function getPhotoTypeLabel(type: 'damage' | 'patient'): string {
  return type === 'damage' ? 'Avaria' : 'Não Comparecimento';
}
