import React, { useState } from 'react';
import { Headphones, Upload } from 'lucide-react';
import { AUDIO_SUBCATEGORIES } from '../data/editorialContent';
import { fr } from '../i18n/fr';
import type { AudioSubSlug, LocalAudioTrack } from '../types/editorial';

interface AudioPreviewViewProps {
  activeTrack: LocalAudioTrack | null;
  onPlayLocalTrack: (track: LocalAudioTrack) => void;
}

export const AudioPreviewView: React.FC<AudioPreviewViewProps> = ({
  activeTrack,
  onPlayLocalTrack,
}) => {
  const [selectedSub, setSelectedSub] = useState<AudioSubSlug>('pensees-du-jour');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
    onPlayLocalTrack({
      id: `local-${Date.now()}`,
      title: cleanTitle || 'Message audio de test',
      subCategory: selectedSub,
      url,
      fileName: file.name,
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-14">
      <header className="space-y-5 pb-10 border-b border-[#E8DCC4]">
        <div className="inline-flex items-center gap-2 text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
          <Headphones className="w-4 h-4 text-[#7F631F]" />
          <span>Espace audio exclusif de l’auteur</span>
        </div>
        <h1 className="font-serif text-[38px] md:text-[52px] leading-[1.08] text-[#1F3D2B]">
          {fr.audio.title}
        </h1>
        <p className="text-[16px] text-[#4A544C] leading-[1.72] max-w-2xl">
          Seul Maurice BATCHO publie dans cet espace vocal. Les messages se déclenchent dans le
          lecteur persistant en bas de l’écran, afin que l’écoute continue librement pendant la
          lecture des articles et des rubriques.
        </p>
      </header>

      {/* Banc d'essai réel du lecteur persistant (aucun faux audio simulé) */}
      <section className="p-6 sm:p-8 border border-[#1F3D2B]/25 bg-[#1F3D2B] text-[#FAF7F0] space-y-5">
        <div className="space-y-2">
          <p className="text-[12px] tracking-[0.14em] uppercase text-[#D6B866]">
            Tester le lecteur persistant dès maintenant
          </p>
          <h2 className="font-serif text-[28px] leading-snug text-[#FAF7F0]">
            Chargez un fichier audio depuis votre appareil
          </h2>
          <p className="text-[14px] text-[#E8DCC4]/85 leading-relaxed max-w-2xl">
            Pour ne jamais simuler la voix de l’auteur, cet espace ne contient aucun enregistrement
            fictif. Vous pouvez toutefois choisir un fichier audio personnel (MP3, WAV, M4A, OGG)
            pour tester immédiatement le lecteur (lecture, pause, progression, volume et écoute
            continue en changeant de page).
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
          <label className="sr-only" htmlFor="audio-sub-select">
            Choisir une sous-rubrique pour le test
          </label>
          <select
            id="audio-sub-select"
            value={selectedSub}
            onChange={(e) => setSelectedSub(e.target.value as AudioSubSlug)}
            className="px-4 py-3 bg-[#152A1D] border border-[#E8DCC4]/30 text-[#FAF7F0] text-[14px] focus:outline-none focus:border-[#D6B866]"
          >
            {AUDIO_SUBCATEGORIES.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.title}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-[#D6B866] hover:bg-[#E8DCC4] text-[#152A1D] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap">
            <Upload className="w-4 h-4" />
            <span>Choisir un fichier audio local</span>
            <input type="file" accept="audio/*" className="sr-only" onChange={handleFileChange} />
          </label>
        </div>

        {activeTrack && (
          <p className="text-[13px] text-[#D6B866]">
            En cours de lecture dans le bandeau inférieur : « {activeTrack.title} ». Essayez de
            naviguer vers Accueil ou Rubriques : l’audio continue sans coupure.
          </p>
        )}

        <p className="text-[12px] text-[#E8DCC4]/75 pt-2 border-t border-[#E8DCC4]/20">
          {fr.audio.stageNote}
        </p>
      </section>

      {/* Les 5 sous-rubriques audio */}
      <section className="space-y-6">
        <h2 className="font-serif text-[30px] text-[#1F3D2B]">Les cinq sous-rubriques audio</h2>
        <div className="divide-y divide-[#E8DCC4] border-t border-b border-[#E8DCC4]">
          {AUDIO_SUBCATEGORIES.map((sub) => (
            <div key={sub.slug} className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
              <div className="md:col-span-1 text-[13px] font-semibold tabular-nums text-[#7F631F]">
                {sub.number}.
              </div>
              <div className="md:col-span-4">
                <h3 className="font-serif text-[26px] text-[#1F3D2B]">{sub.title}</h3>
              </div>
              <div className="md:col-span-7 space-y-1.5">
                <p className="text-[15px] text-[#1C241E] leading-relaxed">{sub.description}</p>
                <p className="text-[12px] text-[#6B4A33]">{sub.rhythmNote}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
