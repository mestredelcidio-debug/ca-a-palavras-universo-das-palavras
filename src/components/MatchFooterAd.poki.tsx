import React, { useEffect, useRef, useState } from 'react';
import { pokiService } from '../services/pokiService';

/**
 * Poki in-game display ad placement.
 * The SDK fills this reserved footer slot when an eligible display impression exists.
 * No third-party ad network is loaded in the Poki build.
 */
export const MatchFooterAd: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasAd, setHasAd] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let mounted = true;
    void pokiService.displayAd(container, '728x90', (rendered) => {
      if (mounted) setHasAd(rendered);
    });

    return () => {
      mounted = false;
      pokiService.destroyAd(container);
    };
  }, []);

  return (
    <div
      className="w-full shrink-0 flex items-center justify-center overflow-hidden bg-slate-950/90 px-1 z-30"
      aria-label="Espaço para anúncio da Poki"
      style={{
        height: hasAd ? '96px' : '0px',
        minHeight: hasAd ? '96px' : '0px',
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
};
