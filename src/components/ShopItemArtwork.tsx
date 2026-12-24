import React from 'react';
import { resolveAssetUrl } from '../utils/platform';

import shopHeroImg from '../assets/images/shop_cosmic_hero_1797202984975.jpg';
import cosmicWandImg from '../assets/images/item_cosmic_wand_1797202984629.jpg';
import orbitalTelescopeImg from '../assets/images/item_orbital_telescope_1797202985761.jpg';
import supernovaFlareImg from '../assets/images/item_supernova_flare_1797202985762.jpg';
import starShieldImg from '../assets/images/item_star_shield_1797202987133.jpg';
import astralCompassImg from '../assets/images/item_astral_compass_1797202986025.jpg';

import universoBannerImg from '../assets/images/universo_banner_1790823371795.jpg';
import cosmosNebulaImg from '../assets/images/cosmos_nebula_bg_1790823307384.jpg';
import cosmosSupernovaImg from '../assets/images/cosmos_supernova_bg_1790823345703.jpg';
import cosmosGalaxyImg from '../assets/images/cosmos_galaxy_bg_1790823320260.jpg';
import cosmosAuroraImg from '../assets/images/cosmos_aurora_bg_1790823358918.jpg';

import marsHorizonImg from '../assets/images/theme_mars_horizon_1797203577657.jpg';
import blackHoleImg from '../assets/images/theme_black_hole_1797203578117.jpg';
import futureCityImg from '../assets/images/theme_future_city_1797203577065.jpg';
import europaTempleImg from '../assets/images/theme_europa_temple_1797203576757.jpg';
import crystalEclipseImg from '../assets/images/theme_crystal_eclipse_1797203577616.jpg';
import pandoraStormImg from '../assets/images/theme_pandora_storm_1797203577625.jpg';

export const SHOP_COSMIC_HERO_IMAGE = shopHeroImg;

const ITEM_IMAGE_MAP: Record<string, string> = {
  varinha_magica: cosmicWandImg,
  radar_letras: orbitalTelescopeImg,
  visao_raiox: supernovaFlareImg,
  escudo_protecao: starShieldImg,
  bussola_direcao: astralCompassImg,
};

const THEME_IMAGE_MAP: Record<string, string> = {
  tropical: universoBannerImg,
  praia: cosmosNebulaImg,
  sunset: cosmosSupernovaImg,
  carnaval: cosmosGalaxyImg,
  'aurora-nebular': cosmosAuroraImg,
  'marte-vermelho': marsHorizonImg,
  'buraco-negro': blackHoleImg,
  'cidade-futurista': futureCityImg,
};

const THEME_DIPTYCH_MAP: Record<string, { src: string; side: 'left' | 'right' }> = {
  'oceano-celeste': { src: europaTempleImg, side: 'left' },
  'templo-antigo': { src: europaTempleImg, side: 'right' },
  'cristal-prisma': { src: crystalEclipseImg, side: 'left' },
  'lua-sangue': { src: crystalEclipseImg, side: 'right' },
  'jardim-alienigena': { src: pandoraStormImg, side: 'left' },
  tempestade: { src: pandoraStormImg, side: 'right' },
};

interface ShopItemArtworkProps {
  id: string;
  linkedId?: string;
  category: 'powerup' | 'mode' | 'theme' | 'avatar';
  name: string;
  imagePath?: string;
  imageIndex?: number;
}

