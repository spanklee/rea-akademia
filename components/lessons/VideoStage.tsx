"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ActiveIndicator } from "@/components/ui/TabPills";
import { SketchAxes, SketchGeometry } from "@/components/ui/NotebookArt";
import { Tilt } from "@/components/ui/Tilt";
import { cn, formatDate } from "@/lib/format";
import type { Lesson } from "@/types";

// 16:9 „сцена“ за урока — без реална камера и без външна видео платформа.
//  • live       → пулсиращ индикатор „На живо от стаята“ и „Влез в часа“
//  • ready      → визуална симулация на плейър (пускане, превъртане, скорост)
//  • processing → спокойно състояние с насочване към материалите
// Когато бъде свързана платформа, само тази компонента ще се смени с истински <video>/embed по lesson.videoUrl.

function clock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

function LockNote({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", className)}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
      Защитен запис само за курса
    </span>
  );
}

/** Фон на сцената: тъмна „дъска“ с фина сетка и ред от записките. */
function Board({ lesson, children }: { lesson: Lesson; children: React.ReactNode }) {
  return (
    <Tilt max={2.5}>
    <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-card)] bg-night text-white shadow-lift ring-1 ring-black/20">
      <div
        aria-hidden
        className="absolute inset-0 opacity-60 [background-image:linear-gradient(rgb(255_255_255/.05)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.05)_1px,transparent_1px)] [background-size:28px_28px]"
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />
      <p aria-hidden className="pointer-events-none absolute left-[6%] top-[12%] max-w-[70%] font-serif text-[clamp(14px,2.4vw,22px)] italic text-white/35">
        {lesson.notes[0]}
      </p>
      {/geometr|триъгъл|фигур/i.test(lesson.topic) ? (
        <SketchGeometry className="pointer-events-none absolute bottom-[18%] right-[5%] w-[26%] text-white opacity-[0.14]" />
      ) : (
        <SketchAxes className="pointer-events-none absolute bottom-[18%] right-[5%] w-[28%] text-white opacity-[0.14]" />
      )}
      {children}
    </div>
    </Tilt>
  );
}

export function VideoStage({ lesson, onShowMaterials }: { lesson: Lesson; onShowMaterials: () => void }) {
  if (lesson.status === "live") return <LiveStage lesson={lesson} />;
  if (lesson.status === "processing") {
    return (
      <Board lesson={lesson}>
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <div className="max-w-md">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-night-2 ring-1 ring-white/10" aria-hidden>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" opacity=".35" />
                <path d="M12 7v5l3 2" />
              </svg>
            </span>
            <p className="mt-4 text-lg font-bold">Записът се обработва</p>
            <p className="mt-1 text-[15px] leading-relaxed text-on-dark-muted">Междувременно прегледайте записките и материалите.</p>
            <button
              type="button"
              onClick={onShowMaterials}
              className="mt-5 inline-flex min-h-11 items-center rounded-full bg-lime px-5 font-semibold text-on-lime hover:bg-lime-press"
            >
              Към материалите и записките
            </button>
          </div>
        </div>
      </Board>
    );
  }
  return <ReplayStage lesson={lesson} />;
}

function LiveStage({ lesson }: { lesson: Lesson }) {
  const [joined, setJoined] = useState(false);
  return (
    <Board lesson={lesson}>
      <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-sm font-semibold">
        <span className="relative flex size-2.5" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-75" />
          <span className="relative inline-flex size-2.5 rounded-full bg-live" />
        </span>
        На живо от стаята
      </div>
      <div className="absolute inset-0 grid place-items-center p-6 text-center">
        <div className="max-w-md">
          <p className="text-xl font-bold">{lesson.title}</p>
          <p className="num mt-1 text-[15px] text-on-dark-muted">
            {formatDate(lesson.date)} · от {lesson.startTime} · около {lesson.durationMin} мин
          </p>
          {joined ? (
            <p role="status" className="mt-5 rounded-2xl bg-night-2 p-4 text-[15px] leading-relaxed ring-1 ring-white/10">
              Демо: тук ще се отвори видео връзката към стаята, щом бъде свързана платформата за излъчване.
            </p>
          ) : (
            <>
              <p className="mt-3 text-[15px] leading-relaxed text-on-dark-muted">Часът тече в момента. Влезте с камера по желание — въпросите се задават в чата на часа.</p>
              <Button className="mt-5" variant="lime" size="lg" onClick={() => setJoined(true)}>
                Влез в часа
              </Button>
            </>
          )}
        </div>
      </div>
      <LockNote className="absolute bottom-4 right-4 text-on-dark-muted" />
    </Board>
  );
}

const SPEEDS = [1, 1.5, 2] as const;

