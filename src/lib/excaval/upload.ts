"use client";

import { createClient } from "@/lib/supabase/client";
import type { UploadedSupport } from "./actions";
import { compressImage, MAX_UPLOAD_BYTES } from "./image";

/**
 * Sube una foto (reducida en el celular) o un PDF al bucket privado `soportes`,
 * en la carpeta de la empresa. Devuelve la ruta para colgarla de la cuenta.
 */
export async function uploadSupport(file: File, orgId: string): Promise<UploadedSupport> {
  const isPdf = file.type === "application/pdf";
  if (!isPdf && !file.type.startsWith("image/")) {
    throw new Error("Ese archivo no es una foto ni un PDF.");
  }
  if (isPdf && file.size > MAX_UPLOAD_BYTES) {
    throw new Error("El PDF pesa más de 10 MB.");
  }
  const body: Blob = isPdf ? file : await compressImage(file);
  const key = `${orgId}/${crypto.randomUUID()}.${isPdf ? "pdf" : "jpg"}`;
  const mime = isPdf ? "application/pdf" : "image/jpeg";
  const { error } = await createClient()
    .storage.from("soportes")
    .upload(key, body, { contentType: mime, upsert: false });
  if (error) throw new Error("No se pudo subir la foto. Puede superar 10 MB o fallar la señal.");
  return { key, mime, size: body.size };
}
