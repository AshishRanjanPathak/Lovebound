import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/useUIStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { MissingAssetPlaceholder } from '../common/MissingAssetPlaceholder';
import { audioService } from '../../services/audioService';
import { FastForward } from 'lucide-react';

export const DialogueOverlay: React.FC = () => {
  const { activeDialogue, activeDialogueIndex, nextDialogue, setDialogue } = useUIStore();
  const { settings } = useSettingsStore();

  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);

  const currentNode = activeDialogue?.nodes[activeDialogueIndex];

  const getSpeedMs = () => {
    switch (settings.gameplay.dialogueSpeed) {
      case 'slow':
        return 45;
      case 'fast':
        return 12;
      case 'instant':
        return 0;
      case 'normal':
      default:
        return 25;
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

    const timer = setInterval(() => {
      charIndex++;
      setDisplayedText(fullText.slice(0, charIndex));

      if (charIndex % 3 === 0) {
        audioService.playSound('button-hover');
      }

      if (charIndex >= fullText.length) {
        clearInterval(timer);
        setIsTyping(false);
      }
    }, speed);

    return () => clearInterval(timer);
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
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDialogue, isTyping, currentNode]);

  if (!activeDialogue || !currentNode) return null;

  const handleSkip = () => {
    audioService.playSound('menu-close');
    setDialogue(null);
  };

  const getSpeakerColor = () => {
    switch (currentNode.speaker) {
      case 'heroine':
        return 'text-love-pink';
      case 'princess':
        return 'text-love-gold';
      case 'hata':
        return 'text-emerald-400';
      case 'bunny':
        return 'text-fuchsia-400';
      case 'rishi':
        return 'text-amber-400';
      default:
        return 'text-love-cream';
    }
  };

  const textSizeClass = {
    small: 'text-sm sm:text-base',
    medium: 'text-base sm:text-lg',
    large: 'text-lg sm:text-xl',
  }[settings.accessibility.textSize];

  return (
    <div
      onClick={handleAdvance}
      className="fixed inset-0 z-50 flex flex-col justify-end px-4 pt-4 pb-12 sm:px-8 sm:pt-8 sm:pb-16 bg-love-midnight/65 select-none cursor-pointer"
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="absolute top-6 right-6 z-20 flex items-center gap-1.5 px-3 py-1.5 pixel-box text-[10px] font-pixel-display text-love-gold hover:text-white"
      >
        <FastForward className="w-3.5 h-3.5" />
        <span>SKIP</span>
      </button>

      {/* Classic 16-Bit RPG Bottom Dialogue Frame */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          handleAdvance();
        }}
        className="relative w-full max-w-4xl mx-auto flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 sm:p-5 pixel-box-pink"
      >
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 border-2 border-love-cream bg-love-midnight">
          <MissingAssetPlaceholder
            assetId={currentNode.portraitAssetId}
            type="portrait"
            className="w-full h-full"
          />
        </div>

        <div className="flex-1 w-full space-y-2">
          <div className="flex flex-wrap items-center gap-2 border-b-2 border-love-secondaryPurple/60 pb-1.5">
            <span className={`font-pixel-display text-xs sm:text-sm ${getSpeakerColor()}`}>
              {currentNode.speakerName.toUpperCase()}
            </span>
            {currentNode.speakerTitle && (
              <span className="font-pixel-ui text-[10px] text-love-cream/70">
                [{currentNode.speakerTitle}]
              </span>
            )}
          </div>

          <p className={`${textSizeClass} text-love-cream font-pixel-body min-h-[60px] leading-snug tracking-wide`}>
            {displayedText}
            {isTyping && <span className="inline-block w-2 h-4 ml-1 bg-love-pink animate-pulse" />}
          </p>

          <div className="flex justify-end pt-1">
            <span className="font-pixel-display text-[9px] text-love-gold animate-pulse-glow">
              SPACE / CLICK &#9660;
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
