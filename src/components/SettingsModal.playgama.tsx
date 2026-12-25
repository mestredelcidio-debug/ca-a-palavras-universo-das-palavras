import React, { useState, useEffect } from 'react';
import { X, Volume2, Music, FileText, HelpCircle, Globe, Check, ArrowLeft, LogOut, Mail, ExternalLink } from 'lucide-react';
import { GameSettings } from '../types/game';
import { SUPPORTED_LANGUAGES, getTranslation } from '../data/translations';
import { playgamaService } from '../services/playgamaService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings
}) => {
  const [subView, setSubView] = useState<'main' | 'language' | 'privacy' | 'support'>('main');
  const externalLinksAllowed = playgamaService.isExternalLinksAllowed();

  const handleClose = () => {
    setSubView('main');
    onClose();
  };

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[370px] rounded-3xl bg-white text-slate-800 shadow-2xl overflow-hidden border-2 border-white/80 flex flex-col animate-scaleUp relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Header with High-Contrast, Ultra-Visible Close Button */}
        <div className="relative bg-gradient-to-r from-sky-600 via-cyan-500 to-sky-600 py-3.5 px-4 text-center shadow-md flex items-center justify-between">
          {/* Back button when inside subviews */}
          {subView !== 'main' ? (
            <button
              onClick={() => setSubView('main')}
              className="w-9 h-9 rounded-full bg-white/25 hover:bg-white/40 text-white flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
              aria-label="Voltar"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.8]" />
            </button>
          ) : (
            <div className="w-9" />
          )}

          <h3 className="font-display font-black text-base sm:text-lg text-white tracking-widest uppercase drop-shadow-sm flex-1 text-center">
            {subView === 'language'
              ? 'IDIOMA'
              : subView === 'privacy'
              ? 'PRIVACIDADE'
              : subView === 'support'
              ? 'SUPORTE'
              : 'CONFIGURAÇÕES'}
          </h3>

          {/* Super Prominent, Red/Amber Close Button with strong border and drop-shadow */}
          <button
            onClick={handleClose}
            className="w-9 h-9 rounded-full bg-rose-500 hover:bg-rose-600 active:scale-90 text-white flex items-center justify-center shadow-lg border-2 border-white ring-2 ring-rose-300 transition-all cursor-pointer"
            aria-label="Fechar Configurações"
            title="Fechar Configurações"
          >
            <X className="w-5 h-5 stroke-[3.5]" />
          </button>
        </div>

        {/* Modal Body */}
        {subView === 'main' && (
          <div className="p-5 flex flex-col gap-3.5 bg-amber-50/20">
            {/* Som Toggle */}
            <div className="flex items-center justify-between px-3 py-1 bg-white/80 rounded-2xl p-2 border border-slate-100 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                  <Volume2 className="w-5 h-5" />
                </div>
                <span className="font-display font-black text-xs sm:text-sm tracking-wide text-slate-800">
                  EFEITOS SONOROS
                </span>
              </div>
              <button
                onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                className={`w-13 h-7 rounded-full transition-colors relative p-0.5 shadow-inner cursor-pointer ${
                  settings.soundEnabled ? 'bg-sky-500' : 'bg-slate-300'
                }`}
                style={{ width: '52px' }}
                aria-label={settings.soundEnabled ? 'Desativar som' : 'Ativar som'}
              >
                <div
                  className={`w-6 h-6 rounded-full bg-white shadow-md transition-transform transform ${
                    settings.soundEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="px-3 py-3 bg-white/80 rounded-2xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-display font-black text-xs tracking-wide text-slate-800 flex items-center gap-2"><Music className="w-4 h-4 text-sky-600" />MÚSICA DE FUNDO</span>
                <div className="flex items-center gap-2">
                <span className={`text-[10px] font-black ${settings.musicEnabled ? 'text-emerald-600' : 'text-slate-400'}`}>{settings.musicEnabled ? 'LIGADA' : 'DESLIGADA'}</span>
                <button
                  onClick={() => onUpdateSettings({ musicEnabled: !settings.musicEnabled })}
                  className={`w-13 h-7 rounded-full transition-colors relative p-0.5 shadow-inner cursor-pointer ${settings.musicEnabled ? 'bg-sky-500' : 'bg-slate-300'}`}
                  style={{ width: '52px' }}
                  aria-label={settings.musicEnabled ? 'Desativar música' : 'Ativar música'}
                >
                  <div className={`w-6 h-6 rounded-full bg-white shadow-md transition-transform transform ${settings.musicEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
                </div>
              </div>
              <label className="flex items-center gap-3 text-[11px] font-bold text-slate-600">
                <span className="w-20">Volume da música</span>
                <input type="range" min="0" max="1" step="0.05" value={settings.musicVolume ?? 0.18}
                  onChange={(event) => onUpdateSettings({ musicVolume: Number(event.target.value) })}
                  className="flex-1 accent-sky-500" />
              </label>
              <label className="flex items-center gap-3 text-[11px] font-bold text-slate-600">
                <span className="w-20">Volume dos efeitos</span>
                <input type="range" min="0" max="1" step="0.05" value={settings.sfxVolume}
                  onChange={(event) => onUpdateSettings({ sfxVolume: Number(event.target.value) })}
                  className="flex-1 accent-sky-500" />
              </label>
            </div>

            {/* Idioma Button */}
            <button
              onClick={() => setSubView('language')}
              className="w-full h-11 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white font-display font-black text-xs tracking-wider flex items-center justify-center gap-2.5 shadow-md shadow-sky-500/25 active:scale-98 transition-all cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>IDIOMA ({SUPPORTED_LANGUAGES.find(l => l.id === settings.language)?.nativeName || 'Português'})</span>
            </button>

            {/* Política de Privacidade Button */}
            <button
              onClick={() => setSubView('privacy')}
              className="w-full h-11 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white font-display font-black text-xs tracking-wider flex items-center justify-center gap-2.5 shadow-md shadow-sky-500/25 active:scale-98 transition-all cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>POLÍTICA DE PRIVACIDADE</span>
            </button>

            {/* E-mail de Suporte Button */}
            <button
              onClick={() => setSubView('support')}
              className="w-full h-11 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-600 hover:to-cyan-600 text-white font-display font-black text-xs tracking-wider flex items-center justify-center gap-2.5 shadow-md shadow-sky-500/25 active:scale-98 transition-all cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>E-MAIL DE SUPORTE</span>
            </button>

            {/* Prominent Footer Close Button - Impossible to miss! */}
            <button
              onClick={handleClose}
              className="w-full h-12 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-display font-black text-xs tracking-widest uppercase flex items-center justify-center gap-2 shadow-lg active:scale-98 transition-all cursor-pointer mt-1"
            >
              <LogOut className="w-4 h-4 text-rose-400 rotate-180" />
              <span>FECHAR CONFIGURAÇÕES</span>
            </button>

            {/* Footer Version Info */}
            <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400 font-bold px-2">
              <span>UNIVERSO DAS PALAVRAS</span>
              <span>v5.0.0 Cósmico</span>
            </div>
          </div>
        )}

        {/* SubView: Language Selection */}
        {subView === 'language' && (
          <div className="p-4 max-h-[380px] overflow-y-auto space-y-1.5">
            {SUPPORTED_LANGUAGES.map(lang => {
              const isSelected = settings.language === lang.id;
              return (
                <button
                  key={lang.id}
                  onClick={() => {
                    onUpdateSettings({ language: lang.id });
                    setSubView('main');
                  }}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition-all active:scale-98 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-50 border-sky-400 text-sky-700 shadow-sm ring-1 ring-sky-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{lang.flag}</span>
                    <div className="text-left">
                      <div className="font-bold">{lang.nativeName}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{lang.name}</div>
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-sky-500 stroke-[3]" />}
                </button>
              );
            })}
          </div>
        )}

        {/* SubView: Privacy Policy */}
        {subView === 'privacy' && (
          <div className="p-4 text-xs text-slate-600 space-y-3 max-h-[320px] overflow-y-auto">
            <h4 className="font-bold text-slate-800 text-sm">Política de Privacidade</h4>
            <p>
              Este jogo valoriza a privacidade dos jogadores. Seu progresso e suas fases concluídas são salvos pelo armazenamento seguro da plataforma.
            </p>
            {externalLinksAllowed && (
              <p>
                Para consultar os termos detalhados e a política de privacidade completa, acesse a página oficial:
              </p>
            )}
            {externalLinksAllowed && (
            <a
              href="https://politicadelxus.mestredotrafego.link/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs border border-sky-200 transition-colors shadow-sm w-full justify-center"
            >
              <span>Abrir Política de Privacidade</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            )}
          </div>
        )}

        {/* SubView: Support */}
        {subView === 'support' && (
          <div className="p-4 text-xs text-slate-600 space-y-3 text-center">
            <Mail className="w-8 h-8 text-sky-500 mx-auto" />
            <h4 className="font-bold text-slate-800 text-sm">Email de Suporte</h4>
            <p>
              Precisa de ajuda com alguma fase, tem dúvidas ou sugestões?
            </p>
            {externalLinksAllowed ? (
            <a
              href="mailto:Suporte.Delxus@gmail.com"
              className="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 font-mono text-xs font-bold border border-sky-200 transition-colors shadow-sm block break-all"
            >
              Suporte.Delxus@gmail.com
            </a>
            ) : (
              <p className="text-slate-500">O contato externo não está disponível nesta plataforma.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