const renderModeConsumableArtwork = (id: string, name: string) => {
  switch (id) {
    case 'extintor_abismo':
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <linearGradient id="abismo-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#071e44" />
              <stop offset="100%" stopColor="#03091a" />
            </linearGradient>
            <linearGradient id="abismo-tank" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#075985" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#abismo-bg)" />
          <circle cx="58" cy="18" r="16" fill="#22d3ee" opacity="0.2" />
          <path d="M12 64 Q40 52 68 64 L68 80 L12 80 Z" fill="#0c4a6e" opacity="0.7" />
          <rect x="29" y="25" width="22" height="36" rx="7" fill="url(#abismo-tank)" stroke="#bae6fd" strokeWidth="1.8" />
          <rect x="34" y="18" width="12" height="8" rx="2" fill="#e0f2fe" />
          <path d="M40 18 L40 13 L53 13 L56 17" fill="none" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M29 36 H51 M29 49 H51" stroke="#082f49" strokeWidth="1.5" opacity="0.6" />
          <circle cx="40" cy="42.5" r="5" fill="#fef08a" />
          <path d="M40 39 V43 L43 44.5" stroke="#0c4a6e" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M55 21 L66 15 M58 25 L70 23 M56 29 L66 32" stroke="#67e8f9" strokeWidth="2" strokeLinecap="round" />
          <circle cx="17" cy="21" r="1.5" fill="#fff" />
          <circle cx="66" cy="44" r="1.2" fill="#67e8f9" />
        </svg>
      );

    case 'dica_primeiras_letras':
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <radialGradient id="cegas-bg" cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#4c1d95" />
              <stop offset="100%" stopColor="#0f0722" />
            </radialGradient>
            <linearGradient id="cegas-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#cegas-bg)" />
          <circle cx="40" cy="40" r="24" fill="#a855f7" opacity="0.18" />
          <polygon points="40,12 46,24 58,24 49,33 52,45 40,38 28,45 31,33 22,24 34,24" fill="#facc15" opacity="0.2" />
          <rect x="21" y="21" width="38" height="38" rx="10" fill="#1e1b4b" stroke="url(#cegas-gold)" strokeWidth="2.4" />
          <circle cx="40" cy="35" r="7" fill="url(#cegas-gold)" />
          <path d="M36 40 L33 52 H47 L44 40 Z" fill="url(#cegas-gold)" />
          <path d="M16 18 L24 24 M64 18 L56 24 M16 62 L24 56 M64 62 L56 56" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
          <circle cx="40" cy="35" r="2.6" fill="#31105f" />
        </svg>
      );

    case 'oculos_magico':
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <linearGradient id="oculos-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c0519" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="lens-l" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#7e22ce" />
            </linearGradient>
            <linearGradient id="lens-r" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#oculos-bg)" />
          <circle cx="40" cy="40" r="26" fill="#ec4899" opacity="0.16" />
          <path d="M14 34 L21 25 M66 34 L59 25" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="13" y="32" width="22" height="17" rx="6" fill="url(#lens-l)" stroke="#fbcfe8" strokeWidth="2.2" />
          <rect x="45" y="32" width="22" height="17" rx="6" fill="url(#lens-r)" stroke="#a5f3fc" strokeWidth="2.2" />
          <path d="M35 39 Q40 35 45 39" fill="none" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M17 36 L25 45 M49 36 L57 45" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          <circle cx="24" cy="20" r="2" fill="#fde047" />
          <circle cx="58" cy="59" r="1.6" fill="#67e8f9" />
          <path d="M40 16 L41.5 20 L45.5 21.5 L41.5 23 L40 27 L38.5 23 L34.5 21.5 L38.5 20 Z" fill="#fef08a" />
        </svg>
      );

    case 'desarmador_bombas':
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <radialGradient id="bomb-bg" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#7f1d1d" />
              <stop offset="100%" stopColor="#140709" />
            </radialGradient>
            <radialGradient id="bomb-core" cx="38%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="60%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          <rect width="80" height="80" fill="url(#bomb-bg)" />
          <circle cx="38" cy="45" r="17" fill="url(#bomb-core)" stroke="#94a3b8" strokeWidth="1.6" />
          <rect x="33" y="24" width="10" height="6" rx="2" fill="#cbd5e1" />
          <path d="M38 24 C38 15 48 14 54 18" fill="none" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="56" cy="18" r="4" fill="#fde047" />
          <path d="M56 11 V14 M56 22 V25 M49 18 H52 M60 18 H63" stroke="#fb923c" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="38" cy="45" r="6" fill="#ef4444" opacity="0.85" />
          <circle cx="38" cy="45" r="2.5" fill="#fef08a" />
          <path d="M46 53 L64 35 M49 58 L67 40" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="47" cy="60" r="3.5" fill="none" stroke="#e2e8f0" strokeWidth="2" />
          <circle cx="56" cy="60" r="3.5" fill="none" stroke="#e2e8f0" strokeWidth="2" />
        </svg>
      );

    case 'revelador_vogais':
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <linearGradient id="vogais-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#78350f" />
              <stop offset="100%" stopColor="#180a02" />
            </linearGradient>
            <linearGradient id="vogais-gem" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#vogais-bg)" />
          <circle cx="40" cy="40" r="26" fill="#fbbf24" opacity="0.16" />
          <polygon points="40,13 58,29 52,58 28,58 22,29" fill="url(#vogais-gem)" stroke="#fef9c3" strokeWidth="2" />
          <polygon points="40,13 50,33 40,58 30,33" fill="#fde047" opacity="0.45" />
          <path d="M35 45 L40 29 L45 45 M36.8 40 H43.2" fill="none" stroke="#451a03" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="25" r="2" fill="#fde047" />
          <circle cx="64" cy="22" r="2.2" fill="#fef08a" />
          <circle cx="62" cy="60" r="1.8" fill="#fb923c" />
        </svg>
      );

    case 'tempo_extra_fase':
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <linearGradient id="tempo-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7c2d12" />
              <stop offset="100%" stopColor="#1c0805" />
            </linearGradient>
            <linearGradient id="tempo-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#tempo-bg)" />
          <circle cx="40" cy="40" r="24" fill="#fb923c" opacity="0.18" />
          <rect x="24" y="16" width="32" height="5" rx="2.5" fill="url(#tempo-gold)" />
          <rect x="24" y="59" width="32" height="5" rx="2.5" fill="url(#tempo-gold)" />
          <path d="M28 21 C28 33 38 36 38 40 C38 44 28 47 28 59 H52 C52 47 42 44 42 40 C42 36 52 33 52 21 Z" fill="#0f172a" fillOpacity="0.65" stroke="#fed7aa" strokeWidth="2" />
          <path d="M31 25 H49 C47 31 42 35 40 37 C38 35 33 31 31 25 Z" fill="#38bdf8" />
          <path d="M32 58 C34 52 38 49 40 48 C42 49 46 52 48 58 Z" fill="#fde047" />
          <circle cx="62" cy="24" r="7" fill="#22c55e" stroke="#dcfce7" strokeWidth="1.5" />
          <path d="M62 20.5 V27.5 M58.5 24 H65.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'dicionario_rapido':
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <linearGradient id="dict-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#134e4a" />
              <stop offset="100%" stopColor="#041b2d" />
            </linearGradient>
            <linearGradient id="dict-cover" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#dict-bg)" />
          <circle cx="40" cy="40" r="24" fill="#14b8a6" opacity="0.2" />
          <rect x="20" y="17" width="38" height="46" rx="5" fill="url(#dict-cover)" stroke="#99f6e4" strokeWidth="2" />
          <rect x="20" y="17" width="8" height="46" rx="3" fill="#0f766e" />
          <rect x="24" y="55" width="34" height="6" rx="2" fill="#f8fafc" />
          <circle cx="43" cy="36" r="10" fill="#042f2e" stroke="#5eead4" strokeWidth="1.8" />
          <ellipse cx="43" cy="36" rx="4.5" ry="10" fill="none" stroke="#5eead4" strokeWidth="1.4" />
          <path d="M33 36 H53 M35 31 H51 M35 41 H51" stroke="#5eead4" strokeWidth="1.2" />
          <path d="M47 17 V25 L50.5 22.5 L54 25 V17 Z" fill="#facc15" />
        </svg>
      );

    case 'escudo_vidas_extras':
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <linearGradient id="vidas-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#881337" />
              <stop offset="100%" stopColor="#1a0511" />
            </linearGradient>
            <linearGradient id="vidas-heart" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#vidas-bg)" />
          <path d="M40 13 L62 22 V41 C62 55 51 64 40 68 C29 64 18 55 18 41 V22 Z" fill="#0f172a" fillOpacity="0.6" stroke="#34d399" strokeWidth="2.6" />
          <path d="M40 53 C40 53 26 44 26 34 C26 29.5 29.5 26 33.8 26 C36.7 26 39 27.6 40 29.8 C41 27.6 43.3 26 46.2 26 C50.5 26 54 29.5 54 34 C54 44 40 53 40 53 Z" fill="url(#vidas-heart)" stroke="#ffe4e6" strokeWidth="1.6" />
          <circle cx="24" cy="24" r="3" fill="#6ee7b7" />
          <circle cx="56" cy="24" r="3" fill="#6ee7b7" />
        </svg>
      );

    case 'estabilizador_grid':
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <linearGradient id="grid-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f3f5c" />
              <stop offset="100%" stopColor="#061224" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#grid-bg)" />
          <g stroke="#22d3ee" strokeWidth="1.2" opacity="0.45">
            <rect x="17" y="17" width="46" height="46" rx="6" fill="#082f49" />
            <line x1="32" y1="17" x2="32" y2="63" />
            <line x1="48" y1="17" x2="48" y2="63" />
            <line x1="17" y1="32" x2="63" y2="32" />
            <line x1="17" y1="48" x2="63" y2="48" />
          </g>
          <polygon points="40,21 53,31 48,54 32,54 27,31" fill="#06b6d4" stroke="#cffafe" strokeWidth="2" />
          <rect x="33" y="37" width="14" height="12" rx="3" fill="#facc15" />
          <path d="M36 37 V33 C36 30.5 44 30.5 44 33 V37" fill="none" stroke="#fef08a" strokeWidth="2.4" />
          <circle cx="40" cy="43" r="1.8" fill="#082f49" />
        </svg>
      );

    case 'bonus_chefao_30s':
    default:
      return (
        <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
          <defs>
            <linearGradient id="boss-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7c2d12" />
              <stop offset="50%" stopColor="#450a0a" />
              <stop offset="100%" stopColor="#090514" />
            </linearGradient>
            <linearGradient id="boss-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#boss-bg)" />
          <circle cx="40" cy="42" r="24" fill="#f59e0b" opacity="0.2" />
          <path d="M21 31 L27 17 L35 26 L40 14 L45 26 L53 17 L59 31 Z" fill="url(#boss-gold)" stroke="#fef9c3" strokeWidth="1.5" />
          <circle cx="40" cy="46" r="16" fill="#0f172a" stroke="url(#boss-gold)" strokeWidth="3" />
          <circle cx="40" cy="46" r="11" fill="#1e293b" stroke="#fb923c" strokeWidth="1" />
          <path d="M40 39 V46 L46 49" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="40" cy="46" r="2" fill="#f43f5e" />
        </svg>
      );
  }
};

