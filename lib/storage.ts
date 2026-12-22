import { ACADEMY } from "@/data/academy";
import type { DocKind } from "@/types";

/**
 * Качване на документи при записване.
 *
 * Ако са зададени NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY,
 * файлът се качва в Supabase Storage (bucket „enrollments“) чрез REST API.
 * Иначе работи mock режим: симулира прогрес и връща път, без да изпраща данни никъде.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const BUCKET = "enrollments";

export const STORAGE_MODE: "supabase" | "mock" = SUPABASE_URL && SUPABASE_KEY ? "supabase" : "mock";

export interface UploadResult {
  path: string;
}

export class UploadError extends Error {}

export function validateFile(file: File): string | null {
  const okType =
    (ACADEMY.upload.mime as readonly string[]).includes(file.type) || /\.(pdf|jpe?g|png)$/i.test(file.name);
  if (!okType) return "Позволени са само PDF, JPG и PNG файлове.";
  if (file.size > ACADEMY.upload.maxMb * 1024 * 1024) return `Файлът е по-голям от ${ACADEMY.upload.maxMb} MB.`;
  if (file.size === 0) return "Файлът е празен.";
  return null;
}

function safeName(name: string): string {
  const dot = name.lastIndexOf(".");
  const ext = dot > -1 ? name.slice(dot).toLowerCase() : "";
  return `${Date.now()}${ext}`;
}

export async function uploadDocument(
  requestId: string,
  kind: DocKind,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<UploadResult> {
  return uploadAt(`${requestId}/${kind}-${safeName(file.name)}`, file, onProgress);
}

/** Качване на решение или материал към задача „За следващия път“ (папка assignments/ в същия bucket). */
export async function uploadAssignmentFile(assignmentId: string, role: "solution" | "material", file: File, onProgress?: (pct: number) => void): Promise<UploadResult> {
  return uploadAt(`assignments/${assignmentId}/${role}-${safeName(file.name)}`, file, onProgress);
}

async function uploadAt(path: string, file: File, onProgress?: (pct: number) => void): Promise<UploadResult> {
  const err = validateFile(file);
  if (err) throw new UploadError(err);

  if (STORAGE_MODE === "supabase") {
    // Supabase Storage REST: POST /storage/v1/object/{bucket}/{path}
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${encodeURI(path)}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY!,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": file.type || "application/octet-stream",
        "x-upsert": "false",
      },
      body: file,
    });
    if (!res.ok) throw new UploadError("Неуспешно качване. Опитайте отново.");
    onProgress?.(100);
    return { path: `${BUCKET}/${path}` };
  }

  // Mock: симулираме мрежово качване.
  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    await new Promise((r) => setTimeout(r, 90 + Math.random() * 60));
    onProgress?.(Math.round((i / steps) * 100));
  }
  return { path: `mock://${BUCKET}/${path}` };
}
