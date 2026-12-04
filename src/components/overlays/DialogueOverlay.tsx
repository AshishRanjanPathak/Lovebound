import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/useUIStore';
import { useGameStore } from '../../stores/useGameStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { TERRITORY_STAGE_CONFIGS } from '../../data/territories';
import { MissingAssetPlaceholder } from '../common/MissingAssetPlaceholder';
import { audioService } from '../../services/audioService';
import { X, FastForward } from 'lucide-react';

export const DialogueOverlay: React.FC = () => {
  const { activeDialogue, activeDialogueIndex, nextDialogue, setDialogue } = useUIStore();
  const { currentTerritoryId } = useGameStore();
  const { settings } = useSettingsStore();

  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);

  const currentNode = activeDialogue?.nodes[activeDialogueIndex];

  const getSpeedMs = () => {
    switch (settings.gameplay.dialogueSpeed) {
      case 'slow':
        return 38;
      case 'fast':
        return 10;
      case 'instant':
        return 0;
      case 'normal':
      default:
        return 20;
    }
  };

  useEffect(() => {
    if (!currentNode) return;

    if (settings.gameplay.dialogueSpeed === 'instant') {
      setDisplayedText(currentNode.text);
      setIsTyping(false);
      return;
    }

    setDisplayedText('');
    setIsTyping(true);

    let charIndex = 0;
    const speed = getSpeedMs();
    const fullText = currentNode.text;

    const timer = window.setInterval(() => {
      charIndex++;
      setDisplayedText(fullText.slice(0, charIndex));

      if (charIndex % 4 === 0) {
        audioService.playSound('button-hover');
      }

      if (charIndex >= fullText.length) {
        window.clearInterval(timer);
        setIsTyping(false);
      }
    }, speed);

    return () => window.clearInterval(timer);
  }, [currentNode, settings.gameplay.dialogueSpeed]);

  const handleAdvance = () => {
    if (!currentNode) return;
    if (isTyping) {
      setDisplayedText(currentNode.text);
      setIsTyping(false);
      audioService.playSound('button-hover');
    } else {
      audioService.playSound('button-click');
      nextDialogue();
    }
  };

  useEffect(() => {
    if (!activeDialogue) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleAdvance();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        setDialogue(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDialogue, isTyping, currentNode]);

  if (!activeDialogue || !currentNode) return null;

  const terrId = activeDialogue.territoryId || currentTerritoryId || 'gremlin-woods';
  const stageCfg = TERRITORY_STAGE_CONFIGS[terrId];
  const bgAssetId = `env-${terrId}-bg`;
  const bossPortraitId = stageCfg.boss.portraitAssetId;

  const isVillainSpeaking =
    currentNode.speaker === 'hata' || currentNode.speaker === 'bunny' || currentNode.speaker === 'rishi';
  const isRayveeSpeaking = currentNode.speaker === 'heroine';
  const isMoiraSpeaking = currentNode.speaker === 'princess';

  const momentLabel =
    activeDialogue.sceneMoment === 'victory'
      ? 'VICTORY EPILOGUE'
      : activeDialogue.sceneMoment === 'mid'
        ? 'MID-STAGE INTERLUDE'
        : 'CHAPTER OPENING';

  const speakerBadgeClass =
    currentNode.speaker === 'heroine'
      ? 'bg-love-pink text-love-midnight'
      : currentNode.speaker === 'princess'
        ? 'bg-love-gold text-love-midnight'
        : currentNode.speaker === 'bunny'
          ? 'bg-fuchsia-500 text-white'
          : currentNode.speaker === 'rishi'
            ? 'bg-amber-500 text-love-midnight'
            : 'bg-emerald-400 text-love-midnight';

  const handleSkip = (e: React.MouseEvent) => {
    e.stopPropagation();
    audioService.playSound('menu-close');
    setDialogue(null);
  };

  const totalNodes = activeDialogue.nodes.length;

  return (
    <div
      onClick={handleAdvance}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-love-midnight/90 backdrop-blur-[2px] select-none cursor-pointer"
    >
      {/* 16:9 Retro Story Panel Frame (Mustache-Protocol Comic Cutscene Layout) */}
      <div className="relative w-full max-w-4xl aspect-video max-h-[88vh] overflow-hidden border-[3px] border-love-cream/85 bg-love-midnight shadow-[0_14px_45px_rgba(0,0,0,0.85)]">
        {/* Realm Illustrated Backdrop */}
        <div className="absolute inset-0">
          <MissingAssetPlaceholder assetId={bgAssetId} type="background" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-love-midnight/90 via-love-midnight/25 to-love-midnight/75" />
        </div>

        {/* Top Bar: Chapter Beat Pill + Circular Close [X] */}
        <div className="relative z-20 flex items-center justify-between px-3 pt-2.5 sm:px-5 sm:pt-4">
          <div className="px-2.5 py-1 bg-love-midnight/85 border border-love-gold/80 font-pixel-display text-[7px] sm:text-[9px] text-love-gold shadow-[2px_2px_0_#101323]">
            {momentLabel} &bull; {activeDialogue.title.toUpperCase()}
          </div>

          <button
            type="button"
            onClick={handleSkip}
            aria-label="Close cutscene"
            className="w-8 h-8 rounded-full bg-black/70 border border-white/40 text-white hover:border-love-pink hover:text-love-pink flex items-center justify-center transition-colors"
            title="Skip Story"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Comic Crisp White Speech Bubble + Directional Pointer */}
        <div className="relative z-20 px-3 sm:px-8 pt-2 sm:pt-4 flex justify-center">
          <div
            className={`relative w-full max-w-xl bg-[#FFF4EB] text-[#101323] border-[3px] border-[#101323] shadow-[5px_5px_0_#101323] px-3.5 py-2.5 sm:px-5 sm:py-3.5 ${
              isVillainSpeaking ? 'sm:ml-14' : 'sm:mr-14'
            }`}
          >
            {/* Speaker Name Tag */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className={`px-2 py-0.5 font-pixel-display text-[7px] sm:text-[9px] border border-[#101323] ${speakerBadgeClass}`}>
                {currentNode.speakerName.toUpperCase()}
              </span>
              <span className="font-pixel-display text-[7px] text-[#55306F]">
                {activeDialogueIndex + 1}/{totalNodes}
              </span>
            </div>

            {/* Typewriter Comic Dialogue Text */}
            <p className="font-pixel-display text-[8px] sm:text-[11px] leading-relaxed tracking-wide min-h-[38px] sm:min-h-[48px] text-[#101323]">
              {displayedText}
              {isTyping && <span className="inline-block w-2 h-3 ml-1 bg-love-pink animate-pulse" />}
            </p>

            {/* Pixel Speech Tail Pointing Toward Active Speaker */}
            <div
              className={`absolute -bottom-3 w-4 h-4 bg-[#FFF4EB] border-r-[3px] border-b-[3px] border-[#101323] rotate-45 ${
                isVillainSpeaking ? 'right-10' : 'left-10'
              }`}
            />
          </div>
        </div>

        {/* Bottom Staged Actors Row: Heroine Duo (Left) vs Domain Boss (Right) */}
        <div className="absolute inset-x-0 bottom-8 sm:bottom-11 z-10 px-4 sm:px-8 flex items-end justify-between pointer-events-none">
          {/* Left: Rayvee & Princess Moira */}
          <div className="flex items-end gap-2 sm:gap-3">
            <div
              className={`transition-all duration-200 ${
                isRayveeSpeaking ? '-translate-y-1.5 scale-105 opacity-100' : 'opacity-85'
              }`}
            >
              <div
                className={`w-16 h-16 sm:w-28 sm:h-28 border-2 bg-love-midnight overflow-hidden shadow-[4px_4px_0_#101323] ${
                  isRayveeSpeaking ? 'border-love-pink ring-2 ring-love-pink/60' : 'border-love-cream/60'
                }`}
              >
                <MissingAssetPlaceholder assetId="heroine-portrait-normal" type="portrait" className="w-full h-full" />
              </div>
            </div>

            <div
              className={`transition-all duration-200 ${
                isMoiraSpeaking ? '-translate-y-1.5 scale-105 opacity-100' : 'opacity-85'
              }`}
            >
              <div
                className={`w-14 h-14 sm:w-24 sm:h-24 border-2 bg-love-darkPurple overflow-hidden shadow-[4px_4px_0_#101323] ${
                  isMoiraSpeaking ? 'border-love-gold ring-2 ring-love-gold/60' : 'border-love-cream/50'
                }`}
              >
                <MissingAssetPlaceholder assetId="princess-portrait" type="portrait" className="w-full h-full" />
              </div>
            </div>
          </div>

          {/* Right: Active Domain Boss (HATA / BUNNY / RISHI) */}
          <div
            className={`transition-all duration-200 ${
              isVillainSpeaking ? '-translate-y-1.5 scale-105 opacity-100' : 'opacity-80'
            }`}
          >
            <div
              className={`w-16 h-16 sm:w-28 sm:h-28 border-2 bg-black overflow-hidden shadow-[4px_4px_0_#101323] ${
                isVillainSpeaking ? 'border-love-gold ring-2 ring-love-pink/50' : 'border-love-secondaryPurple/70'
              }`}
            >
              <MissingAssetPlaceholder assetId={bossPortraitId} type="boss" className="w-full h-full" />
            </div>
          </div>
        </div>

        {/* Bottom Centered Translucent "Tap to skip" Pill + Next Prompt */}
        <div className="absolute inset-x-0 bottom-2 sm:bottom-3 z-20 flex items-center justify-center gap-3 px-4">
          <button
            type="button"
            onClick={handleSkip}
            className="flex items-center gap-1.5 px-4 py-1 rounded-full bg-black/70 border border-white/35 text-love-cream font-pixel-ui text-[9px] sm:text-[11px] hover:border-love-pink hover:text-love-pink backdrop-blur-sm"
          >
            <FastForward className="w-3 h-3" />
            <span>Tap to skip</span>
          </button>

          <span className="hidden sm:inline font-pixel-display text-[8px] text-love-gold animate-pulse">
            {isTyping ? 'REVEALING...' : 'CLICK / SPACE TO CONTINUE ▶'}
          </span>
        </div>
      </div>
    </div>
  );
};
