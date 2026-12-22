import React, { useState } from 'react';
import { Bookmark, Headphones, Menu, Search, X } from 'lucide-react';
import { fr } from '../i18n/fr';
import type { AppRoute } from '../types/editorial';
import { BrandMark } from './Icons';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenSearch: () => void;
  bookmarkCount: number;
  hasActiveAudio: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  route,
  onNavigate,
  onOpenSearch,
  bookmarkCount,
  hasActiveAudio,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; target: AppRoute; active: boolean }[] = [
    { label: fr.nav.home, target: { view: 'home' }, active: route.view === 'home' },
    {
      label: fr.nav.rubriques,
      target: { view: 'rubriques' },
      active: route.view === 'rubriques' || route.view === 'rubrique' || route.view === 'article',
    },
    { label: fr.nav.audio, target: { view: 'audio' }, active: route.view === 'audio' },
    { label: fr.nav.cercle, target: { view: 'cercle' }, active: route.view === 'cercle' },
    { label: fr.nav.author, target: { view: 'auteur' }, active: route.view === 'auteur' },
  ];

  const handleGo = (target: AppRoute) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F0]/95 backdrop-blur-sm border-b border-[#E8DCC4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1 : Logo et nom du site (une seule ligne) */}
        <button
          type="button"
          onClick={() => handleGo({ view: 'home' })}
          className="flex items-center gap-2 sm:gap-2.5 text-[#1F3D2B] hover:text-[#152A1D] transition-colors text-left min-w-0 lg:shrink-0 cursor-pointer"
          aria-label="Les Enseignantes Silencieuses — Accueil"
        >
          <BrandMark className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 text-[#1F3D2B]" />
          <span className="font-serif font-semibold text-[16px] sm:text-[20px] xl:text-[21px] tracking-[0.01em] whitespace-nowrap truncate">
            Les Enseignantes Silencieuses
          </span>
        </button>

        {/* Zone 2 : Navigation principale (desktop) */}
        <nav
          className="hidden lg:flex items-center gap-7 text-[14px] font-medium text-[#4A544C]"
          aria-label="Navigation principale"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleGo(item.target)}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                item.active
                  ? 'text-[#1F3D2B] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-[#B8963E]'
                  : 'hover:text-[#1F3D2B]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3 : Recherche & accès espace audio (+ menu mobile) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={fr.nav.search}
            title={fr.nav.search}
            className="inline-flex items-center justify-center gap-2 min-w-[42px] h-[42px] px-2.5 text-[#1F3D2B] hover:bg-[#E8DCC4]/60 transition-colors cursor-pointer"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
            <span className="hidden xl:inline text-[13px] font-medium whitespace-nowrap">
              {fr.nav.search}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleGo({ view: 'audio' })}
            aria-label={fr.nav.openAudio}
            title={fr.audio.title}
            className={`inline-flex items-center justify-center gap-2 min-w-[42px] h-[42px] px-2.5 border transition-colors cursor-pointer ${
              route.view === 'audio' || hasActiveAudio
                ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                : 'border-[#1F3D2B]/25 text-[#1F3D2B] hover:bg-[#1F3D2B] hover:text-[#FAF7F0]'
            }`}
          >
            <Headphones className="w-[18px] h-[18px]" strokeWidth={1.75} />
            <span className="hidden xl:inline text-[13px] font-medium whitespace-nowrap">
              Audio
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? fr.nav.closeMenu : fr.nav.openMenu}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center min-w-[44px] h-[44px] text-[#1F3D2B] hover:bg-[#E8DCC4]/60 transition-colors cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" strokeWidth={1.75} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E8DCC4] bg-[#FAF7F0]">
          <nav
            className="px-4 py-4 flex flex-col divide-y divide-[#E8DCC4]/70"
            aria-label="Navigation mobile"
          >
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleGo(item.target)}
                className={`py-3.5 text-left text-[15px] font-medium flex items-center justify-between cursor-pointer ${
                  item.active ? 'text-[#1F3D2B]' : 'text-[#4A544C]'
                }`}
              >
                <span>{item.label}</span>
                {item.active && <span className="text-[12px] text-[#7F631F]">Page active</span>}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleGo({ view: 'favoris' })}
              className="py-3.5 text-left text-[15px] font-medium text-[#4A544C] flex items-center justify-between cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Bookmark className="w-4 h-4" strokeWidth={1.75} />
                {fr.nav.bookmarks}
              </span>
              <span className="text-[13px] tabular-nums text-[#7F631F]">{bookmarkCount}</span>
            </button>
            <button
              type="button"
              onClick={() => handleGo({ view: 'charte' })}
              className="py-3.5 text-left text-[15px] font-medium text-[#4A544C] cursor-pointer"
            >
              {fr.nav.charter}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
