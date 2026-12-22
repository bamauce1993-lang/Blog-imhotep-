import React from 'react';
import { fr } from '../i18n/fr';
import type { EpistemicKind } from '../types/editorial';

interface EpistemicTagProps {
  kind: EpistemicKind;
  compact?: boolean;
  showDescription?: boolean;
}

/**
 * Étiquette éditoriale et scientifique sobre (jamais de couleur seule :
 * chaque type associe un repère géométrique discret et un libellé explicite).
 */
export const EpistemicTag: React.FC<EpistemicTagProps> = ({
  kind,
  compact = false,
  showDescription = false,
}) => {
  const info = fr.epistemicLabels[kind];

  const visualMap: Record<EpistemicKind, { text: string; border: string; marker: string }> = {
    scientific_fact: {
      text: 'text-[#1F3D2B]',
      border: 'border-[#1F3D2B]/30',
      marker: 'bg-[#1F3D2B]',
    },
    hypothesis: {
      text: 'text-[#4F3524]',
      border: 'border-[#6B4A33]/35',
      marker: 'border border-[#6B4A33] bg-transparent',
    },
    traditional_knowledge: {
      text: 'text-[#6B4A33]',
      border: 'border-[#6B4A33]/35',
      marker: 'bg-[#6B4A33]',
    },
    philosophical_reflection: {
      text: 'text-[#1C241E]',
      border: 'border-[#B8963E]/45',
      marker: 'bg-[#B8963E]',
    },
    spiritual_belief: {
      text: 'text-[#7F631F]',
      border: 'border-[#B8963E]/45',
      marker: 'border border-[#7F631F] bg-[#FAF7F0]',
    },
  };

  const style = visualMap[kind];

  return (
    <span className="inline-flex flex-col gap-0.5 align-middle">
      <span
        className={`inline-flex items-center gap-2 px-2.5 py-1 border ${style.border} ${style.text} bg-[#FAF7F0]/90 text-[11px] font-medium tracking-[0.03em] leading-none whitespace-nowrap`}
        title={info.description}
      >
        <span className={`w-1.5 h-1.5 shrink-0 ${style.marker}`} aria-hidden="true" />
        <span>{compact ? info.short : info.label}</span>
      </span>
      {showDescription && (
        <span className="text-[12px] text-[#4A544C] leading-snug max-w-md">{info.description}</span>
      )}
    </span>
  );
};
