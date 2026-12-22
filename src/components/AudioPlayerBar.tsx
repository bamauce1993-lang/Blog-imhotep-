import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import type { LocalAudioTrack } from '../types/editorial';
import { AUDIO_SUBCATEGORIES } from '../data/editorialContent';

interface AudioPlayerBarProps {
  track: LocalAudioTrack | null;
  onClose: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Lecteur audio persistant :
 * synchronisé directement sur les événements natifs du lecteur (<audio>)
 * afin de refléter l'état réel même si le système met le son en pause.
 */
export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({ track, onClose }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !track) return;
    el.src = track.url;
    el.volume = muted ? 0 : volume;
    setCurrentTime(0);
    setDuration(0);
    el.play().catch(() => {
      setIsPlaying(false);
    });
  }, [track]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  if (!track) return null;

  const subLabel =
    AUDIO_SUBCATEGORIES.find((c) => c.slug === track.subCategory)?.title || 'Écoute locale';

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => setIsPlaying(false));
    } else {
      el.pause();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (audioRef.current && Number.isFinite(val)) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#1F3D2B] text-[#FAF7F0] border-t border-[#D6B866]/40 no-print"
      role="region"
      aria-label="Lecteur audio persistant"
    >
      <audio
        ref={audioRef}
        onPlay={() => setIsPlaying(true)}
        onPlaying={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => setIsPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Mettre en pause' : 'Lire'}
          aria-pressed={isPlaying}
          className="w-10 h-10 shrink-0 flex items-center justify-center bg-[#D6B866] text-[#152A1D] hover:bg-[#E8DCC4] transition-colors cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" fill="currentColor" />
          ) : (
            <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[13px] sm:text-[14px] font-medium truncate">
              {track.title}
              <span className="hidden sm:inline text-[#E8DCC4]/75 font-normal">
                {' '}
                · {subLabel}
              </span>
            </p>
            <span className="text-[11px] tabular-nums text-[#E8DCC4]/85 shrink-0">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={Math.min(currentTime, duration || 1)}
            onChange={handleSeek}
            aria-label="Barre de progression audio"
            className="w-full h-1 accent-[#D6B866] cursor-pointer bg-[#FAF7F0]/25"
          />
        </div>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Réactiver le son' : 'Couper le son'}
            className="p-2 text-[#E8DCC4] hover:text-[#FAF7F0] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              setMuted(false);
              setVolume(Number(e.target.value));
            }}
            aria-label="Volume audio"
            className="w-20 h-1 accent-[#D6B866] cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            audioRef.current?.pause();
            onClose();
          }}
          aria-label="Fermer le lecteur audio"
          className="p-2 text-[#E8DCC4] hover:text-[#FAF7F0] shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
