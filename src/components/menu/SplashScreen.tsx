import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/useUIStore';
import { audioService } from '../../services/audioService';
import { MissingAssetPlaceholder } from '../common/MissingAssetPlaceholder';
import { assetValidator } from '../../assets/assetValidator';
import { FastForward } from 'lucide-react';

export const SplashScreen: React.FC = () => {
  const { setView } = useUIStore();
  const [progress, setProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasVisited] = useState(() => {
    try {
      return localStorage.getItem('lovebound_visited') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    assetValidator.validateAll();

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsLoaded(true);
          return 100;
        }
        return prev + 5;
      });
    }, 50);

    return () => clearInterval(interval);
  }, []);

  const handleProceed = () => {
    audioService.playSound('button-click');
    try {
      localStorage.setItem('lovebound_visited', 'true');
    } catch {
      // ignore
    }
    setView('main-menu');
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        handleProceed();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <div
      onClick={isLoaded ? handleProceed : undefined}
      className="relative w-full h-full flex flex-col justify-end select-none overflow-hidden cursor-pointer bg-love-midnight"
    >
      {/* Full-Bleed 16-Bit Cliff Heroine Diorama */}
      <div className="absolute inset-0 z-0">
        <MissingAssetPlaceholder
          assetId="branding-bg-splash"
          type="background"
          className="w-full h-full"
        />
        {/* Cinematic bottom gradient scrim for clean readable caption */}
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none" />
      </div>

      {/* Skip button for returning visitors */}
      {hasVisited && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleProceed();
          }}
          className="absolute top-5 right-5 z-20 flex items-center gap-1.5 px-3 py-1.5 pixel-box text-[10px] font-pixel-display text-love-gold hover:text-white"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>SKIP</span>
        </button>
      )}

      {/* Bottom Cinematic Bar (Quote centered + Sleek Progress bottom-right) */}
      <div className="relative z-10 w-full px-6 sm:px-10 pb-6 sm:pb-8 flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4">
        <div className="hidden sm:block w-44" />

        {/* Atmospheric Quote & Press Start */}
        <div className="flex-1 flex flex-col items-center text-center max-w-2xl">
          <p className="font-sans text-sm sm:text-base font-medium tracking-wide text-love-cream drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
            Two hearts bound by starlight &mdash; no shadow or gremlin can tear them apart.
          </p>

          <div className="mt-3 h-9 flex items-center justify-center">
            {isLoaded && (
              <div className="px-4 py-1.5 arcade-cta text-love-cream font-pixel-display text-[10px] sm:text-xs tracking-widest uppercase animate-pulse">
                &#9654; PRESS START / CLICK &#9664;
              </div>
            )}
          </div>
        </div>

        {/* Sleek Bottom-Right Cart Loader */}
        <div className="w-44 flex flex-col items-center sm:items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 bg-love-pink border border-love-cream" />
            <span className="font-pixel-display text-[8px] text-love-gold tracking-widest">
              {isLoaded ? 'READY!' : 'LOADING'}
            </span>
          </div>
          <div className="w-full h-1.5 bg-black/75 border border-love-cream/50 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-love-pink to-love-gold transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between w-full font-pixel-ui text-[9px] text-love-cream/75">
            <span>LOVEBOUND</span>
            <span>{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
