/**
 * Compression côté navigateur pour les photos choisies sur téléphone ou ordinateur.
 * Réduit les dimensions et le poids sans envoyer l'image à un service externe.
 */
export interface CompressedImageResult {
  blob: Blob;
  previewUrl: string;
  fileName: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  mimeType: string;
}

export async function compressImageFile(
  file: File,
  options?: { maxWidth?: number; quality?: number }
): Promise<CompressedImageResult> {
  const maxWidth = options?.maxWidth ?? 1280;
  const quality = options?.quality ?? 0.78;

  if (!file.type.startsWith('image/')) {
    throw new Error('Veuillez sélectionner un fichier image (JPEG, PNG ou WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Impossible de lire cette image.'));
      el.src = objectUrl;
    });

    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Compression indisponible sur cet appareil.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    const preferWebp = typeof canvas.toDataURL === 'function' && canvas.toDataURL('image/webp').startsWith('data:image/webp');
    const mimeType = preferWebp ? 'image/webp' : 'image/jpeg';
    const ext = preferWebp ? 'webp' : 'jpg';

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Échec de la compression de l’image.'))),
        mimeType,
        quality
      );
    });

    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 60) || 'image';
    const previewUrl = URL.createObjectURL(blob);

    return {
      blob,
      previewUrl,
      fileName: `${baseName}-optimise.${ext}`,
      originalBytes: file.size,
      compressedBytes: blob.size,
      width,
      height,
      mimeType,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Lecture de l’image impossible.'));
    };
    reader.onerror = () => reject(new Error('Lecture de l’image impossible.'));
    reader.readAsDataURL(blob);
  });
}
