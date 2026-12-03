import React, { useState } from 'react';
import { ModalWrapper } from '../common/ModalWrapper';
import { FantasyButton } from '../common/FantasyButton';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { audioService } from '../../services/audioService';
import { Volume2, Monitor, Gamepad2, Accessibility, Sliders, RotateCcw } from 'lucide-react';
import { KeyBindings } from '../../types/settings';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SettingsTab = 'audio' | 'display' | 'gameplay' | 'controls' | 'accessibility';

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('audio');
  const [rebindingAction, setRebindingAction] = useState<keyof KeyBindings | null>(null);
  const { settings, updateSetting, resetToDefaults } = useSettingsStore();

  const handleKeyRebind = (e: React.KeyboardEvent, action: keyof KeyBindings) => {
    e.preventDefault();
    e.stopPropagation();
    updateSetting('controls', {
      keyBindings: {
        ...settings.controls.keyBindings,
        [action]: e.code,
      },
    });
    setRebindingAction(null);
    audioService.playSound('button-click');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      updateSetting('display', { fullscreen: true });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      updateSetting('display', { fullscreen: false });
    }
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="SYSTEM OPTIONS"
      subtitle="16-Bit Audio, CRT Display &amp; Key Config"
      maxWidth="max-w-4xl"
    >
      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-4 mb-5 border-b-2 border-love-secondaryPurple/60">
        {[
          { id: 'audio', label: 'Audio', icon: Volume2 },
          { id: 'display', label: 'Display', icon: Monitor },
          { id: 'gameplay', label: 'Gameplay', icon: Sliders },
          { id: 'controls', label: 'Controls', icon: Gamepad2 },
          { id: 'accessibility', label: 'Access', icon: Accessibility },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                audioService.playSound('button-hover');
                setActiveTab(tab.id as SettingsTab);
              }}
              className={`flex items-center gap-2 px-3 py-2 font-pixel-display text-[10px] uppercase border-2 transition-colors ${
                isActive
                  ? 'bg-love-pink text-love-midnight border-love-cream shadow-[3px_3px_0_#101323]'
                  : 'bg-love-darkPurple text-love-softPink border-love-secondaryPurple hover:border-love-pink hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="space-y-4 min-h-[280px] text-xs">
        {activeTab === 'audio' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">MUTE CHIPTUNE AUDIO</span>
                <p className="text-xs text-love-softPink/80 mt-1">Silence all 16-bit synth music and SFX</p>
              </div>
              <input
                type="checkbox"
                checked={settings.audio.muted}
                onChange={(e) => updateSetting('audio', { muted: e.target.checked })}
                className="w-5 h-5 accent-love-pink cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-pixel-display text-[10px]">
                <span>MASTER VOLUME</span>
                <span className="text-love-gold">{settings.audio.masterVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.audio.masterVolume}
                onChange={(e) => updateSetting('audio', { masterVolume: Number(e.target.value) })}
                className="w-full accent-love-pink cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-pixel-display text-[10px]">
                <span>BGM SEQUENCER</span>
                <span className="text-love-gold">{settings.audio.musicVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.audio.musicVolume}
                onChange={(e) => updateSetting('audio', { musicVolume: Number(e.target.value) })}
                className="w-full accent-love-pink cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-pixel-display text-[10px]">
                <span>RETRO SFX</span>
                <span className="text-love-gold">{settings.audio.sfxVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.audio.sfxVolume}
                onChange={(e) => updateSetting('audio', { sfxVolume: Number(e.target.value) })}
                className="w-full accent-love-pink cursor-pointer"
              />
            </div>
          </div>
        )}

        {activeTab === 'display' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">CRT SCANLINES</span>
                <p className="text-xs text-love-softPink/80 mt-1">Classic 16-bit television scanline filter</p>
              </div>
              <input
                type="checkbox"
                checked={settings.display.scanlinesEnabled}
                onChange={(e) => updateSetting('display', { scanlinesEnabled: e.target.checked })}
                className="w-5 h-5 accent-love-pink cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">FULLSCREEN</span>
                <p className="text-xs text-love-softPink/80 mt-1">Expand 16:9 pixel viewport</p>
              </div>
              <FantasyButton size="sm" variant="secondary" onClick={toggleFullscreen}>
                Toggle
              </FantasyButton>
            </div>

            <div className="space-y-2">
              <span className="font-pixel-display text-[10px]">EFFECT QUALITY</span>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => updateSetting('display', { graphicsQuality: q })}
                    className={`py-2 px-3 font-pixel-display text-[10px] uppercase border-2 ${
                      settings.display.graphicsQuality === q
                        ? 'bg-love-pink text-love-midnight border-love-cream'
                        : 'bg-love-midnight text-love-cream/70 border-love-secondaryPurple'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">PIXEL PARTICLES</span>
                <p className="text-xs text-love-softPink/80 mt-1">Fireflies and burst sparks</p>
              </div>
              <input
                type="checkbox"
                checked={settings.display.particlesEnabled}
                onChange={(e) => updateSetting('display', { particlesEnabled: e.target.checked })}
                className="w-5 h-5 accent-love-pink cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">SCREEN SHAKE</span>
                <p className="text-xs text-love-softPink/80 mt-1">Impact tremors during hits &amp; dominance</p>
              </div>
              <input
                type="checkbox"
                checked={settings.display.screenShake}
                onChange={(e) => updateSetting('display', { screenShake: e.target.checked })}
                className="w-5 h-5 accent-love-pink cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-pixel-display text-[10px]">
                <span>BRIGHTNESS</span>
                <span className="text-love-gold">{settings.display.brightness}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="150"
                value={settings.display.brightness}
                onChange={(e) => updateSetting('display', { brightness: Number(e.target.value) })}
                className="w-full accent-love-pink cursor-pointer"
              />
            </div>
          </div>
        )}

        {activeTab === 'gameplay' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <span className="font-pixel-display text-[10px]">DIFFICULTY</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'easy', label: 'STORY', desc: 'Reduced damage' },
                  { id: 'normal', label: 'ARCADE', desc: 'Balanced 16-bit' },
                  { id: 'hard', label: 'HEROIC', desc: 'Fierce enemies' },
                ].map((diff) => (
                  <button
                    key={diff.id}
                    onClick={() => updateSetting('gameplay', { difficulty: diff.id as 'easy' | 'normal' | 'hard' })}
                    className={`p-3 text-left border-2 ${
                      settings.gameplay.difficulty === diff.id
                        ? 'bg-love-secondaryPurple border-love-pink'
                        : 'bg-love-midnight border-love-secondaryPurple/40'
                    }`}
                  >
                    <p className="font-pixel-display text-[10px] text-love-cream">{diff.label}</p>
                    <p className="text-[11px] text-love-softPink/80 mt-1">{diff.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="font-pixel-display text-[10px]">DIALOGUE TEXT SPEED</span>
              <div className="grid grid-cols-4 gap-2">
                {(['slow', 'normal', 'fast', 'instant'] as const).map((spd) => (
                  <button
                    key={spd}
                    onClick={() => updateSetting('gameplay', { dialogueSpeed: spd })}
                    className={`py-2 px-2 font-pixel-display text-[10px] uppercase border-2 ${
                      settings.gameplay.dialogueSpeed === spd
                        ? 'bg-love-pink text-love-midnight border-love-cream'
                        : 'bg-love-midnight text-love-cream/70 border-love-secondaryPurple'
                    }`}
                  >
                    {spd}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">SHRINE AUTO-SAVE</span>
                <p className="text-xs text-love-softPink/80 mt-1">Save automatically at checkpoints</p>
              </div>
              <input
                type="checkbox"
                checked={settings.gameplay.autoSave}
                onChange={(e) => updateSetting('gameplay', { autoSave: e.target.checked })}
                className="w-5 h-5 accent-love-pink cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">DAMAGE NUMBERS</span>
                <p className="text-xs text-love-softPink/80 mt-1">Show retro pixel numbers on hit</p>
              </div>
              <input
                type="checkbox"
                checked={settings.gameplay.showDamageNumbers}
                onChange={(e) => updateSetting('gameplay', { showDamageNumbers: e.target.checked })}
                className="w-5 h-5 accent-love-pink cursor-pointer"
              />
            </div>
          </div>
        )}

        {activeTab === 'controls' && (
          <div className="space-y-4">
            <p className="text-xs text-love-softPink/90">
              Click any key slot and press a new key to rebind.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
              {[
                { action: 'moveLeft', label: 'MOVE LEFT' },
                { action: 'moveRight', label: 'MOVE RIGHT' },
                { action: 'jump', label: 'JUMP' },
                { action: 'attackBasic', label: 'MELEE STRIKE' },
                { action: 'attackStaff', label: 'STAFF BOLT' },
                { action: 'dodge', label: 'DODGE DASH' },
                { action: 'companionAbility', label: 'PRINCESS SHIELD' },
                { action: 'dominanceUltimate', label: 'DOMINANCE ULT' },
                { action: 'pause', label: 'PAUSE' },
              ].map(({ action, label }) => {
                const isRebinding = rebindingAction === action;
                const currentBinding = settings.controls.keyBindings[action as keyof KeyBindings];

                return (
                  <div
                    key={action}
                    className="flex items-center justify-between p-2.5 bg-love-midnight border-2 border-love-secondaryPurple"
                  >
                    <span className="text-[10px] font-pixel-display text-love-cream">{label}</span>
                    {isRebinding ? (
                      <input
                        type="text"
                        autoFocus
                        onKeyDown={(e) => handleKeyRebind(e, action as keyof KeyBindings)}
                        onBlur={() => setRebindingAction(null)}
                        placeholder="KEY..."
                        className="w-24 px-2 py-1 text-[10px] text-center bg-love-pink text-love-midnight font-pixel-display outline-none animate-pulse"
                      />
                    ) : (
                      <button
                        onClick={() => setRebindingAction(action as keyof KeyBindings)}
                        className="px-2.5 py-1 text-[10px] font-pixel-display bg-love-darkPurple border border-love-gold text-love-gold hover:border-love-pink"
                      >
                        {currentBinding.replace('Key', '').replace('Left', '')}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">VIRTUAL D-PAD &amp; BUTTONS</span>
                <p className="text-xs text-love-softPink/80 mt-1">Show SNES-style touch controls in gameplay</p>
              </div>
              <input
                type="checkbox"
                checked={settings.controls.touchControlsEnabled}
                onChange={(e) => updateSetting('controls', { touchControlsEnabled: e.target.checked })}
                className="w-5 h-5 accent-love-pink cursor-pointer"
              />
            </div>
          </div>
        )}

        {activeTab === 'accessibility' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">REDUCE MOTION</span>
                <p className="text-xs text-love-softPink/80 mt-1">Disable animations and screen shake</p>
              </div>
              <input
                type="checkbox"
                checked={settings.accessibility.reduceMotion}
                onChange={(e) => updateSetting('accessibility', { reduceMotion: e.target.checked })}
                className="w-5 h-5 accent-love-pink cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 pixel-box">
              <div>
                <span className="font-pixel-display text-[11px] text-love-cream">HIGH CONTRAST</span>
                <p className="text-xs text-love-softPink/80 mt-1">Maximize text and border legibility</p>
              </div>
              <input
                type="checkbox"
                checked={settings.accessibility.highContrast}
                onChange={(e) => updateSetting('accessibility', { highContrast: e.target.checked })}
                className="w-5 h-5 accent-love-pink cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-pixel-display text-[10px]">
                <span>UI SCALE</span>
                <span className="text-love-gold">{settings.accessibility.uiScale}%</span>
              </div>
              <input
                type="range"
                min="80"
                max="120"
                value={settings.accessibility.uiScale}
                onChange={(e) => updateSetting('accessibility', { uiScale: Number(e.target.value) })}
                className="w-full accent-love-pink cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <span className="font-pixel-display text-[10px]">DIALOGUE TEXT SIZE</span>
              <div className="grid grid-cols-3 gap-2">
                {(['small', 'medium', 'large'] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => updateSetting('accessibility', { textSize: sz })}
                    className={`py-2 px-3 font-pixel-display text-[10px] uppercase border-2 ${
                      settings.accessibility.textSize === sz
                        ? 'bg-love-pink text-love-midnight border-love-cream'
                        : 'bg-love-midnight text-love-cream/70 border-love-secondaryPurple'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-5 mt-5 border-t-2 border-love-secondaryPurple/60 flex items-center justify-between">
        <button
          onClick={resetToDefaults}
          className="flex items-center gap-1.5 text-[10px] font-pixel-display text-love-softPink/80 hover:text-love-cream"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>DEFAULTS</span>
        </button>

        <FantasyButton size="sm" variant="primary" onClick={onClose}>
          SAVE &amp; CLOSE
        </FantasyButton>
      </div>
    </ModalWrapper>
  );
};