function ReplayStage({ lesson }: { lesson: Lesson }) {
  const duration = lesson.durationMin * 60;
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const last = useRef<number | null>(null);
  const speedId = useId();
  // Краят се извежда от t, а не се задава в updater-а: setT остава чиста функция.
  const ended = t >= duration;
  const running = playing && !ended;

  // Симулация на възпроизвеждане (няма реален видеофайл на този етап).
  useEffect(() => {
    if (!running) {
      last.current = null;
      return;
    }
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = last.current == null ? 0 : (now - last.current) / 1000;
      last.current = now;
      setT((x) => Math.min(duration, x + dt * speed));
    }, 250);
    return () => window.clearInterval(id);
  }, [running, speed, duration]);

  function toggle() {
    if (running) return setPlaying(false);
    if (ended) setT(0); // повторно пускане от началото
    setPlaying(true);
  }

  const pct = (t / duration) * 100;
  const chapters = lesson.chapters ?? [];
  const current = chapters.reduce<number>((acc, c, i) => (t >= c.at ? i : acc), 0);
  const chapterId = useId();

  function jump(at: number) {
    setT(Math.min(at, duration));
  }

  return (
    <div>
      <Board lesson={lesson}>
        <button
          type="button"
          onClick={toggle}
          className="absolute inset-0 grid place-items-center"
          aria-label={running ? "Пауза" : ended ? "Пусни отначало" : "Пусни записа"}
        >
          {!running && (
            <span className="grid size-16 place-items-center rounded-full bg-white/90 text-night shadow-lift transition-transform hover:scale-105 sm:size-20">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
            </span>
          )}
        </button>
        <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold">
          {running ? "Възпроизвеждане (симулация)" : ended ? "Записът приключи" : "Запис на урока"}
        </div>
        <LockNote className="pointer-events-none absolute right-4 top-4 rounded-full bg-black/55 px-3 py-1 text-white" />

        {/* Контроли */}
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-3 sm:p-4">
          {chapters.length > 0 && (
            <p className="pointer-events-none truncate text-xs font-semibold text-white/80">
              Глава {current + 1}/{chapters.length} · {chapters[current]?.title}
            </p>
          )}
          <div className="relative">
          <input
            type="range"
            min={0}
            max={duration}
            step={1}
            value={Math.round(t)}
            onChange={(e) => setT(Number(e.target.value))}
            aria-label="Позиция в записа"
            aria-valuetext={`${clock(t)} от ${clock(duration)}`}
            className="h-1.5 w-full cursor-pointer accent-lime"
            style={{ background: `linear-gradient(90deg,var(--color-lime) ${pct}%,rgb(255 255 255/.25) ${pct}%)` }}
          />
          {chapters.slice(1).map((c) => (
            <span key={c.at} aria-hidden className="pointer-events-none absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded bg-white/70" style={{ left: `${(c.at / duration) * 100}%` }} />
          ))}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggle}
              className="grid size-9 place-items-center rounded-full bg-white/15 hover:bg-white/25"
              aria-label={running ? "Пауза" : "Пусни"}
            >
              {running ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
              )}
            </button>
            <button type="button" onClick={() => setT((x) => Math.max(0, x - 15))} className="num rounded-full px-2 py-1 text-xs font-semibold hover:bg-white/15" aria-label="15 секунди назад">
              −15 s
            </button>
            <button type="button" onClick={() => setT((x) => Math.min(duration, x + 15))} className="num rounded-full px-2 py-1 text-xs font-semibold hover:bg-white/15" aria-label="15 секунди напред">
              +15 s
            </button>
            <span className="num text-sm">
              {clock(t)} / {clock(duration)}
            </span>
            <span className="flex-1" />
            <div role="radiogroup" aria-label="Скорост" className="inline-flex rounded-full bg-white/15 p-0.5">
              {SPEEDS.map((v) => {
                const on = v === speed;
                return (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setSpeed(v)}
                    className={cn(
                      "num relative min-h-8 rounded-full px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-lime",
                      on ? "text-night" : "text-white/80 hover:text-white",
                    )}
                  >
                    {on && <ActiveIndicator layoutId={speedId} className="bg-white/90 shadow-none" />}
                    <span className="relative">{v}×</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Board>
      {chapters.length > 0 && (
        <nav aria-label="Глави на записа" className="mt-4">
          <p className="mb-2 text-sm font-semibold text-ink">Ключови моменти</p>
          <ol className="pattern-dots grid gap-1.5 rounded-2xl bg-paper p-2 ring-1 ring-ink/8 sm:grid-cols-2">
            {chapters.map((c, i) => {
              const on = i === current;
              return (
                <li key={c.at}>
                  <button
                    type="button"
                    onClick={() => jump(c.at)}
                    aria-current={on ? "step" : undefined}
                    className={cn(
                      "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--focus-ring)",
                      on ? "text-violet-deep" : "text-ink hover:bg-card",
                    )}
                  >
                    {on && <ActiveIndicator layoutId={chapterId} className="rounded-xl bg-card shadow-float-sm" />}
                    <span className={cn("num relative shrink-0 rounded-full px-2 py-0.5 text-xs font-bold", on ? "bg-violet text-on-violet" : "bg-lilac text-ink-3 group-hover:text-ink")}>{clock(c.at)}</span>
                    <span className="relative min-w-0 truncate font-semibold">{c.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}
      <p className="mt-2 text-sm text-ink-3">
        Демо плейър: показва как ще изглежда записът. Реалният видеофайл ще се зарежда от защитен адрес, достъпен само за записаните в курса.
      </p>
    </div>
  );
}