const renderThemeSceneArtwork = (_id: string, name: string) => (
  <svg viewBox="0 0 80 80" role="img" aria-label={name} className="h-full w-full">
    <defs>
      <radialGradient id="void-bg" cx="65%" cy="35%" r="75%">
        <stop offset="0%" stopColor="#312e81" />
        <stop offset="55%" stopColor="#0f172a" />
        <stop offset="100%" stopColor="#020617" />
      </radialGradient>
    </defs>
    <rect width="80" height="80" fill="url(#void-bg)" />
    <path d="M5 62 Q40 42 75 56" fill="none" stroke="#6366f1" strokeWidth="10" opacity="0.18" />
    <circle cx="52" cy="30" r="13" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
    <path d="M47 18 A13 13 0 0 1 56 42 A10 10 0 0 0 47 18 Z" fill="#e2e8f0" opacity="0.7" />
    <ellipse cx="52" cy="30" rx="22" ry="5" transform="rotate(-18 52 30)" fill="none" stroke="#cbd5e1" strokeWidth="1.6" opacity="0.7" />
    <circle cx="16" cy="18" r="1.5" fill="#fff" />
    <circle cx="24" cy="48" r="1.8" fill="#cbd5e1" />
    <circle cx="67" cy="60" r="1.5" fill="#fff" />
    <circle cx="18" cy="64" r="1.2" fill="#818cf8" />
    <path d="M22 25 L23.5 29 L27.5 30.5 L23.5 32 L22 36 L20.5 32 L16.5 30.5 L20.5 29 Z" fill="#f8fafc" />
  </svg>
);

