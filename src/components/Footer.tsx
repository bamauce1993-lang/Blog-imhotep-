import React from 'react';
import { RUBRIQUES } from '../data/editorialContent';
import { fr } from '../i18n/fr';
import type { AppRoute } from '../types/editorial';
import { routeToPath } from '../utils/routes';
import { BrandMark } from './Icons';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  bookmarkCount: number;
  footerText?: {
    description: string;
    medicalNote: string;
  };
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, bookmarkCount, footerText }) => {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <footer className="site-footer bg-[#1F3D2B] text-[#FAF7F0] mt-20 md:mt-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 pb-12 border-b border-[#E8DCC4]/20">
          {/* Identité */}
          <div className="md:col-span-5 space-y-5">
            <div className="flex items-center gap-3">
              <BrandMark className="w-8 h-8 text-[#D6B866] shrink-0" />
              <span className="font-serif text-2xl font-medium tracking-[0.01em] text-[#FAF7F0]">
                {fr.site.name}
              </span>
            </div>
            <p className="font-serif italic text-xl text-[#E8DCC4] leading-snug max-w-md">
              {fr.site.motto}
            </p>
            <p className="text-[14px] text-[#E8DCC4]/80 leading-relaxed max-w-md">
              {footerText?.description ||
                'Magazine numérique international et bibliothèque vivante du savoir, fondée et écrite par Maurice BATCHO. Édition en français — architecture préparée pour une ouverture multilingue.'}
            </p>
          </div>

          {/* Rubriques */}
          <div className="md:col-span-4">
            <h2 className="font-serif text-lg text-[#D6B866] mb-4">Les six rubriques</h2>
            <ul className="space-y-2.5 text-[14px] text-[#FAF7F0]/85">
              {RUBRIQUES.map((r) => {
                const target: AppRoute = { view: 'rubrique', slug: r.slug };
                return (
                  <li key={r.slug}>
                    <a
                      href={routeToPath(target)}
                      onClick={(e) => handleLink(e, target)}
                      className="hover:text-[#D6B866] transition-colors text-left"
                    >
                      {r.number}. {r.title}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Navigation & cadre éditorial */}
          <div className="md:col-span-3">
            <h2 className="font-serif text-lg text-[#D6B866] mb-4">Explorer</h2>
            <ul className="space-y-2.5 text-[14px] text-[#FAF7F0]/85">
              <li>
                <a
                  href="/audio"
                  onClick={(e) => handleLink(e, { view: 'audio' })}
                  className="hover:text-[#D6B866] transition-colors"
                >
                  La Voix des Enseignantes
                </a>
              </li>
              <li>
                <a
                  href="/cercle"
                  onClick={(e) => handleLink(e, { view: 'cercle' })}
                  className="hover:text-[#D6B866] transition-colors"
                >
                  Le Cercle des Curieux
                </a>
              </li>
              <li>
                <a
                  href="/auteur"
                  onClick={(e) => handleLink(e, { view: 'auteur' })}
                  className="hover:text-[#D6B866] transition-colors"
                >
                  À propos de Maurice BATCHO
                </a>
              </li>
              <li>
                <a
                  href="/favoris"
                  onClick={(e) => handleLink(e, { view: 'favoris' })}
                  className="hover:text-[#D6B866] transition-colors"
                >
                  Mes favoris ({bookmarkCount})
                </a>
              </li>
              <li>
                <a
                  href="/charte"
                  onClick={(e) => handleLink(e, { view: 'charte' })}
                  className="hover:text-[#D6B866] transition-colors"
                >
                  Charte &amp; confidentialité
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  onClick={(e) => handleLink(e, { view: 'admin' })}
                  className="hover:text-[#D6B866] transition-colors text-[#D6B866]"
                >
                  Administrateur
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-[13px] text-[#E8DCC4]/75">
          <p>© {new Date().getFullYear()} Les Enseignantes Silencieuses — Maurice BATCHO.</p>
          <p className="sm:text-right max-w-md">
            {footerText?.medicalNote ||
              'Les contenus sur les plantes ont une vocation éducative et réflexive ; ils ne remplacent jamais un avis médical.'}
          </p>
        </div>
      </div>
    </footer>
  );
};
