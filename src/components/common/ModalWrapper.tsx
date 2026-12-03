import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { audioService } from '../../services/audioService';

interface ModalWrapperProps {
  title: string;
  subtitle?: string;
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
  closeOnBackdropClick?: boolean;
}

export const ModalWrapper: React.FC<ModalWrapperProps> = ({
  title,
  subtitle,
  isOpen,
  onClose,
  children,
  maxWidth = 'max-w-3xl',
  closeOnBackdropClick = true,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-love-midnight/85">
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        onClick={() => {
          if (closeOnBackdropClick) {
            audioService.playSound('menu-close');
            onClose();
          }
        }}
      />

      {/* 16-Bit RPG Window Box */}
      <div
        className={`relative z-10 w-full ${maxWidth} max-h-[92vh] flex flex-col pixel-box-pink overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pixel Header Bar */}
        <div className="px-5 py-4 border-b-2 border-love-secondaryPurple flex items-center justify-between bg-love-darkPurple">
          <div>
            <h2 className="font-pixel-display text-sm sm:text-base tracking-wider text-love-cream drop-shadow-[2px_2px_0_#5125A8]">
              {title}
            </h2>
            {subtitle && (
              <p className="font-pixel-ui text-[10px] tracking-widest text-love-gold mt-1 uppercase">
                {subtitle}
              </p>
            )}
          </div>

          <button
            onClick={() => {
              audioService.playSound('menu-close');
              onClose();
            }}
            className="p-1.5 bg-love-midnight border-2 border-love-cream/70 text-love-cream hover:bg-love-pink hover:text-love-midnight hover:border-love-pink transition-colors"
            title="Close (ESC)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto max-h-[calc(92vh-88px)] custom-scrollbar font-pixel-ui">
          {children}
        </div>
      </div>
    </div>
  );
};
