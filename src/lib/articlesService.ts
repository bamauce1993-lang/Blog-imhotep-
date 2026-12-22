import { isDriveConfigured } from '../config/driveConfig';
import { EXAMPLE_ARTICLES } from '../data/editorialContent';
import type { Article } from '../types/editorial';
import type { SitePagesContent } from '../types/siteContent';
import { callDriveGet, callDrivePost, type DriveApiResponse } from './driveClient';

export interface ArticlePayload {
  slug: string;
  rubrique: Article['rubrique'];
  title: string;
  subtitle: string;
  introduction: string;
  author: string;
  publishedAt: string;
  readingMinutes: number;
  isExample: boolean;
  hasMedicinalContext: boolean;
  primaryTag: Article['primaryTag'];
  tags: Article['tags'];
  keywords: string[];
  image: string;
  imageAlt: string;
  isAiGenerated: boolean;
  sections: Article['sections'];
  references: Article['references'];
  relatedLinks: Article['relatedLinks'];
  featuredInLibraryNote?: string;
  status: 'draft' | 'published';
}

export interface StoredArticle extends Article {
  status: 'draft' | 'published';
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface PublicBundle {
  articles: StoredArticle[];
  pages: Partial<SitePagesContent> | null;
}

export interface AdminLoginResult {
  token: string;
  expiresAt: number;
  authorName: string;
}

export interface AdminDriveBundle {
  articles: StoredArticle[];
  pages: Partial<SitePagesContent> | null;
  comments: Record<string, unknown>[];
  topics: Record<string, unknown>[];
  replies: Record<string, unknown>[];
}

/**
 * Generates a URL-safe slug from French text.
 */
export function slugifyFrench(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02BC'`]/g, '-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

/**
 * Generates a unique identifier even when two article titles are identical or similar.
 */
export function generateUniqueArticleId(title: string): string {
  const base = slugifyFrench(title).slice(0, 60) || 'article';
  let suffix = '';
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    suffix = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
  } else {
    suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }
  return `${base}-${suffix}`;
}

function normalizeArticle(raw: Record<string, unknown>): StoredArticle {
  return {
    ...(raw as unknown as StoredArticle),
    id: String(raw.id || ''),
    slug: String(raw.slug || 'article'),
    status: raw.status === 'published' ? 'published' : 'draft',
  };
}

/**
 * Public read: fetches published articles and editable site pages from Google Drive.
 */
export async function fetchPublicBundle(): Promise<PublicBundle | null> {
  if (!isDriveConfigured()) return null;
  try {
    const res = await callDriveGet<
      DriveApiResponse & {
        articles?: Record<string, unknown>[];
        pages?: Partial<SitePagesContent> | null;
      }
    >('public_bundle');
    const articles = Array.isArray(res.articles)
      ? res.articles
          .filter((a) => a && a.status === 'published')
          .map(normalizeArticle)
      : [];
    const pages = res.pages && typeof res.pages === 'object' ? res.pages : null;
    return { articles, pages };
  } catch (err) {
    console.warn('Lecture publique Google Drive indisponible :', err);
    return null;
  }
}

export async function fetchPublishedArticles(): Promise<StoredArticle[]> {
  const bundle = await fetchPublicBundle();
  return bundle ? bundle.articles : [];
}

// ─── Authentification & session administrateur (jeton gardé en mémoire uniquement) ───

export async function loginAdminWithCode(accessCode: string): Promise<AdminLoginResult> {
  const res = await callDrivePost<
    DriveApiResponse & {
      token?: string;
      expiresAt?: number;
      authorName?: string;
    }
  >('admin_login', { accessCode });

  if (!res.token || typeof res.expiresAt !== 'number') {
    throw new Error('Réponse de connexion incomplète.');
  }

  return {
    token: res.token,
    expiresAt: res.expiresAt,
    authorName: typeof res.authorName === 'string' ? res.authorName : 'BATCHO Maurice',
  };
}

export async function logoutAdminSession(token: string): Promise<void> {
  if (!token || !isDriveConfigured()) return;
  try {
    await callDrivePost('admin_logout', { token });
  } catch {
    // Ignore logout network errors; local memory token is still cleared immediately
  }
}

export async function fetchAdminDriveBundle(token: string): Promise<AdminDriveBundle> {
  const res = await callDrivePost<
    DriveApiResponse & {
      articles?: Record<string, unknown>[];
      pages?: Partial<SitePagesContent> | null;
      comments?: Record<string, unknown>[];
      topics?: Record<string, unknown>[];
      replies?: Record<string, unknown>[];
    }
  >('admin_data', { token });

  return {
    articles: Array.isArray(res.articles) ? res.articles.map(normalizeArticle) : [],
    pages: res.pages && typeof res.pages === 'object' ? res.pages : null,
    comments: Array.isArray(res.comments) ? res.comments : [],
    topics: Array.isArray(res.topics) ? res.topics : [],
    replies: Array.isArray(res.replies) ? res.replies : [],
  };
}

// ─── Gestion des articles (protégée par session) ─────────────────────────────

export async function saveArticleViaDrive(
  token: string,
  id: string,
  payload: ArticlePayload
): Promise<StoredArticle> {
  const res = await callDrivePost<DriveApiResponse & { article?: Record<string, unknown> }>(
    'admin_save_article',
    {
      token,
      article: {
        ...payload,
        id,
      },
    }
  );
  if (!res.article) {
    throw new Error('L’article n’a pas pu être confirmé par Google Drive.');
  }
  return normalizeArticle(res.article);
}

export async function setArticleStatusViaDrive(
  token: string,
  article: StoredArticle,
  nextStatus: 'draft' | 'published'
): Promise<StoredArticle> {
  return saveArticleViaDrive(token, article.id, {
    slug: article.slug,
    rubrique: article.rubrique,
    title: article.title,
    subtitle: article.subtitle,
    introduction: article.introduction,
    author: article.author,
    publishedAt: article.publishedAt,
    readingMinutes: article.readingMinutes,
    isExample: article.isExample,
    hasMedicinalContext: Boolean(article.hasMedicinalContext),
    primaryTag: article.primaryTag,
    tags: article.tags,
    keywords: article.keywords,
    image: article.image || '',
    imageAlt: article.imageAlt,
    isAiGenerated: Boolean(article.isAiGenerated),
    sections: article.sections,
    references: article.references,
    relatedLinks: article.relatedLinks,
    featuredInLibraryNote: article.featuredInLibraryNote,
    status: nextStatus,
  });
}

export async function deleteArticleViaDrive(token: string, id: string): Promise<void> {
  await callDrivePost('admin_delete_article', { token, id });
}

export async function importExampleArticlesViaDrive(
  token: string,
  existingIds: Set<string>
): Promise<number> {
  const candidates = EXAMPLE_ARTICLES.filter((ex) => !existingIds.has(ex.id)).map((ex) => ({
    ...ex,
    isExample: true,
    status: 'published' as const,
  }));
  if (candidates.length === 0) return 0;

  const res = await callDrivePost<DriveApiResponse & { added?: number }>(
    'admin_import_examples',
    {
      token,
      articles: candidates,
    }
  );
  return typeof res.added === 'number' ? res.added : 0;
}

// ─── Pages du site & envoi d'images compressées vers Google Drive ────────────

export async function savePagesViaDrive(
  token: string,
  pages: SitePagesContent
): Promise<SitePagesContent> {
  const res = await callDrivePost<DriveApiResponse & { pages?: SitePagesContent }>(
    'admin_save_pages',
    { token, pages }
  );
  return res.pages || pages;
}

export async function uploadImageViaDrive(
  token: string,
  input: { dataUrl: string; fileName?: string }
): Promise<{ fileId: string; url: string }> {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(input.dataUrl);
  if (!match) {
    throw new Error('Format d’image non pris en charge (utilisez JPEG, PNG ou WebP).');
  }
  const mimeType = match[1];
  const base64Data = match[2];

  const res = await callDrivePost<DriveApiResponse & { fileId?: string; url?: string }>(
    'admin_upload_image',
    {
      token,
      mimeType,
      base64Data,
      fileName: input.fileName || 'photo.jpg',
    }
  );
  if (!res.url) {
    throw new Error('Le lien de l’image n’a pas été retourné par Google Drive.');
  }
  return {
    fileId: String(res.fileId || ''),
    url: String(res.url),
  };
}
