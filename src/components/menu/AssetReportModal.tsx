import React, { useState, useEffect } from 'react';
import { ModalWrapper } from '../common/ModalWrapper';
import { assetValidator } from '../../assets/assetValidator';
import { AssetReport } from '../../types/assets';
import { AlertCircle, FileText, Copy, Check } from 'lucide-react';

interface AssetReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AssetReportModal: React.FC<AssetReportModalProps> = ({ isOpen, onClose }) => {
  const [report, setReport] = useState<AssetReport>(() => assetValidator.getReport());
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      assetValidator.validateAll().then(setReport);
    }
  }, [isOpen]);

  const copyToClipboard = (path: string) => {
    navigator.clipboard.writeText(path);
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="ASSET ROM MANIFEST"
      subtitle="Local public/assets Integrity &amp; 16-Bit Fallbacks"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 pixel-box">
            <span className="font-pixel-display text-[9px] text-love-cream/70">TOTAL</span>
            <p className="font-pixel-display text-xl text-love-cream mt-1">{report.totalAssets}</p>
          </div>
          <div className="p-3 bg-green-950 border-2 border-green-400">
            <span className="font-pixel-display text-[9px] text-green-300">LOADED</span>
            <p className="font-pixel-display text-xl text-green-400 mt-1">{report.loadedAssets}</p>
          </div>
          <div className="p-3 pixel-box-pink">
            <span className="font-pixel-display text-[9px] text-love-softPink">16-BIT FALLBACK</span>
            <p className="font-pixel-display text-xl text-love-pink mt-1">{report.missingAssets}</p>
          </div>
        </div>

        <div className="p-3.5 pixel-box-gold flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-love-gold shrink-0 mt-0.5" />
          <div className="text-xs space-y-1 text-love-cream">
            <p className="font-pixel-display text-[10px] text-love-gold">LOCAL ASSET POLICY ACTIVE</p>
            <p>
              Missing image/audio files use indexed 16-bit pixel sprites, crisp SVG pixel portraits, and chiptune Web Audio synthesis without external scraping.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="font-pixel-display text-[10px] uppercase text-love-cream flex items-center gap-2">
            <FileText className="w-4 h-4 text-love-pink" />
            <span>Missing Entries ({report.missingList.length})</span>
          </h4>

          <div className="max-h-64 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
            {report.missingList.map((item) => (
              <div
                key={item.id}
                className="p-3 pixel-box flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-pixel-display text-[10px] text-love-cream">{item.id}</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase bg-love-midnight border border-love-secondaryPurple text-love-softPink">
                      {item.category}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-love-gold break-all">{item.path}</p>
                </div>

                <button
                  onClick={() => copyToClipboard(item.path)}
                  className="px-2.5 py-1.5 bg-love-midnight border border-love-pink text-love-softPink hover:text-white flex items-center gap-1.5 shrink-0"
                >
                  {copiedPath === item.path ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-green-400" />
                      <span className="text-[10px]">COPIED</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span className="text-[10px]">COPY</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
};
