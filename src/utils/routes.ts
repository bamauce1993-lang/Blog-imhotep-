import { RUBRIQUES } from '../data/editorialContent';
import type { AppRoute, RubriqueSlug } from '../types/editorial';

export function routeToPath(route: AppRoute): string {
  switch (route.view) {
    case 'home':
      return '/';
    case 'rubriques':
      return '/rubriques';
    case 'rubrique':
      return `/rubriques/${route.slug}`;
    case 'article':
      return `/article/${route.slug}`;
    case 'auteur':
      return '/auteur';
    case 'audio':
      return '/audio';
    case 'cercle':
      return '/cercle';
    case 'favoris':
      return '/favoris';
    case 'charte':
      return '/charte';
    case 'admin':
      return '/admin';
    case 'not-found':
      return window.location.pathname || '/';
  }
}

export function pathToRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { view: 'home' };

  const parts = clean.slice(1).split('/');
  if (parts[0] === 'rubriques' && parts.length === 1) {
    return { view: 'rubriques' };
  }
  if (parts[0] === 'rubriques' && parts.length === 2) {
    const match = RUBRIQUES.find((r) => r.slug === parts[1]);
    if (match) return { view: 'rubrique', slug: match.slug as RubriqueSlug };
    return { view: 'not-found', kind: 'page' };
  }
  if (parts[0] === 'article' && parts.length === 2 && parts[1]) {
    return { view: 'article', slug: decodeURIComponent(parts[1]) };
  }
  if (parts[0] === 'auteur' && parts.length === 1) return { view: 'auteur' };
  if (parts[0] === 'audio' && parts.length === 1) return { view: 'audio' };
  if (parts[0] === 'cercle' && parts.length === 1) return { view: 'cercle' };
  if (parts[0] === 'favoris' && parts.length === 1) return { view: 'favoris' };
  if (parts[0] === 'charte' && parts.length === 1) return { view: 'charte' };
  if (parts[0] === 'admin' && parts.length === 1) return { view: 'admin' };
  return { view: 'not-found', kind: 'page' };
}

/**
 * Normalise une chaîne pour la recherche : minuscules, sans accents,
 * apostrophes typographiques et droites unifiées.
 */
export function normalizeForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02BC\u2032`]/g, "'")
    .toLowerCase()
    .trim();
}
