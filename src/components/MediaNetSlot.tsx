import React from 'react';

interface MediaNetSlotProps {
  slotId: string;
  label: string;
  minHeightClass?: string;
}

/**
 * Media.net Ad Slot — Pre-configured CLS-safe responsive ad container.
 * Replace inner placeholder with your live Media.net tag script / criteo/mnet div
 * while preserving min-height and no-print behavior.
 */
export const MediaNetSlot: React.FC<MediaNetSlotProps> = ({
  slotId,
  label,
  minHeightClass = 'min-h-[104px]',
}) => {
  return (
    <aside
      id={`medianet-slot-${slotId}`}
      aria-label={label}
      className={`no-print w-full ${minHeightClass} border border-slate-200 bg-white rounded-lg flex flex-col items-center justify-center px-4 py-3 text-center`}
    >
      {/* Media.net Responsive Unit ({slotId}): Insert Media.net ad tag inside this container */}
      <span className="text-[11px] font-medium text-slate-400 tracking-wide mb-1">{label}</span>
      <div
        data-medianet-slot={slotId}
        className="w-full max-w-[728px] min-h-[68px] border border-dashed border-slate-200 rounded bg-slate-50/70 flex items-center justify-center text-xs text-slate-400 font-mono-tabular"
      >
        Media.net · {slotId}
      </div>
    </aside>
  );
};
