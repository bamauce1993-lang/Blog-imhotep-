import React from 'react';
import { ImagePlus } from 'lucide-react';
import { fr } from '../i18n/fr';
import type { SitePagesContent } from '../types/siteContent';
import { BrandMark } from '../components/Icons';

interface AuthorViewProps {
  imageOverrides: Record<string, string>;
  onOverrideImage: (key: string, file: File) => void;
  content?: SitePagesContent['auteur'];
  motto?: string;
}

export const AuthorView: React.FC<AuthorViewProps> = ({
  imageOverrides,
  onOverrideImage,
  content,
  motto,
}) => {
  const portraitSrc = imageOverrides['author-portrait'] || content?.portraitUrl || '';
  const portraitAlt = content?.portraitAlt || 'Portrait de Maurice BATCHO';
  const pageTitle = content?.pageTitle || 'Maurice BATCHO';
  const subtitle = content?.subtitle || 'Fondateur de Les Enseignantes Silencieuses';
  const bioParagraphs =
    content?.bioParagraphs && content.bioParagraphs.length > 0
      ? content.bioParagraphs
      : fr.site.authorBioExact;

  const editableSlots =
    content?.slots && content.slots.length > 0
      ? content.slots
      : [
          {
            title: 'Biographie détaillée',
            placeholder: 'Section prête à accueillir le parcours et les recherches de l’auteur.',
          },
          {
            title: 'Bibliographie et ouvrages',
            placeholder: 'Bientôt disponible : aucun diplôme ni ouvrage n’est inventé.',
          },
          {
            title: 'Publications et interventions',
            placeholder: 'Articles publiés, conférences et entretiens à venir.',
          },
          {
            title: 'Contact et correspondance',
            placeholder: 'Coordonnées éditoriales bientôt disponibles.',
          },
        ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-16">
      <header className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-start pb-14 border-b border-[#E8DCC4]">
        <div className="md:col-span-5 space-y-3">
          <div className="relative aspect-[3/4] w-full overflow-hidden border border-[#E8DCC4] bg-[#F2EBD9] flex flex-col items-center justify-center text-center">
            {portraitSrc ? (
              <img
                src={portraitSrc}
                alt={portraitAlt}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="p-8 space-y-4 flex flex-col items-center">
                <BrandMark className="w-12 h-12 text-[#1F3D2B]/70" />
                <div className="space-y-1.5">
                  <p className="font-serif text-[22px] text-[#1F3D2B]">{pageTitle}</p>
                  <p className="text-[13px] text-[#6B4A33] max-w-[220px] leading-relaxed">
                    Portrait de l’auteur bientôt disponible.
                  </p>
                </div>
              </div>
            )}
          </div>

          {import.meta.env.DEV && (
            <>
              <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#1F3D2B]/30 hover:border-[#1F3D2B] text-[#1F3D2B] text-[13px] font-medium transition-colors cursor-pointer">
                <ImagePlus className="w-4 h-4 text-[#7F631F]" />
                <span>
                  {portraitSrc ? 'Changer la photographie (aperçu)' : 'Tester votre photographie'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onOverrideImage('author-portrait', file);
                  }}
                />
              </label>
              <p className="text-[12px] text-[#4A544C] leading-snug">
                Mode développement : cet aperçu reste local dans votre navigateur.
              </p>
            </>
          )}
        </div>

        <div className="md:col-span-7 space-y-6">
          <div className="space-y-2">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
              À propos de l’auteur
            </p>
            <h1 className="font-serif text-[40px] sm:text-[50px] leading-[1.06] text-[#1F3D2B]">
              {pageTitle}
            </h1>
            <p className="font-serif italic text-[20px] text-[#7F631F]">{subtitle}</p>
          </div>

          <div className="space-y-5 text-[16px] leading-[1.82] text-[#1C241E]">
            {bioParagraphs.map((paragraph, idx) => (
              <p key={idx} className={idx === 0 ? 'editorial-dropcap' : ''}>
                {paragraph}
              </p>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E8DCC4]">
            <p className="font-serif italic text-[20px] text-[#1F3D2B]">
              {motto || fr.site.motto}
            </p>
          </div>
        </div>
      </header>

      <section className="space-y-8">
        <div className="space-y-1.5">
          <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
            Informations complémentaires
          </p>
          <h2 className="font-serif text-[32px] text-[#1F3D2B]">À venir</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {editableSlots.map((slot) => (
            <div key={slot.title} className="p-6 border border-[#E8DCC4] bg-[#F2EBD9]/40 space-y-3">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-serif text-[24px] text-[#1F3D2B]">{slot.title}</h3>
                <span className="text-[11px] text-[#7F631F] whitespace-nowrap">À compléter</span>
              </div>
              <p className="text-[14px] text-[#4A544C] leading-[1.7]">{slot.placeholder}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
