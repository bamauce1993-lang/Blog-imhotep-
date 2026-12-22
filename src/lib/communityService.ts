import { isDriveConfigured } from '../config/driveConfig';
import {
  callDriveGet,
  callDrivePost,
  getAnonymousClientKey,
  type DriveApiResponse,
} from './driveClient';

const LAST_SUBMIT_KEY = 'les_enseignantes_last_community_post_v1';
const LIKED_KEY = 'les_enseignantes_liked_items_v1';
const REPORTED_KEY = 'les_enseignantes_reported_items_v1';
export const SUBMISSION_COOLDOWN_MS = 30_000;

export type ModerationStatus = 'pending' | 'approved';

export type CercleTheme =
  | 'botanique-et-plantes'
  | 'sagesse-africaine'
  | 'science-et-decouverte'
  | 'philosophie-et-sagesse'
  | 'spiritualite-et-nature'
  | 'bibliotheque'
  | 'libre';

export const CERCLE_THEMES: { value: CercleTheme; label: string }[] = [
  { value: 'libre', label: 'Discussion libre' },
  { value: 'botanique-et-plantes', label: 'Botanique et plantes' },
  { value: 'sagesse-africaine', label: 'Sagesse africaine' },
  { value: 'science-et-decouverte', label: 'Science et découverte' },
  { value: 'philosophie-et-sagesse', label: 'Philosophie et sagesse' },
  { value: 'spiritualite-et-nature', label: 'Spiritualité et nature' },
  { value: 'bibliotheque', label: 'Bibliothèque' },
];

export interface ReaderComment {
  id: string;
  articleId: string;
  articleSlug: string;
  articleTitle: string;
  parentId: string;
  authorName: string;
  content: string;
  status: ModerationStatus;
  likesCount: number;
  reportsCount: number;
  moderatedEdited: boolean;
  createdAtMs: number;
}

export interface CercleTopic {
  id: string;
  title: string;
  theme: CercleTheme;
  authorName: string;
  content: string;
  status: ModerationStatus;
  likesCount: number;
  reportsCount: number;
  moderatedEdited: boolean;
  createdAtMs: number;
}

export interface CercleReply {
  id: string;
  topicId: string;
  topicTitle: string;
  authorName: string;
  content: string;
  status: ModerationStatus;
  likesCount: number;
  reportsCount: number;
  moderatedEdited: boolean;
  createdAtMs: number;
}

export function formatRelativeDateFr(ms: number): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

// ─── Anti-spam local & rappel des appréciations/signalements ─────────────────

export function getRemainingCooldownSeconds(): number {
  try {
    const raw = window.localStorage.getItem(LAST_SUBMIT_KEY);
    if (!raw) return 0;
    const elapsed = Date.now() - Number(raw);
    if (elapsed >= SUBMISSION_COOLDOWN_MS) return 0;
    return Math.ceil((SUBMISSION_COOLDOWN_MS - elapsed) / 1000);
  } catch {
    return 0;
  }
}

