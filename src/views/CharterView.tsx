import React from 'react';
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
          médicinales et le respect des données personnelles des lecteurs.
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
            Ce site ne dépose aucun cookie publicitaire et ne vend aucune donnée personnelle. Les
            articles ajoutés à vos favoris sont enregistrés uniquement localement dans votre
            navigateur.
          </p>
          <p>
            <strong>Polices de caractères (Google Fonts) :</strong> pour afficher la typographie
            éditoriale du magazine, votre navigateur télécharge les polices depuis les serveurs de
            Google Fonts. Lors de ce chargement, Google reçoit techniquement votre adresse IP ainsi
            que des informations standard liées au navigateur.
          </p>
          <p>
            <strong>Images d’illustration :</strong> les visuels actuellement présentés portent la
            mention « Image d’illustration générée par IA » et sont appelés à être remplacés
            progressivement par des photographies authentiques.
          </p>
          <p className="text-[14px] text-[#6B4A33]">
            Langue actuelle : français. L’architecture du site est préparée pour accueillir
            l’anglais et d’autres langues.
          </p>
        </div>
      </section>
    </div>
  );
};
