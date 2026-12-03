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
    }, 55);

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

  const segments = 16;
  const activeSegments = Math.floor((progress / 100) * segments);

  return (
    <div
      onClick={isLoaded ? handleProceed : undefined}
      className="relative w-full h-full flex flex-col items-center justify-center pixel-dither-bg select-none overflow-hidden cursor-pointer"
    >
      {/* Skip button for returning visitors */}
      {hasVisited && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleProceed();
          }}
          className="absolute top-6 right-6 z-20 flex items-center gap-1.5 px-3 py-1.5 pixel-box text-[10px] font-pixel-display text-love-gold hover:text-white"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>SKIP</span>
        </button>
      )}

      {/* Main 16-bit Emblem */}
      <div className="relative z-10 flex flex-col items-center max-w-lg px-6">
        <MissingAssetPlaceholder assetId="branding-logo-main" type="logo" className="mb-8" />

        {/* 16-Bit Segmented Cartridge Loader */}
        <div className="w-64 sm:w-80 flex flex-col items-center gap-2">
          <div className="w-full p-1 bg-love-midnight border-2 border-love-cream grid grid-cols-16 gap-[2px] shadow-[4px_4px_0_#101323]">
            {Array.from({ length: segments }).map((_, i) => (
              <div
                key={i}
                className={`h-3 ${
                  i < activeSegments
                    ? i % 2 === 0
                      ? 'bg-love-pink'
                      : 'bg-love-gold'
                    : 'bg-love-darkPurple'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between w-full text-[10px] font-pixel-display text-love-cream">
            <span>{isLoaded ? 'CART READY!' : 'LOADING ROM...'}</span>
            <span className="text-love-gold">{progress}%</span>
          </div>
        </div>

        {/* Classic Blinking PRESS START */}
        <div className="h-12 mt-6 flex items-center justify-center">
          {isLoaded && (
            <div className="px-4 py-2 pixel-box-gold text-love-gold font-pixel-display text-xs sm:text-sm tracking-widest uppercase animate-pulse-glow">
              &#9654; PRESS START / CLICK &#9664;
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="absolute bottom-4 text-center z-10">
        <p className="font-pixel-ui text-[11px] text-love-softPink/70 tracking-wider">
          LOVEBOUND 16-BIT &bull; VER 0.2.0-RETRO
        </p>
      </div>
    </div>
  );
};
