import React from 'react';
import { fr } from '../i18n/fr';
import type { EpistemicKind } from '../types/editorial';
import type { SitePagesContent } from '../types/siteContent';
import { EpistemicTag } from '../components/EpistemicTag';

const KINDS: EpistemicKind[] = [
  'scientific_fact',
  'hypothesis',
  'traditional_knowledge',
  'philosophical_reflection',
  'spiritual_belief',
];

interface CharterViewProps {
  content?: SitePagesContent['charte'];
}

export const CharterView: React.FC<CharterViewProps> = ({ content }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-16">
      <header className="space-y-4 pb-8 border-b border-[#E8DCC4]">
        <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
          Rigueur &amp; transparence
        </p>
        <h1 className="font-serif text-[38px] md:text-[50px] leading-tight text-[#1F3D2B]">
          {content?.title || 'Charte éditoriale et politique de confidentialité'}
        </h1>
        <p className="text-[16px] text-[#4A544C] leading-[1.72]">
          {content?.intro ||
            'Principes qui guident la publication des connaissances, la prudence sur les plantes médicinales et le respect des données personnelles des lecteurs.'}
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
        <h2 className="font-serif text-[26px] text-[#6B4A33]">
          {content?.medicalTitle || fr.disclaimers.medicalTitle}
        </h2>
        <p className="text-[15px] text-[#1C241E] leading-[1.75]">
          {content?.medicalBody || fr.disclaimers.medicalBody}
        </p>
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
            {content?.privacyIntro ||
              'Ce site ne dépose aucun cookie publicitaire et ne vend aucune donnée personnelle. Les articles ajoutés à vos favoris, le rappel de vos appréciations et signalements ainsi que le délai anti-spam entre deux envois sont enregistrés uniquement localement dans votre navigateur.'}
          </p>
          <p>
            <strong>La Parole aux Lecteurs &amp; Le Cercle des Curieux :</strong>{' '}
            {content?.privacyCommunity ||
              'Aucune adresse e-mail n’est demandée pour commenter un article, ouvrir un sujet ou répondre. Seuls le nom ou pseudonyme choisi, le contenu du message et la date d’envoi sont enregistrés dans le dossier privé Google Drive du fondateur afin de permettre la modération avant publication. Si un message est corrigé par la modération, la mention « modifié par la modération » est affichée. Vous pouvez demander la modification ou la suppression d’un message publié auprès de la rédaction.'}
          </p>
          <p>
            <strong>Polices de caractères (Google Fonts) :</strong> pour afficher la typographie
            éditoriale du magazine, votre navigateur télécharge les polices depuis les serveurs de
            Google Fonts. Lors de ce chargement, Google reçoit techniquement votre adresse IP ainsi
            que des informations standard liées au navigateur.
          </p>
          <p>
            <strong>Images d’illustration :</strong> les visuels d’illustration créés
            numériquement portent la mention « Image d’illustration générée par IA » et sont appelés
            à être remplacés progressivement par des photographies authentiques.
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
