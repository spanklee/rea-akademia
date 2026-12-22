"use client";

import { formatBytes } from "@/lib/format";
import { asset } from "@/lib/paths";
import { useAssetAvailable } from "@/lib/useAssetAvailable";
import type { AssignmentAttachment } from "@/types";

// Прикачени файлове към задача: PDF/изображение (с проверка дали файлът съществува), линк или бележка.

function FileItem({ a }: { a: AssignmentAttachment }) {
  const isMock = !!a.file?.startsWith("mock://");
  const url = a.file && !isMock ? asset(a.file) : "";
  const state = useAssetAvailable(url || "about:blank");
  const available = !!url && state === "ok";
  return (
    <li className="flex items-center gap-3 rounded-xl bg-paper p-3 ring-1 ring-ink/8">
      <span className="num grid size-9 shrink-0 place-items-center rounded-lg bg-lavender-soft text-[11px] font-bold text-violet-deep">{a.kind === "image" ? "IMG" : "PDF"}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{a.label}</span>
        <span className="num block text-xs text-ink-3">
          {a.sizeBytes ? formatBytes(a.sizeBytes) : "—"}
          {!available && (isMock ? " · качен в демо режим" : state === "checking" ? "" : " · ще бъде качен скоро")}
        </span>
      </span>
      {available ? (
        <a href={url} target="_blank" rel="noopener" className="inline-flex min-h-9 items-center rounded-full bg-card px-3 text-sm font-semibold text-violet-deep ring-1 ring-violet/30 hover:bg-lilac">
          Отвори
        </a>
      ) : (
        <span className="inline-flex min-h-9 items-center rounded-full bg-lilac px-3 text-sm font-semibold text-ink-3" aria-disabled="true">
          Няма файл
        </span>
      )}
    </li>
  );
}

export function AttachmentList({ items }: { items: AssignmentAttachment[] }) {
  if (!items.length) return null;
  return (
    <ul className="space-y-2">
      {items.map((a) =>
        a.kind === "note" ? (
          <li key={a.id} className="rounded-xl bg-lime-soft p-3 text-sm text-ink">
            <span className="font-semibold">{a.label}: </span>
            {a.text}
          </li>
        ) : a.kind === "link" ? (
          <li key={a.id} className="flex items-center gap-3 rounded-xl bg-paper p-3 ring-1 ring-ink/8">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-lavender-soft text-violet-deep" aria-hidden>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
              </svg>
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{a.label}</span>
            {a.url && /^https?:\/\//.test(a.url) ? (
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center rounded-full bg-card px-3 text-sm font-semibold text-violet-deep ring-1 ring-violet/30 hover:bg-lilac">
                Отвори
              </a>
            ) : (
              <span className="text-xs text-ink-3">невалиден адрес</span>
            )}
          </li>
        ) : (
          <FileItem key={a.id} a={a} />
        ),
      )}
    </ul>
  );
}
