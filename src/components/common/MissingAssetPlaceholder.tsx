import React, { useEffect, useState } from 'react';
import { getAssetById } from '../../assets/assetManifest';
import { assetValidator } from '../../assets/assetValidator';
import { PIXEL_PALETTE, PIXEL_PORTRAITS } from '../../game/art/pixelSprites';
import { Image as ImageIcon } from 'lucide-react';

interface MissingAssetPlaceholderProps {
  assetId: string;
  className?: string;
  type?: 'logo' | 'heroine' | 'princess' | 'boss' | 'portrait' | 'background' | 'generic';
  aspectRatio?: string;
}

/**
 * Renders a crisp SVG grid (`shapeRendering="crispEdges"`) from string pixel-art data
 */
const PixelGridSvg: React.FC<{
  grid: string[];
  className?: string;
  palette?: Record<string, string>;
}> = ({ grid, className = 'w-full h-full', palette = PIXEL_PALETTE }) => {
  const height = grid.length;
  const width = grid[0]?.length || 16;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      shapeRendering="crispEdges"
      xmlns="http://www.w3.org/2000/svg"
    >
      {grid.map((row, y) =>
        Array.from(row).map((ch, x) => {
          const fill = palette[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
        })
      )}
    </svg>
  );
};

// Large 16-bit standby heroine illustration (18x28)
const MENU_HEROINE_PIXEL_ART = [
  '.............g.w..',
  '............gppg..',
  '.............gg...',
  '....kkkkk....gk...',
  '...klllllkk..gk...',
  '..klpplllllk.g....',
  '.klppkssskplkk....',
  '.klpksssssklkg....',
  '.klpkskwskslkk....',
  '..kpkssssskk.g....',
  '..kkkaaaakkk.k....',
  '.kllkmmmmkllkg....',
  'kllpkdmmddkllk....',
  'klpkdppppddksk....',
  '.kk.kmmmmk..kk....',
  '...kmmppmmk..k....',
  '..kmmppppmmk.k....',
  '.kmmppppppmmk.....',
  '.kddmmmmmmddk.....',
  '..kkk....kkk......',
  '...kk....kk.......',
  '...dk....dk.......',
  '...kk....kk.......',
  '..................',
];

const MENU_PRINCESS_PIXEL_ART = [
  '......g.g.......',
  '.....ggggg......',
  '....klllllk.....',
  '...kllwwwllk....',
  '...klksssklk....',
  '...klskwsksk....',
  '....ksssssk.....',
  '....kkagakk.....',
  '...kggpppggk....',
  '..kllpppppplk...',
  '..klppppppplk...',
  '...klllllllk....',
  '..kllwwwwwllk...',
  '..kdddddddddk...',
  '...kkkkkkkkk....',
  '....g.....g.....',
];

