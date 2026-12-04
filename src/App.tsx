import React, { useEffect } from 'react';
import { useUIStore } from './stores/useUIStore';
import { useGameStore } from './stores/useGameStore';
import { useSettingsStore } from './stores/useSettingsStore';
import { SplashScreen } from './components/menu/SplashScreen';
import { MainMenu } from './components/menu/MainMenu';
import { PhaserGame } from './game/PhaserGame';
import { ParticleBackground } from './components/common/ParticleBackground';

export const App: React.FC = () => {
  const { view, currentOverlay, openOverlay, closeOverlay } = useUIStore();
  const { setPaused } = useGameStore();
  const { settings, updateSetting } = useSettingsStore();

  // Global ESC key navigation hierarchy
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (view === 'gameplay') {
          if (currentOverlay === 'pause') {
            setPaused(false);
            closeOverlay();
          } else if (currentOverlay !== null) {
            closeOverlay();
          } else {
            setPaused(true);
            openOverlay('pause');
          }
        } else if (view === 'main-menu') {
          if (currentOverlay !== null) {
            closeOverlay();
          }
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [view, currentOverlay, openOverlay, closeOverlay, setPaused]);

  const scanlinesOn = settings.display.scanlinesEnabled;

  return (
    <div className="relative w-full h-full overflow-hidden bg-black p-0 sm:p-1.5 text-love-cream font-pixel-ui">
      {/* CRT Rounded Viewport Screen */}
      <div className="relative w-full h-full overflow-hidden bg-love-midnight sm:rounded-[14px] border border-[#241b38]">
        {/* 16-bit Pixel Starfield in Menu Screens */}
        {view !== 'gameplay' && <ParticleBackground />}

        {/* Main View Switcher */}
        {view === 'splash' && <SplashScreen />}
        {view === 'main-menu' && <MainMenu />}
        {view === 'gameplay' && <PhaserGame />}

        {/* Floating Bottom Keybindings & CRT Toggle Pill (Desktop only) */}
        {view !== 'splash' && (
          <footer
            aria-label="Game Controls"
            className="hidden lg:flex items-center gap-3 px-4 py-1.5 keybindings-bar fixed bottom-3 left-1/2 -translate-x-1/2 z-[55] whitespace-nowrap"
          >
            <div className="flex items-center gap-1.5">
              <span className="key-badge">&#9664; &#9654;</span>
              <span className="key-badge">A D</span>
              <span className="text-[10px] font-sans font-bold tracking-wider text-slate-300 uppercase">MOVE</span>
            </div>
            <div className="w-[1px] h-3.5 bg-white/15" />
            <div className="flex items-center gap-1.5">
              <span className="key-badge">SPACE</span>
              <span className="text-[10px] font-sans font-bold tracking-wider text-slate-300 uppercase">JUMP</span>
            </div>
            <div className="w-[1px] h-3.5 bg-white/15" />
            <div className="flex items-center gap-1.5">
              <span className="key-badge">J</span>
              <span className="text-[10px] font-sans font-bold tracking-wider text-slate-300 uppercase">ATTACK</span>
            </div>
            <div className="w-[1px] h-3.5 bg-white/15" />
            <div className="flex items-center gap-1.5">
              <span className="key-badge">K</span>
              <span className="text-[10px] font-sans font-bold tracking-wider text-slate-300 uppercase">STAFF</span>
            </div>
            <div className="w-[1px] h-3.5 bg-white/15" />
            <div className="flex items-center gap-1.5">
              <span className="key-badge">E</span>
              <span className="text-[10px] font-sans font-bold tracking-wider text-love-gold uppercase">SHIELD</span>
            </div>
            <div className="w-[1px] h-3.5 bg-white/15" />
            <button
              type="button"
              onClick={() => updateSetting('display', { scanlinesEnabled: !scanlinesOn })}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                scanlinesOn
                  ? 'border-love-pink/60 bg-love-pink/20 text-love-pink'
                  : 'border-white/20 bg-white/5 text-slate-400 hover:text-white'
              }`}
              title="Toggle CRT Scanline & Bezel Filter"
            >
              <span className="text-[10px] font-sans font-extrabold tracking-wider uppercase">
                CRT: {scanlinesOn ? 'ON' : 'OFF'}
              </span>
            </button>
          </footer>
        )}

        {/* CRT Scanlines + Monitor Edge Vignette */}
        {scanlinesOn && (
          <>
            <div className="pointer-events-none absolute inset-0 z-[60] crt-scanlines opacity-20" />
            <div className="pointer-events-none absolute inset-0 z-[61] crt-vignette" />
          </>
        )}
      </div>
    </div>
  );
};

export default App;
