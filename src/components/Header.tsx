import React, { useState } from 'react';
import { Bookmark, Headphones, Menu, Search, X } from 'lucide-react';
import { fr } from '../i18n/fr';
import type { AppRoute } from '../types/editorial';
import { routeToPath } from '../utils/routes';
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
    {
      label: bookmarkCount > 0 ? `${fr.nav.bookmarks} (${bookmarkCount})` : fr.nav.bookmarks,
      target: { view: 'favoris' },
      active: route.view === 'favoris',
    },
    { label: fr.nav.author, target: { view: 'auteur' }, active: route.view === 'auteur' },
    { label: 'Administrateur', target: { view: 'admin' }, active: route.view === 'admin' },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, target: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="site-header sticky top-0 z-40 bg-[#FAF7F0] border-b border-[#E8DCC4]">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Zone 1 : Logo et nom complet du site (jamais coupé sur téléphone) */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, { view: 'home' })}
          className="flex items-center gap-2 sm:gap-2.5 text-[#1F3D2B] hover:text-[#152A1D] transition-colors text-left min-w-0 lg:shrink-0"
          aria-label="Les Enseignantes Silencieuses — Accueil"
        >
          <BrandMark className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 text-[#1F3D2B]" />
          <span className="font-serif font-semibold text-[15px] leading-[1.12] sm:text-[19px] sm:leading-none xl:text-[21px] tracking-[0.005em] sm:whitespace-nowrap">
            Les Enseignantes Silencieuses
          </span>
        </a>

        {/* Zone 2 : Navigation principale sur ordinateur (inclut Favoris) */}
        <nav
          className="hidden lg:flex items-center gap-3.5 xl:gap-6 text-[13px] xl:text-[14px] font-medium text-[#4A544C]"
          aria-label="Navigation principale"
        >
          {navItems.map((item) => (
            <a
              key={item.target.view}
              href={routeToPath(item.target)}
              onClick={(e) => handleLinkClick(e, item.target)}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                item.active
                  ? 'text-[#1F3D2B] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-[#B8963E]'
                  : 'hover:text-[#1F3D2B]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3 : Recherche & accès espace audio (+ menu mobile) */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={fr.nav.search}
            title={fr.nav.search}
            className="inline-flex items-center justify-center gap-2 min-w-[40px] h-[40px] sm:min-w-[42px] sm:h-[42px] px-2 text-[#1F3D2B] hover:bg-[#E8DCC4]/60 transition-colors cursor-pointer"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
            <span className="hidden xl:inline text-[13px] font-medium whitespace-nowrap">
              {fr.nav.search}
            </span>
          </button>

          <a
            href="/audio"
            onClick={(e) => handleLinkClick(e, { view: 'audio' })}
            aria-label={fr.nav.openAudio}
            title={fr.audio.title}
            className={`inline-flex items-center justify-center gap-2 min-w-[40px] h-[40px] sm:min-w-[42px] sm:h-[42px] px-2 border transition-colors ${
              route.view === 'audio' || hasActiveAudio
                ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                : 'border-[#1F3D2B]/25 text-[#1F3D2B] hover:bg-[#1F3D2B] hover:text-[#FAF7F0]'
            }`}
          >
            <Headphones className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? fr.nav.closeMenu : fr.nav.openMenu}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center min-w-[40px] h-[40px] text-[#1F3D2B] hover:bg-[#E8DCC4]/60 transition-colors cursor-pointer"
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
              <a
                key={item.target.view}
                href={routeToPath(item.target)}
                onClick={(e) => handleLinkClick(e, item.target)}
                className={`py-3.5 text-left text-[15px] font-medium flex items-center justify-between ${
                  item.active ? 'text-[#1F3D2B]' : 'text-[#4A544C]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {item.target.view === 'favoris' && (
                    <Bookmark className="w-4 h-4" strokeWidth={1.75} />
                  )}
                  {item.label}
                </span>
                {item.active && <span className="text-[12px] text-[#7F631F]">Page active</span>}
              </a>
            ))}
            <a
              href="/charte"
              onClick={(e) => handleLinkClick(e, { view: 'charte' })}
              className="py-3.5 text-left text-[15px] font-medium text-[#4A544C]"
            >
              {fr.nav.charter}
            </a>
          </nav>
        </div>
      )}
    </header>
  );
};