export const MissingAssetPlaceholder: React.FC<MissingAssetPlaceholderProps> = ({
  assetId,
  className = '',
  type = 'generic',
  aspectRatio,
}) => {
  const asset = getAssetById(assetId);
  const [available, setAvailable] = useState(() => assetValidator.isAvailable(assetId));
  const [imgFailed, setImgFailed] = useState(false);

  const resolvedAspect =
    aspectRatio !== undefined
      ? aspectRatio
      : type === 'background' || type === 'logo'
        ? ''
        : 'aspect-square';

  useEffect(() => {
    setAvailable(assetValidator.isAvailable(assetId));
    return assetValidator.subscribe(() => {
      setAvailable(assetValidator.isAvailable(assetId));
    });
  }, [assetId]);

  // If the real artwork exists in public/assets, display it cleanly without stretching
  if (available && asset && !imgFailed) {
    const fitClass = type === 'background' ? 'object-cover w-full h-full' : 'object-contain w-full h-full';
    return (
      <div className={`relative ${resolvedAspect} ${className}`}>
        <img
          src={asset.path}
          alt={asset.purpose}
          onError={() => setImgFailed(true)}
          className={fitClass}
        />
      </div>
    );
  }

  const render16BitFallback = () => {
    switch (type) {
      case 'logo':
        return (
          <div className="flex flex-col items-center justify-center p-2 text-center select-none">
            {/* 16-Bit Pixel Crest Icon */}
            <div className="w-10 h-10 sm:w-12 sm:h-12 mb-2 animate-float-slow">
              <PixelGridSvg
                grid={[
                  '..kk....kk..',
                  '.kppk..kppk.',
                  'kpwwpkpwwppk',
                  'kpwppppppppk',
                  'kppppppppppk',
                  '.kppppppppk.',
                  '..kppggppk..',
                  '...kpggpk...',
                  '....kppk....',
                  '.....kk.....',
                ]}
              />
            </div>
            {/* Stepped Pixel Title */}
            <h1 className="font-pixel-display text-2xl sm:text-4xl lg:text-[40px] leading-tight tracking-wider text-love-cream drop-shadow-[4px_4px_0_#5125A8]">
              <span className="text-love-pink">LOVE</span>
              <span className="text-love-gold">BOUND</span>
            </h1>
            <div className="mt-2 px-3 py-1 bg-love-darkPurple border-2 border-love-gold shadow-[3px_3px_0_#101323]">
              <p className="font-pixel-ui text-[10px] sm:text-xs tracking-widest uppercase text-love-gold">
                16-BIT RETRO ACTION-ADVENTURE
              </p>
            </div>
          </div>
        );

      case 'heroine':
        return (
          <div className="relative w-full h-full flex flex-col items-center justify-end overflow-hidden">
            <div className="w-44 h-60 sm:w-64 sm:h-80 animate-float-slow drop-shadow-[4px_4px_0_#101323]">
              <PixelGridSvg grid={MENU_HEROINE_PIXEL_ART} />
            </div>
            <div className="mt-1 px-2.5 py-1 bg-love-midnight border-2 border-love-pink text-[10px] font-pixel-ui text-love-pink uppercase shadow-[3px_3px_0_#101323]">
              ASTRAEA &bull; LOVE MAGE
            </div>
          </div>
        );

      case 'princess':
        return (
          <div className="relative w-full h-full flex flex-col items-center justify-end overflow-hidden">
            <div className="w-32 h-32 sm:w-44 sm:h-44 animate-float-reverse drop-shadow-[4px_4px_0_#101323]">
              <PixelGridSvg grid={MENU_PRINCESS_PIXEL_ART} />
            </div>
            <div className="mt-1 px-2 py-1 bg-love-midnight border-2 border-love-gold text-[10px] font-pixel-ui text-love-gold uppercase shadow-[3px_3px_0_#101323]">
              ELINORE
            </div>
          </div>
        );

      case 'portrait':
      case 'boss': {
        const grid = PIXEL_PORTRAITS[assetId] || PIXEL_PORTRAITS['heroine-portrait-normal'];
        return (
          <div className="relative w-full h-full flex items-center justify-center bg-love-darkPurple border-2 border-love-pink p-1 overflow-hidden">
            <PixelGridSvg grid={grid} />
          </div>
        );
      }

      default:
        return (
          <div className="flex flex-col items-center justify-center w-full h-full p-3 border-2 border-love-secondaryPurple bg-love-darkPurple/70 text-center">
            <ImageIcon className="w-6 h-6 text-love-pink mb-1" />
            <span className="text-[10px] text-love-cream font-pixel-ui">{asset?.purpose || '16-Bit Asset'}</span>
            <span className="text-[9px] text-love-softPink/70 mt-1 break-all">{asset?.path}</span>
          </div>
        );
    }
  };

  return (
    <div className={`relative ${resolvedAspect} ${className}`} title={asset?.path || assetId}>
      {render16BitFallback()}
    </div>
  );
};
