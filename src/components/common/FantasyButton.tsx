import React from 'react';
import { audioService } from '../../services/audioService';

interface FantasyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'gold' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  icon?: React.ReactNode;
  selected?: boolean;
}

export const FantasyButton: React.FC<FantasyButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  icon,
  selected = false,
  className = '',
  disabled,
  onClick,
  onMouseEnter,
  ...rest
}) => {
  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled) {
      audioService.playSound('button-hover');
    }
    onMouseEnter?.(e);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled) {
      audioService.playSound('button-click');
    }
    onClick?.(e);
  };

  const sizeClasses = {
    sm: 'px-3 py-2 text-[10px] tracking-wider',
    md: 'px-4 py-2.5 text-xs tracking-widest',
    lg: 'px-5 py-3 text-xs sm:text-sm tracking-[0.14em]',
  }[size];

  const variantClasses = {
    primary:
      'bg-love-secondaryPurple text-love-cream border-2 border-love-pink shadow-[inset_0_2px_0_rgba(255,255,255,0.2),4px_4px_0_#101323] hover:bg-love-pink hover:text-love-midnight active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#101323]',
    secondary:
      'bg-love-darkPurple text-love-cream border-2 border-love-cream/70 shadow-[inset_0_2px_0_rgba(255,255,255,0.12),4px_4px_0_#101323] hover:border-love-pink hover:bg-love-secondaryPurple active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#101323]',
    gold:
      'bg-[#3b2548] text-love-gold border-2 border-love-gold shadow-[inset_0_2px_0_rgba(233,199,123,0.25),4px_4px_0_#101323] hover:bg-love-gold hover:text-love-midnight active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#101323]',
    danger:
      'bg-red-950 text-red-200 border-2 border-red-400 shadow-[4px_4px_0_#101323] hover:bg-red-500 hover:text-love-midnight active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#101323]',
  }[variant];

  const disabledClasses = disabled
    ? 'opacity-65 cursor-not-allowed brightness-75 shadow-[2px_2px_0_#101323] pointer-events-none'
    : 'cursor-pointer transition-colors duration-75';

  return (
    <button
      {...rest}
      disabled={disabled}
      onMouseEnter={handleMouseEnter}
      onClick={handleClick}
      className={`relative group font-pixel-display uppercase select-none outline-none focus-visible:ring-2 focus-visible:ring-love-gold flex items-center justify-center gap-2 ${sizeClasses} ${variantClasses} ${disabledClasses} ${
        selected ? 'ring-2 ring-love-gold' : ''
      } ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {/* Classic 16-bit blinking cursor arrow on hover/focus/selected */}
      {!disabled && (
        <span
          className={`text-love-gold text-[10px] ${
            selected ? 'opacity-100 animate-pulse-glow' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          }`}
        >
          &#9654;
        </span>
      )}
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </button>
  );
};
