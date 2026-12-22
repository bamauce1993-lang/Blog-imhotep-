import React, { useEffect, useState } from 'react';
import { BrandMark } from './Icons';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  priority?: boolean;
}

/**
 * Conteneur d'image résilient (politique zéro image cassée) :
 * affiche un fond éditorial harmonieux si la source ne charge pas.
 */
export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full bg-gradient-to-br from-[#1F3D2B] via-[#2F523D] to-[#152A1D] text-[#E8DCC4] flex flex-col items-center justify-center p-6 text-center gap-3"
        role="img"
        aria-label={alt}
      >
        <BrandMark className="w-10 h-10 text-[#D6B866]" />
        {fallbackTitle && (
          <p className="font-serif italic text-lg text-[#FAF7F0] max-w-xs">{fallbackTitle}</p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
