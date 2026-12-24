import React, { useEffect, useRef, useState } from 'react';
import { shouldUseThirdPartyWebAds, isPokiWeb } from '../utils/platform';
import { pokiService } from '../services/pokiService';

/**
 * Poki: SDK-served in-game display ad in a reserved footer slot.
 * Standard web: existing Adcash banner. Android: AdMob owns its own placement.
 */
export const MatchFooterAd: React.FC = () => {
  const pokiEnabled = isPokiWeb();
  const thirdPartyWebEnabled = shouldUseThirdPartyWebAds();
  const containerRef = useRef<HTMLDivElement>(null);
  const [pokiAdRendered, setPokiAdRendered] = useState(false);
  const [scale, setScale] = useState(0.48);

  useEffect(() => {
    if (!pokiEnabled || !containerRef.current) return;
    const container = containerRef.current;
    let mounted = true;

    void pokiService.displayAd(container, '728x90', (hasAd) => {
      if (mounted) setPokiAdRendered(hasAd);
    });

    return () => {
      mounted = false;
      pokiService.destroyAd(container);
    };
  }, [pokiEnabled]);

  // Compute responsive scale for the existing 728px standard-web banner.
  useEffect(() => {
    if (!thirdPartyWebEnabled) return;
    const updateScale = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth || 360;
        const computedScale = Math.min(0.55, Math.max(0.42, (width - 12) / 728));
        setScale(computedScale);
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [thirdPartyWebEnabled]);

  if (pokiEnabled) {
    return (
      <div
        className="w-full shrink-0 flex items-center justify-center overflow-hidden bg-slate-950/90 px-1 z-30"
        aria-label="Espaço para anúncio da Poki"
        style={{
          height: pokiAdRendered ? '96px' : '0px',
          minHeight: pokiAdRendered ? '96px' : '0px',
          transition: 'height 180ms ease',
        }}
      >
        <div
          ref={containerRef}
          className="flex w-full items-center justify-center overflow-hidden"
          style={{ width: '728px', maxWidth: '100%', height: '90px' }}
        />
      </div>
    );
  }

  if (!thirdPartyWebEnabled) return null;

  // Adcash is retained only for the separate standard-web build.
  const adHtml = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=728, user-scalable=no">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: 728px;
        height: 90px;
        overflow: hidden;
        background: transparent;
        display: flex;
        justify-content: center;
        align-items: center;
      }
    </style>
    <script id="aclib" type="text/javascript" src="https://acscdn.com/script/aclib.js"></script>
  </head>
  <body>
    <div>
      <script type="text/javascript">
        aclib.runBanner({ zoneId: '12259722' });
      </script>
    </div>
  </body>
</html>`;

  return (
    <div
      ref={containerRef}
      className="w-full shrink-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md border-t border-white/15 px-1 py-1 z-30 shadow-2xl mt-auto"
    >
      <div
        className="w-full flex items-center justify-center overflow-hidden relative"
        style={{ height: `${Math.round(90 * scale)}px` }}
      >
        <div
          className="origin-center flex items-center justify-center"
          style={{ width: '728px', height: '90px', transform: `scale(${scale})` }}
        >
          <iframe
            title="Anúncio durante a partida"
            srcDoc={adHtml}
            width="728"
            height="90"
            scrolling="no"
            frameBorder="0"
            style={{
              border: 'none',
              overflow: 'hidden',
              width: '728px',
              height: '90px',
              background: 'transparent'
            }}
          />
        </div>
      </div>
    </div>
  );
};
