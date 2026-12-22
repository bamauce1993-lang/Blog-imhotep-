import React from 'react';
import { ArrowRight, MessageSquareText } from 'lucide-react';
import { fr } from '../i18n/fr';
import type { AppRoute } from '../types/editorial';

interface CerclePreviewViewProps {
  onNavigate: (route: AppRoute) => void;
}

export const CerclePreviewView: React.FC<CerclePreviewViewProps> = ({ onNavigate }) => {
  const principles = [
    {
      title: 'Ouverture & participation simple',
      body: 'Les lecteurs pourront lancer un sujet ou répondre avec un simple nom ou pseudonyme. L’adresse e-mail ne sera demandée qu’à ceux qui choisissent de créer un compte membre.',
    },
    {
      title: 'Modération bienveillante avant publication',
      body: 'Chaque message est vérifié par l’administrateur avant d’apparaître. Si une modification mineure est apportée pour la lisibilité ou le respect, elle sera explicitement signalée.',
    },
    {
      title: 'Esprit d’écoute et rigueur',
      body: 'Les échanges respectent la distinction entre faits scientifiques établis, savoirs traditionnels, hypothèses, philosophie et sensibilités spirituelles.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-12">
      <header className="space-y-5 pb-10 border-b border-[#E8DCC4]">
        <div className="inline-flex items-center gap-2 text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
          <MessageSquareText className="w-4 h-4 text-[#7F631F]" />
          <span>Espace communautaire · Étape 3</span>
        </div>
        <h1 className="font-serif text-[38px] md:text-[52px] leading-[1.08] text-[#1F3D2B]">
          {fr.cercle.title}
        </h1>
        <p className="text-[16px] text-[#4A544C] leading-[1.75]">
          Le Cercle des Curieux est le salon d’échange général du magazine : les lecteurs y
          proposent des thèmes, partagent des observations végétales et dialoguent autour des
          sciences, de la philosophie et des savoirs africains.
        </p>
      </header>

      <section className="p-6 sm:p-8 border border-[#E8DCC4] bg-[#F2EBD9]/50 space-y-3">
        <h2 className="font-serif text-[25px] text-[#1F3D2B]">État actuel (étape 1)</h2>
        <p className="text-[15px] text-[#1C241E] leading-[1.72]">{fr.cercle.stageNote}</p>
        <p className="text-[13px] text-[#6B4A33]">
          Aucune fausse conversation n’est affichée : l’espace s’ouvrira directement avec de vrais
          échanges enregistrés en base de données sécurisée.
        </p>
      </section>

      <section className="divide-y divide-[#E8DCC4] border-t border-b border-[#E8DCC4]">
        {principles.map((p, idx) => (
          <div key={p.title} className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6">
            <span className="sm:col-span-1 text-[13px] font-semibold tabular-nums text-[#7F631F]">
              0{idx + 1}.
            </span>
            <h3 className="sm:col-span-4 font-serif text-[24px] leading-snug text-[#1F3D2B]">
              {p.title}
            </h3>
            <p className="sm:col-span-7 text-[15px] text-[#4A544C] leading-[1.72]">{p.body}</p>
          </div>
        ))}
      </section>

      <div>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'rubriques' })}
          className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[#1F3D2B] border-b border-[#B8963E] pb-1 hover:text-[#6B4A33] cursor-pointer"
        >
          <span>Parcourir les rubriques en attendant l’ouverture</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
