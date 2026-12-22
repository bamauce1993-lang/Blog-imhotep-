import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { EXAMPLE_ARTICLES } from '../data/editorialContent';
import type { Article } from '../types/editorial';
import { db, handleFirestoreError, OperationType } from './firebase';

const ARTICLES_COLLECTION = 'articles';
const ADMINS_COLLECTION = 'admins';

export interface FirestoreArticlePayload {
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
  authorUid?: string;
  status: 'draft' | 'published';
}

/**
 * Generates a Firestore-safe document ID / slug from French text.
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
 * Sanitizes and truncates an article payload to respect firestore.rules bounds.
 */
function sanitizeArticleData(input: FirestoreArticlePayload): FirestoreArticlePayload {
  const safeSlug = slugifyFrench(input.slug || input.title || 'article') || 'article';
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(input.publishedAt)
    ? input.publishedAt
    : new Date().toISOString().slice(0, 10);

  const cleaned: FirestoreArticlePayload = {
    slug: safeSlug,
    rubrique: input.rubrique,
    title: (input.title || 'Sans titre').trim().slice(0, 240),
    subtitle: (input.subtitle || '').trim().slice(0, 420),
    introduction: (input.introduction || '').trim().slice(0, 3000),
    author: (input.author || 'BATCHO Maurice').trim().slice(0, 120),
    publishedAt: safeDate,
    readingMinutes: Math.min(180, Math.max(1, Math.round(Number(input.readingMinutes) || 1))),
    isExample: Boolean(input.isExample),
    hasMedicinalContext: Boolean(input.hasMedicinalContext),
    primaryTag: input.primaryTag,
    tags: input.tags.length > 0 ? Array.from(new Set(input.tags)).slice(0, 5) : [input.primaryTag],
    keywords: input.keywords
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 20),
    image: (input.image || '').trim().slice(0, 1000),
    imageAlt: (input.imageAlt || '').trim().slice(0, 300),
    isAiGenerated: Boolean(input.isAiGenerated),
    sections: input.sections.slice(0, 30).map((s) => ({
      heading: (s.heading || '').trim().slice(0, 240),
      ...(s.epistemicTag ? { epistemicTag: s.epistemicTag } : {}),
      paragraphs: s.paragraphs.map((p) => p.slice(0, 8000)).slice(0, 40),
      ...(s.pullQuote ? { pullQuote: s.pullQuote.slice(0, 600) } : {}),
      ...(s.figure ? { figure: s.figure } : {}),
    })),
    references: input.references.slice(0, 30).map((r) => ({
      label: (r.label || '').trim().slice(0, 300),
      note: (r.note || '').trim().slice(0, 600),
      ...(r.isPlaceholder !== undefined ? { isPlaceholder: Boolean(r.isPlaceholder) } : {}),
      ...(r.url ? { url: r.url.trim().slice(0, 500) } : {}),
    })),
    relatedLinks: input.relatedLinks.slice(0, 20).map((l) => ({
      label: (l.label || '').trim().slice(0, 200),
      note: (l.note || '').trim().slice(0, 400),
    })),
    status: input.status === 'published' ? 'published' : 'draft',
  };

  if (input.featuredInLibraryNote) {
    cleaned.featuredInLibraryNote = input.featuredInLibraryNote.trim().slice(0, 200);
  }

  return cleaned;
}

/**
 * Checks whether the signed-in UID exists in /admins/{uid}.
 */
