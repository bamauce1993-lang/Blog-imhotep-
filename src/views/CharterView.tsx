import React from 'react';
import { PROJECT_STAGES } from '../data/editorialContent';
import { fr } from '../i18n/fr';
import type { EpistemicKind } from '../types/editorial';
import { EpistemicTag } from '../components/EpistemicTag';

const KINDS: EpistemicKind[] = [
  'scientific_fact',
  'hypothesis',
  'traditional_knowledge',
  'philosophical_reflection',
  'spiritual_belief',
];

export const CharterView: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-16">
      <header className="space-y-4 pb-8 border-b border-[#E8DCC4]">
        <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
          Rigueur &amp; transparence
        </p>
        <h1 className="font-serif text-[38px] md:text-[50px] leading-tight text-[#1F3D2B]">
          Charte éditoriale et politique de confidentialité
        </h1>
        <p className="text-[16px] text-[#4A544C] leading-[1.72]">
          Principes qui guident la publication des connaissances, la prudence sur les plantes
          médicinales, le respect des données personnelles et le déploiement progressif du site.
        </p>
      </header>

      {/* Les 5 étiquettes éditoriales */}
      <section className="space-y-6">
        <h2 className="font-serif text-[30px] text-[#1F3D2B]">
          Les cinq étiquettes de discernement
        </h2>
        <p className="text-[15px] text-[#4A544C] leading-[1.72]">
          Pour éviter toute confusion entre sciences, traditions et spiritualité, chaque contenu
          affiche clairement la nature de son propos :
        </p>
        <div className="divide-y divide-[#E8DCC4] border-t border-b border-[#E8DCC4]">
          {KINDS.map((kind) => (
            <div key={kind} className="py-5 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="sm:w-64 shrink-0">
                <EpistemicTag kind={kind} />
              </div>
              <p className="text-[14px] text-[#1C241E] leading-relaxed">
                {fr.epistemicLabels[kind].description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Avertissement médical */}
      <section className="p-6 sm:p-8 border border-[#6B4A33]/35 bg-[#F2EBD9]/50 space-y-2.5">
        <h2 className="font-serif text-[26px] text-[#6B4A33]">{fr.disclaimers.medicalTitle}</h2>
        <p className="text-[15px] text-[#1C241E] leading-[1.75]">{fr.disclaimers.medicalBody}</p>
        <p className="text-[14px] text-[#4A544C] leading-relaxed">
          Aucune croyance traditionnelle n’est présentée comme un fait scientifique démontré, et
          aucune référence, étude ou citation n’est inventée.
        </p>
      </section>

      {/* Confidentialité et données */}
      <section className="space-y-4">
        <h2 className="font-serif text-[30px] text-[#1F3D2B]">
          Politique de confidentialité et protection des données
        </h2>
        <div className="space-y-4 text-[15px] text-[#1C241E] leading-[1.75]">
          <p>
            À cette première étape (prototype éditorial), aucune donnée personnelle n’est collectée,
            vendue ni transmise à un serveur externe. Les seuls éléments conservés le sont
            localement dans votre navigateur pour tester les favoris.
          </p>
          <p>
            Lorsque les comptes membres, commentaires, audios et la newsletter seront activés aux
            étapes suivantes, un consentement explicite, des règles de sécurité strictes côté base
            de données et un lien simple de désabonnement seront mis en place.
          </p>
          <p className="text-[14px] text-[#6B4A33]">
            Langue actuelle : français. La structure des textes est déjà centralisée pour faciliter
            l’ajout ultérieur de l’anglais et d’autres langues.
          </p>
        </div>
      </section>

      {/* Feuille de route en 5 étapes */}
      <section className="space-y-6">
        <h2 className="font-serif text-[30px] text-[#1F3D2B]">
          Avancement de la construction (5 étapes)
        </h2>
        <div className="divide-y divide-[#E8DCC4] border-t border-b border-[#E8DCC4]">
          {PROJECT_STAGES.map((stage) => (
            <div key={stage.number} className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-2 text-[13px] font-semibold tabular-nums text-[#7F631F]">
                Étape {stage.number}
              </div>
              <div className="sm:col-span-7 space-y-1">
                <h3 className="font-serif text-[22px] text-[#1F3D2B] leading-snug">
                  {stage.title}
                </h3>
                <p className="text-[14px] text-[#4A544C] leading-relaxed">{stage.summary}</p>
              </div>
              <div className="sm:col-span-3 sm:text-right text-[12px] font-medium">
                {stage.status === 'active' ? (
                  <span className="text-[#1F3D2B] border border-[#1F3D2B]/35 px-2.5 py-1 inline-block">
                    En cours de test
                  </span>
                ) : (
                  <span className="text-[#6B4A33]">À venir</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
