import React, { useEffect, useState } from 'react';
import { EXAMPLE_ARTICLES, RUBRIQUES } from './data/editorialContent';
import { fr } from './i18n/fr';
import type { AppRoute, LocalAudioTrack, RubriqueSlug } from './types/editorial';
import { loadBookmarks, saveBookmarks } from './utils/storage';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { SearchOverlay } from './components/SearchOverlay';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { HomeView } from './views/HomeView';
import { RubriquesIndexView } from './views/RubriquesIndexView';
import { RubriqueView } from './views/RubriqueView';
import { ArticleView } from './views/ArticleView';
import { AuthorView } from './views/AuthorView';
import { AudioPreviewView } from './views/AudioPreviewView';
import { CerclePreviewView } from './views/CerclePreviewView';
import { BookmarksView } from './views/BookmarksView';
import { CharterView } from './views/CharterView';

function routeToHash(route: AppRoute): string {
  switch (route.view) {
    case 'home':
      return '#/';
    case 'rubriques':
      return '#/rubriques';
    case 'rubrique':
      return `#/rubriques/${route.slug}`;
    case 'article':
      return `#/article/${route.slug}`;
    case 'auteur':
      return '#/auteur';
    case 'audio':
      return '#/audio';
    case 'cercle':
      return '#/cercle';
    case 'favoris':
      return '#/favoris';
    case 'charte':
      return '#/charte';
  }
}

function hashToRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#\/?/, '').split('?')[0];
  if (!clean) return { view: 'home' };
  const parts = clean.split('/');
  if (parts[0] === 'rubriques' && parts[1]) {
    const match = RUBRIQUES.find((r) => r.slug === parts[1]);
    if (match) return { view: 'rubrique', slug: match.slug as RubriqueSlug };
    return { view: 'rubriques' };
  }
  if (parts[0] === 'rubriques') return { view: 'rubriques' };
  if (parts[0] === 'article' && parts[1]) return { view: 'article', slug: parts[1] };
  if (parts[0] === 'auteur') return { view: 'auteur' };
  if (parts[0] === 'audio') return { view: 'audio' };
  if (parts[0] === 'cercle') return { view: 'cercle' };
  if (parts[0] === 'favoris') return { view: 'favoris' };
  if (parts[0] === 'charte') return { view: 'charte' };
  return { view: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? hashToRoute(window.location.hash) : { view: 'home' }
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [activeAudio, setActiveAudio] = useState<LocalAudioTrack | null>(null);
  const [imageOverrides, setImageOverrides] = useState<Record<string, string>>({});

  useEffect(() => {
    const onHashChange = () => setRoute(hashToRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Mise à jour dynamique du titre de page (SEO & lisibilité)
  useEffect(() => {
    let pageTitle = `${fr.site.name} — Maurice BATCHO`;
    if (route.view === 'rubriques') {
      pageTitle = `Rubriques — ${fr.site.name}`;
    } else if (route.view === 'rubrique') {
      const r = RUBRIQUES.find((x) => x.slug === route.slug);
      if (r) pageTitle = `${r.title} — ${fr.site.name}`;
    } else if (route.view === 'article') {
      const a = EXAMPLE_ARTICLES.find((x) => x.slug === route.slug);
      if (a) pageTitle = `${a.title} — ${fr.site.name}`;
    } else if (route.view === 'auteur') {
      pageTitle = `À propos de Maurice BATCHO — ${fr.site.name}`;
    } else if (route.view === 'audio') {
      pageTitle = `${fr.audio.title} — ${fr.site.name}`;
    } else if (route.view === 'cercle') {
      pageTitle = `${fr.cercle.title} — ${fr.site.name}`;
    } else if (route.view === 'favoris') {
      pageTitle = `Mes favoris — ${fr.site.name}`;
    } else if (route.view === 'charte') {
      pageTitle = `Charte & confidentialité — ${fr.site.name}`;
    }
    document.title = pageTitle;
  }, [route]);

  const navigate = (next: AppRoute) => {
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleBookmark = (articleId: string) => {
    setBookmarks((prev) => {
      const exists = prev.includes(articleId);
      const updated = exists ? prev.filter((id) => id !== articleId) : [...prev, articleId];
      saveBookmarks(updated);
      return updated;
    });
  };

  const handleOverrideImage = (key: string, file: File) => {
    const url = URL.createObjectURL(file);
    setImageOverrides((prev) => {
      if (prev[key]) URL.revokeObjectURL(prev[key]);
      return { ...prev, [key]: url };
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#1C241E]">
      <Header
        route={route}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
        bookmarkCount={bookmarks.length}
        hasActiveAudio={Boolean(activeAudio)}
      />

      <main className={`flex-1 ${activeAudio ? 'pb-20' : ''}`}>
        {route.view === 'home' && (
          <HomeView
            onNavigate={navigate}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            imageOverrides={imageOverrides}
            onOverrideImage={handleOverrideImage}
          />
        )}

        {route.view === 'rubriques' && (
          <RubriquesIndexView onNavigate={navigate} imageOverrides={imageOverrides} />
        )}

        {route.view === 'rubrique' && (
          <RubriqueView
            slug={route.slug}
            onNavigate={navigate}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            imageOverrides={imageOverrides}
            onOverrideImage={handleOverrideImage}
          />
        )}

        {route.view === 'article' && (
          <ArticleView
            slug={route.slug}
            onNavigate={navigate}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            imageOverrides={imageOverrides}
            onOverrideImage={handleOverrideImage}
          />
        )}

        {route.view === 'auteur' && (
          <AuthorView
            imageOverrides={imageOverrides}
            onOverrideImage={handleOverrideImage}
          />
        )}

        {route.view === 'audio' && (
          <AudioPreviewView activeTrack={activeAudio} onPlayLocalTrack={setActiveAudio} />
        )}

        {route.view === 'cercle' && <CerclePreviewView onNavigate={navigate} />}

        {route.view === 'favoris' && (
          <BookmarksView
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            onNavigate={navigate}
          />
        )}

        {route.view === 'charte' && <CharterView />}
      </main>

      <Footer onNavigate={navigate} bookmarkCount={bookmarks.length} />

      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />

      <AudioPlayerBar track={activeAudio} onClose={() => setActiveAudio(null)} />
    </div>
  );
}