export async function checkAdminAuthorization(uid: string): Promise<{ isAdmin: boolean; name?: string }> {
  const path = `${ADMINS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, uid));
    if (!snap.exists()) return { isAdmin: false };
    const data = snap.data();
    return {
      isAdmin: data?.role === 'admin',
      name: typeof data?.name === 'string' ? data.name : undefined,
    };
  } catch (error) {
    // Permission denied means user is not authorized or rules not yet matched
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      return { isAdmin: false };
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Public read: strictly queries published articles (matches Firestore list rule).
 */
export async function fetchPublishedArticles(): Promise<StoredArticle[]> {
  try {
    const q = query(
      collection(db, ARTICLES_COLLECTION),
      where('status', '==', 'published'),
      orderBy('publishedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Omit<StoredArticle, 'id'>;
      return {
        ...data,
        id: d.id,
        status: 'published',
      };
    });
  } catch {
    // Fallback query without orderBy in case composite index is still building
    try {
      const qFallback = query(
        collection(db, ARTICLES_COLLECTION),
        where('status', '==', 'published'),
        limit(50)
      );
      const snap = await getDocs(qFallback);
      const list = snap.docs.map((d) => {
        const data = d.data() as Omit<StoredArticle, 'id'>;
        return {
          ...data,
          id: d.id,
          status: 'published' as const,
        };
      });
      return list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    } catch (innerErr) {
      console.warn('Firestore public articles read unavailable:', innerErr);
      return [];
    }
  }
}

/**
 * Admin read: fetches all articles (drafts + published).
 */
export async function fetchAllArticlesForAdmin(): Promise<StoredArticle[]> {
  try {
    const q = query(collection(db, ARTICLES_COLLECTION), limit(100));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => {
      const data = d.data() as Omit<StoredArticle, 'id'>;
      return {
        ...data,
        id: d.id,
        status: data.status === 'published' ? ('published' as const) : ('draft' as const),
      };
    });
    return list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ARTICLES_COLLECTION);
  }
}

/**
 * Creates a new article document owned by the current admin UID.
 */
export async function createArticleInFirestore(
  id: string,
  payload: FirestoreArticlePayload,
  authorUid: string
): Promise<StoredArticle> {
  const safeId = slugifyFrench(id) || `article-${Date.now()}`;
  const path = `${ARTICLES_COLLECTION}/${safeId}`;
  const clean = sanitizeArticleData(payload);

  try {
    await setDoc(doc(db, ARTICLES_COLLECTION, safeId), {
      ...clean,
      authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...clean,
      id: safeId,
      authorUid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Updates an existing article document while preserving immutable authorUid & createdAt.
 */
export async function updateArticleInFirestore(
  id: string,
  payload: FirestoreArticlePayload
): Promise<void> {
  const path = `${ARTICLES_COLLECTION}/${id}`;
  const clean = sanitizeArticleData(payload);

  try {
    await updateDoc(doc(db, ARTICLES_COLLECTION, id), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Toggles article visibility between draft and published.
 */
export async function setArticleStatusInFirestore(
  id: string,
  article: StoredArticle,
  nextStatus: 'draft' | 'published'
): Promise<void> {
  await updateArticleInFirestore(id, {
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

/**
 * Deletes an article document permanently.
 */
export async function deleteArticleFromFirestore(id: string): Promise<void> {
  const path = `${ARTICLES_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, ARTICLES_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Idempotent one-time migration of the 6 starter example articles into Firestore
 * triggered explicitly by the authenticated administrator.
 */
export async function migrateExampleArticlesToFirestore(
  authorUid: string,
  existingIds: Set<string>
): Promise<number> {
  const batch = writeBatch(db);
  let migrated = 0;

  for (const ex of EXAMPLE_ARTICLES) {
    if (existingIds.has(ex.id)) continue;
    const clean = sanitizeArticleData({
      slug: ex.slug,
      rubrique: ex.rubrique,
      title: ex.title,
      subtitle: ex.subtitle,
      introduction: ex.introduction,
      author: ex.author,
      publishedAt: ex.publishedAt,
      readingMinutes: ex.readingMinutes,
      isExample: true,
      hasMedicinalContext: Boolean(ex.hasMedicinalContext),
      primaryTag: ex.primaryTag,
      tags: ex.tags,
      keywords: ex.keywords,
      image: ex.image || '',
      imageAlt: ex.imageAlt,
      isAiGenerated: Boolean(ex.isAiGenerated),
      sections: ex.sections,
      references: ex.references,
      relatedLinks: ex.relatedLinks,
      featuredInLibraryNote: ex.featuredInLibraryNote,
      status: 'published',
    });

    batch.set(doc(db, ARTICLES_COLLECTION, ex.id), {
      ...clean,
      authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    migrated++;
  }

  if (migrated === 0) return 0;

  try {
    await batch.commit();
    return migrated;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ARTICLES_COLLECTION);
  }
}