export const ShopItemArtwork: React.FC<ShopItemArtworkProps> = ({
  id,
  linkedId,
  category,
  name,
  imagePath,
  imageIndex = 0,
}) => {
  const resolvedId = linkedId || id;

  if (category === 'avatar' && imagePath) {
    return (
      <div
        role="img"
        aria-label={name}
        className="h-full w-full bg-no-repeat"
        style={{
          backgroundImage: `url(${resolveAssetUrl(imagePath)})`,
          backgroundSize: '500% 400%',
          backgroundPosition: `${(imageIndex % 5) * 25}% ${Math.floor(imageIndex / 5) * (100 / 3)}%`,
        }}
      />
    );
  }

  if (category === 'powerup' && ITEM_IMAGE_MAP[resolvedId]) {
    return (
      <img
        src={ITEM_IMAGE_MAP[resolvedId]}
        alt={name}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
    );
  }

  if (category === 'mode') {
    return renderModeConsumableArtwork(resolvedId, name);
  }

  if (category === 'theme') {
    const themeImg = THEME_IMAGE_MAP[resolvedId];
    if (themeImg) {
      return (
        <img
          src={themeImg}
          alt={name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      );
    }
    const diptych = THEME_DIPTYCH_MAP[resolvedId];
    if (diptych) {
      return (
        <div className="relative h-full w-full overflow-hidden">
          <img
            src={diptych.src}
            alt={name}
            referrerPolicy="no-referrer"
            className={`absolute top-0 h-[102%] w-[206%] max-w-none object-cover ${
              diptych.side === 'left' ? 'left-0 object-left' : 'right-0 object-right'
            }`}
          />
        </div>
      );
    }
    return renderThemeSceneArtwork(resolvedId, name);
  }

  return null;
};
