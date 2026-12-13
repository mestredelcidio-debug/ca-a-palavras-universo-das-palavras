import React from 'react';
import { X, Sparkles } from 'lucide-react';
import { Mission } from '../data/missions';
import { ChapterData } from '../data/chapters';
import { PalavrasEspaciaisPanel } from './PalavrasEspaciaisPanel';

interface MissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  globalMissions: Mission[];
  chapterMissions: Mission[];
  currentChapter: ChapterData;
  onClaimMission: (missionId: string, isChapterMission?: boolean) => void;
  onStartPlaying?: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  isOpen,
  onClose,
  globalMissions,
  chapterMissions,
  currentChapter,
  onClaimMission,
  onStartPlaying,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-3xl bg-slate-900 border-2 border-sky-400/50 p-4 sm:p-5 shadow-2xl flex flex-col max-h-[90vh] text-white relative animate-scaleUp"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-slate-950 shadow-md">
              <Sparkles className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-display font-black text-lg text-white tracking-wide">
                PALAVRAS ESPACIAIS
              </h3>
              <p className="text-[11px] text-sky-300 font-semibold">
                {currentChapter.title}: {currentChapter.subtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-md border border-white/50 active:scale-90 transition-all cursor-pointer"
            title="Fechar Palavras Espaciais"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Aba única: Palavras Espaciais */}
        <div className="my-3 p-1 bg-white/5 rounded-2xl shrink-0">
          <div className="w-full py-2 px-3 rounded-xl text-xs font-display font-black flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PALAVRAS ESPACIAIS</span>
          </div>
        </div>

        {/* Conteúdo completo das missões */}
        <div className="flex-1 overflow-y-auto pr-1">
          <PalavrasEspaciaisPanel
            globalMissions={globalMissions}
            chapterMissions={chapterMissions}
            currentChapter={currentChapter}
            onClaimMission={onClaimMission}
            onStartPlaying={() => {
              onClose();
              onStartPlaying?.();
            }}
          />
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 shrink-0 mt-2">
          <button
            onClick={onClose}
            className="w-full h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center transition-all cursor-pointer"
          >
            Voltar ao Jogo
          </button>
        </div>
      </div>
    </div>
  );
};
