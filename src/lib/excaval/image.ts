/** Tope de Storage para fotos y soportes (bucket `maquinas`/`soportes`). */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * Reduce una foto del celular (suelen pesar 3–8 MB) a un JPEG de máximo
 * `maxDimension` px por lado antes de subirla: sube rápido con datos móviles.
 */
export function compressImage(file: File, maxDimension = 1600, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Ese archivo no es una foto."));
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      URL.revokeObjectURL(objectUrl);
      if (!ctx) {
        reject(new Error("No se pudo procesar la foto."));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) reject(new Error("No se pudo procesar la foto."));
          else if (blob.size > MAX_UPLOAD_BYTES) reject(new Error("La foto pesa más de 10 MB."));
          else resolve(blob);
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("No se pudo leer la foto. Prueba con otra."));
    };

    img.src = objectUrl;
  });
}
