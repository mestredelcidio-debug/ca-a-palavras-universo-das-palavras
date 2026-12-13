import React from 'react';

export interface MissionStage {
  id: string | number;
  title: string;
  subtitle?: string;
  icon?: string;
  x?: number;
  y?: number;
  isReadyToClaim?: boolean;
}

interface MissionJourneyProps {
  stages: MissionStage[];
  currentStageId: string | number;
  completedStageIds: (string | number)[];
  onSelectStage?: (stage: MissionStage) => void;
  eyebrow?: string;
  heading?: string;
  description?: string;
  totalCount?: number;
  completedCount?: number;
}

const positions = [
  { x: 18, y: 88 },
  { x: 42, y: 73 },
  { x: 70, y: 61 },
  { x: 48, y: 46 },
  { x: 23, y: 32 },
  { x: 52, y: 18 },
  { x: 78, y: 7 },
];

export default function MissionJourney({
  stages,
  currentStageId,
  completedStageIds,
  onSelectStage,
  eyebrow = 'SUA JORNADA CÓSMICA',
  heading = 'Uma jornada pelas Palavras',
  description = 'Cada descoberta aproxima você de um novo capítulo dessa grande história.',
  totalCount,
  completedCount,
}: MissionJourneyProps) {
  const total = totalCount ?? stages.length;
  const completed = completedCount ?? completedStageIds.length;
  const progress =
    total > 0
      ? Math.min(100, Math.round((completed / total) * 100))
      : 0;

  return (
    <section className="w-full flex flex-col gap-3 text-white select-none">
      {/* CABEÇALHO */}
      <header className="rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950/90 to-slate-900 border border-amber-400/30 p-4 shadow-xl text-center">
        <div className="inline-flex items-center gap-2 text-[10px] font-black tracking-[0.2em] uppercase text-amber-300 mb-1">
          <span className="text-amber-400">✦</span>
          <span>{eyebrow}</span>
          <span className="text-amber-400">✦</span>
        </div>

        <h1 className="font-display font-black text-lg sm:text-xl text-white tracking-tight">
          {heading}
        </h1>

        <p className="text-[11px] text-sky-100/75 mt-1 leading-relaxed">
          {description}
        </p>

        <div className="mt-3 p-2.5 rounded-xl bg-black/35 border border-white/10">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-sky-200/80 mb-1.5">
            <span>PROGRESSO DA JORNADA</span>
            <strong className="font-mono text-amber-300 text-xs">{progress}%</strong>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-1.5 text-[10px] text-white/65 font-semibold text-right">
            {completed} de {total} etapas conquistadas
          </div>
        </div>
      </header>

      {/* MAPA CINEMATOGRÁFICO */}
      <div className="relative w-full h-[460px] rounded-2xl overflow-hidden border border-sky-400/25 bg-gradient-to-b from-[#060919] via-[#0f172a] to-[#1e1b4b] shadow-2xl">
        {/* Atmosfera */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 78% 12%, rgba(251, 191, 36, 0.22), transparent 42%), radial-gradient(circle at 22% 75%, rgba(56, 189, 248, 0.16), transparent 45%)',
          }}
        />

        {/* Estrelas */}
        <div className="absolute inset-0 journey-stars pointer-events-none" />

        {/* Montanhas */}
        <div className="absolute inset-x-0 bottom-0 h-56 bg-indigo-950/60 journey-mountain-back pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-slate-950/80 journey-mountain-front pointer-events-none" />

        {/* CAMINHO DA JORNADA */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d="M18 88 C5 78 32 78 42 73
               S80 68 70 61
               S20 52 48 46
               S65 37 23 32
               S25 22 52 18
               S75 14 78 7"
            fill="none"
            stroke="rgba(15, 23, 42, 0.85)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          <path
            d="M18 88 C5 78 32 78 42 73
               S80 68 70 61
               S20 52 48 46
               S65 37 23 32
               S25 22 52 18
               S75 14 78 7"
            fill="none"
            stroke="#fbbf24"
            strokeOpacity="0.8"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="journey-path-dash"
          />
        </svg>

        {/* DESTINO FINAL */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-300/35 backdrop-blur-sm pointer-events-none">
          <div className="w-6 h-6 rounded-full bg-amber-400/25 border border-amber-300/60 flex items-center justify-center text-amber-300 text-xs shadow-[0_0_14px_rgba(251,191,36,0.5)]">
            ✦
          </div>
          <div className="leading-tight">
            <span className="block text-[8px] font-black tracking-widest uppercase text-amber-300">
              O GRANDE DESTINO
            </span>
            <strong className="block text-[10px] font-bold text-white">
              Continue sua jornada
            </strong>
          </div>
        </div>

        {/* ETAPAS */}
        {stages.map((stage, index) => {
          const isCompleted = completedStageIds.includes(stage.id);
          const isCurrent = stage.id === currentStageId;
          const isLocked = !isCompleted && !isCurrent;
          const isReady = !!stage.isReadyToClaim;

          const position = positions[index % positions.length];
          const x = stage.x ?? position.x;
          const y = stage.y ?? position.y;

          const labelAlignClass =
            x <= 25
              ? '-translate-x-1/4 items-start text-left'
              : x >= 70
              ? '-translate-x-3/4 items-end text-right'
              : '-translate-x-1/2 items-center text-center';

          return (
            <button
              key={stage.id}
              type="button"
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group focus:outline-none disabled:cursor-not-allowed cursor-pointer"
              style={{
                left: `${x}%`,
                top: `${y}%`,
              }}
              onClick={() => {
                if (!isLocked) onSelectStage?.(stage);
              }}
              disabled={isLocked || !onSelectStage}
              aria-label={`${stage.title} - ${
                isCompleted
                  ? 'Concluída'
                  : isCurrent
                  ? 'Etapa atual'
                  : 'Bloqueada'
              }`}
            >
              {(isCurrent || isReady) && (
                <span
                  className={`absolute left-1/2 top-1/2 w-12 h-12 rounded-full pointer-events-none journey-node-aura ${
                    isReady
                      ? 'bg-emerald-400/40'
                      : 'bg-amber-400/35'
                  }`}
                />
              )}

              <span
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-black border-2 transition-transform group-hover:scale-110 shadow-lg ${
                  isReady
                    ? 'bg-gradient-to-br from-amber-300 via-yellow-400 to-emerald-400 text-slate-950 border-white shadow-amber-400/50 animate-bounce'
                    : isCompleted
                    ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 border-emerald-200 shadow-emerald-500/40'
                    : isCurrent
                    ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 border-white shadow-amber-500/50'
                    : 'bg-slate-800/90 text-slate-400 border-slate-600/80 opacity-85'
                }`}
              >
                {isReady
                  ? '🎁'
                  : isCompleted
                  ? '✓'
                  : isCurrent
                  ? stage.icon || '✦'
                  : '🔒'}
              </span>

              <span
                className={`absolute top-9 left-1/2 ${labelAlignClass} flex flex-col w-max max-w-[120px] px-2 py-1 rounded-lg backdrop-blur-md border shadow-lg pointer-events-none ${
                  isReady
                    ? 'bg-emerald-950/90 border-amber-400/80 text-white'
                    : isCurrent
                    ? 'bg-slate-950/90 border-amber-400/70 text-white'
                    : isCompleted
                    ? 'bg-slate-950/80 border-emerald-400/40 text-white/95'
                    : 'bg-slate-950/75 border-white/10 text-white/60'
                }`}
              >
                <strong className="text-[9px] font-display font-black leading-tight truncate max-w-[106px]">
                  {stage.title}
                </strong>

                {stage.subtitle && (
                  <small className="text-[8px] text-sky-200/80 leading-tight truncate max-w-[106px]">
                    {stage.subtitle}
                  </small>
                )}

                <em
                  className={`not-italic text-[7px] font-black tracking-wider uppercase mt-0.5 ${
                    isReady
                      ? 'text-amber-300'
                      : isCompleted
                      ? 'text-emerald-400'
                      : isCurrent
                      ? 'text-amber-300'
                      : 'text-slate-400'
                  }`}
                >
                  {isReady
                    ? 'TOQUE PARA RESGATAR'
                    : isCompleted
                    ? 'CONQUISTADO'
                    : isCurrent
                    ? 'VOCÊ ESTÁ AQUI'
                    : 'AINDA BLOQUEADO'}
                </em>
              </span>
            </button>
          );
        })}

        {/* BASE DO MAPA */}
        <div className="absolute inset-x-0 bottom-2 z-10 flex items-center justify-center gap-1.5 text-[9px] font-bold tracking-widest uppercase text-amber-200/75 pointer-events-none">
          <span>✦</span>
          <span>CADA ETAPA REVELA UMA NOVA DESCOBERTA</span>
          <span>✦</span>
        </div>
      </div>

      {/* RODAPÉ */}
      <footer className="rounded-2xl bg-slate-950/85 border border-amber-400/25 p-3 shadow-lg">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-lg shrink-0">
            🏆
          </span>
          <div className="min-w-0">
            <strong className="block font-display font-black text-xs text-white">
              Sua história está sendo escrita.
            </strong>
            <p className="text-[11px] text-sky-100/70 leading-snug">
              Continue avançando e descubra o que vem pela frente.
            </p>
          </div>
        </div>
      </footer>
    </section>
  );
}