export function markSubmittedNow(): void {
  try {
    window.localStorage.setItem(LAST_SUBMIT_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota issues
  }
}

function readIdSet(key: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function addIdToSet(key: string, id: string): void {
  try {
    const set = readIdSet(key);
    set.add(id);
    window.localStorage.setItem(key, JSON.stringify(Array.from(set).slice(-300)));
  } catch {
    // Ignore storage errors
  }
}

export function hasLikedItem(itemKey: string): boolean {
  return readIdSet(LIKED_KEY).has(itemKey);
}

export function markLikedItem(itemKey: string): void {
  addIdToSet(LIKED_KEY, itemKey);
}

export function hasReportedItem(itemKey: string): boolean {
  return readIdSet(REPORTED_KEY).has(itemKey);
}

export function markReportedItem(itemKey: string): void {
  addIdToSet(REPORTED_KEY, itemKey);
}

// ─── Nettoyage des textes avant envoi ────────────────────────────────────────

export function sanitizeAuthorName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').slice(0, 60);
}

export function sanitizeMessage(content: string, max = 1500): string {
  return content.trim().slice(0, max);
}

export function sanitizeSlugForRules(slug: string): string {
  const cleaned = slug
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
  return cleaned || 'article';
}

export function mapComment(raw: Record<string, unknown>): ReaderComment {
  return {
    id: String(raw.id || ''),
    articleId: String(raw.articleId || ''),
    articleSlug: String(raw.articleSlug || ''),
    articleTitle: String(raw.articleTitle || ''),
    parentId: String(raw.parentId || ''),
    authorName: String(raw.authorName || ''),
    content: String(raw.content || ''),
    status: raw.status === 'approved' ? 'approved' : 'pending',
    likesCount: Number(raw.likesCount) || 0,
    reportsCount: Number(raw.reportsCount) || 0,
    moderatedEdited: Boolean(raw.moderatedEdited),
    createdAtMs: Number(raw.createdAtMs) || Date.now(),
  };
}

export function mapTopic(raw: Record<string, unknown>): CercleTopic {
  return {
    id: String(raw.id || ''),
    title: String(raw.title || ''),
    theme: (typeof raw.theme === 'string' ? raw.theme : 'libre') as CercleTheme,
    authorName: String(raw.authorName || ''),
    content: String(raw.content || ''),
    status: raw.status === 'approved' ? 'approved' : 'pending',
    likesCount: Number(raw.likesCount) || 0,
    reportsCount: Number(raw.reportsCount) || 0,
    moderatedEdited: Boolean(raw.moderatedEdited),
    createdAtMs: Number(raw.createdAtMs) || Date.now(),
  };
}

export function mapReply(raw: Record<string, unknown>): CercleReply {
  return {
    id: String(raw.id || ''),
    topicId: String(raw.topicId || ''),
    topicTitle: String(raw.topicTitle || ''),
    authorName: String(raw.authorName || ''),
    content: String(raw.content || ''),
    status: raw.status === 'approved' ? 'approved' : 'pending',
    likesCount: Number(raw.likesCount) || 0,
    reportsCount: Number(raw.reportsCount) || 0,
    moderatedEdited: Boolean(raw.moderatedEdited),
    createdAtMs: Number(raw.createdAtMs) || Date.now(),
  };
}

// ─── Commentaires sous les articles ──────────────────────────────────────────

export async function fetchApprovedCommentsForArticle(articleSlug: string): Promise<ReaderComment[]> {
  if (!isDriveConfigured()) return [];
  const safeSlug = sanitizeSlugForRules(articleSlug);
  try {
    const res = await callDriveGet<DriveApiResponse & { comments?: Record<string, unknown>[] }>(
      'public_comments',
      { articleSlug: safeSlug }
    );
    return Array.isArray(res.comments)
      ? res.comments
          .filter((c) => c && c.status === 'approved')
          .map(mapComment)
          .sort((a, b) => a.createdAtMs - b.createdAtMs)
      : [];
  } catch (err) {
    console.warn('Chargement des commentaires indisponible :', err);
    return [];
  }
}

export async function createPendingComment(input: {
  articleId: string;
  articleSlug: string;
  articleTitle: string;
  parentId?: string;
  authorName: string;
  content: string;
  website?: string;
}): Promise<string> {
  const res = await callDrivePost<DriveApiResponse & { id?: string }>('submit_comment', {
    articleId: input.articleId,
    articleSlug: sanitizeSlugForRules(input.articleSlug),
    articleTitle: input.articleTitle.trim().slice(0, 240) || 'Article',
    parentId: input.parentId || '',
    authorName: sanitizeAuthorName(input.authorName),
    content: sanitizeMessage(input.content, 1500),
    website: input.website || '',
    clientKey: getAnonymousClientKey(),
  });
  return String(res.id || '');
}

export async function incrementCommentLike(id: string): Promise<void> {
  await callDrivePost('react_like', { kind: 'comment', id, clientKey: getAnonymousClientKey() });
}

export async function incrementCommentReport(id: string): Promise<void> {
  await callDrivePost('react_report', { kind: 'comment', id, clientKey: getAnonymousClientKey() });
}

// ─── Le Cercle des Curieux ───────────────────────────────────────────────────

export async function fetchPublicCercle(): Promise<{
  topics: CercleTopic[];
  replies: CercleReply[];
}> {
  if (!isDriveConfigured()) return { topics: [], replies: [] };
  try {
    const res = await callDriveGet<
      DriveApiResponse & {
        topics?: Record<string, unknown>[];
        replies?: Record<string, unknown>[];
      }
    >('public_cercle');

    const topics = Array.isArray(res.topics)
      ? res.topics
          .filter((t) => t && t.status === 'approved')
          .map(mapTopic)
          .sort((a, b) => b.createdAtMs - a.createdAtMs)
      : [];
    const replies = Array.isArray(res.replies)
      ? res.replies
          .filter((r) => r && r.status === 'approved')
          .map(mapReply)
          .sort((a, b) => a.createdAtMs - b.createdAtMs)
      : [];

    return { topics, replies };
  } catch (err) {
    console.warn('Chargement du Cercle des Curieux indisponible :', err);
    return { topics: [], replies: [] };
  }
}

export async function createPendingTopic(input: {
  title: string;
  theme: CercleTheme;
  authorName: string;
  content: string;
  website?: string;
}): Promise<string> {
  const res = await callDrivePost<DriveApiResponse & { id?: string }>('submit_topic', {
    title: input.title.trim().slice(0, 140),
    theme: input.theme,
    authorName: sanitizeAuthorName(input.authorName),
    content: sanitizeMessage(input.content, 2000),
    website: input.website || '',
    clientKey: getAnonymousClientKey(),
  });
  return String(res.id || '');
}

export async function createPendingReply(input: {
  topicId: string;
  topicTitle: string;
  authorName: string;
  content: string;
  website?: string;
}): Promise<string> {
  const res = await callDrivePost<DriveApiResponse & { id?: string }>('submit_reply', {
    topicId: input.topicId,
    topicTitle: input.topicTitle.trim().slice(0, 140) || 'Sujet',
    authorName: sanitizeAuthorName(input.authorName),
    content: sanitizeMessage(input.content, 1500),
    website: input.website || '',
    clientKey: getAnonymousClientKey(),
  });
  return String(res.id || '');
}

export async function incrementTopicLike(id: string): Promise<void> {
  await callDrivePost('react_like', { kind: 'topic', id, clientKey: getAnonymousClientKey() });
}

export async function incrementTopicReport(id: string): Promise<void> {
  await callDrivePost('react_report', { kind: 'topic', id, clientKey: getAnonymousClientKey() });
}

export async function incrementReplyLike(id: string): Promise<void> {
  await callDrivePost('react_like', { kind: 'reply', id, clientKey: getAnonymousClientKey() });
}

export async function incrementReplyReport(id: string): Promise<void> {
  await callDrivePost('react_report', { kind: 'reply', id, clientKey: getAnonymousClientKey() });
}

// ─── Modération administrateur (protégée par jeton de session) ───────────────

export type CommunityItemKind = 'comment' | 'topic' | 'reply';
export type ModerationOperation = 'approve' | 'edit' | 'delete' | 'reset_reports';

export async function moderateCommunityItem(
  token: string,
  payload: {
    kind: CommunityItemKind;
    id: string;
    operation: ModerationOperation;
    title?: string;
    authorName?: string;
    content?: string;
  }
): Promise<void> {
  await callDrivePost('admin_moderate_item', {
    token,
    ...payload,
  });
}
