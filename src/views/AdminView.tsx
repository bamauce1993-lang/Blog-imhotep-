import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bold,
  Database,
  Download,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  Italic,
  Link2,
  List,
  Lock,
  LogOut,
  MessageSquareText,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { isDriveConfigured } from '../config/driveConfig';
import { mergeSitePages } from '../data/defaultSitePages';
import { HERO_IMAGE, RUBRIQUES } from '../data/editorialContent';
import { fr } from '../i18n/fr';
import {
  deleteArticleViaDrive,
  fetchAdminDriveBundle,
  generateUniqueArticleId,
  importExampleArticlesViaDrive,
  loginAdminWithCode,
  logoutAdminSession,
  saveArticleViaDrive,
  setArticleStatusViaDrive,
  slugifyFrench,
  uploadImageViaDrive,
  type ArticlePayload,
  type StoredArticle,
} from '../lib/articlesService';
import {
  mapComment,
  mapReply,
  mapTopic,
  type CercleReply,
  type CercleTopic,
  type ReaderComment,
} from '../lib/communityService';
import { DriveApiError, pingDriveBackend } from '../lib/driveClient';
import type {
  AppRoute,
  ArticleSection,
  EpistemicKind,
  ReferenceSlot,
  RubriqueSlug,
} from '../types/editorial';
import type { SitePagesContent } from '../types/siteContent';
import {
  blobToDataUrl,
  compressImageFile,
  formatFileSize,
  type CompressedImageResult,
} from '../utils/imageCompress';
import { formatFrenchDate } from '../utils/storage';
import { AdminModerationPanel } from '../components/AdminModerationPanel';
import { AdminPagesEditor } from '../components/AdminPagesEditor';
import { EpistemicTag } from '../components/EpistemicTag';
import { ResilientImage } from '../components/ResilientImage';
import { RichTextParagraph } from '../components/RichTextContent';

interface AdminViewProps {
  onNavigate: (route: AppRoute) => void;
  onDataChanged: () => void;
  sitePages: SitePagesContent;
}

const EPISTEMIC_LIST: EpistemicKind[] = [
  'scientific_fact',
  'hypothesis',
  'traditional_knowledge',
  'philosophical_reflection',
  'spiritual_belief',
];

const BUILTIN_IMAGES = [
  { label: 'Baobab à l’aube', url: HERO_IMAGE },
  { label: 'Spécimens botaniques', url: '/src/assets/images/rubrique_botanique_1797927162039.jpg' },
  { label: 'Arbre à palabres', url: '/src/assets/images/rubrique_sagesse_1797927161266.jpg' },
  { label: 'Cernes et feuille', url: '/src/assets/images/rubrique_science_1797927164267.jpg' },
  { label: 'Racines en forêt', url: '/src/assets/images/rubrique_philosophie_1797927163591.jpg' },
  { label: 'Rosée du matin', url: '/src/assets/images/rubrique_spiritualite_1797927165336.jpg' },
];

const DRAFT_BACKUP_KEY = 'les_enseignantes_admin_draft_backup_v1';

function createBlankDraft(): ArticlePayload {
  return {
    slug: '',
    rubrique: 'botanique-et-plantes',
    title: '',
    subtitle: '',
    introduction: '',
    author: 'BATCHO Maurice',
    publishedAt: new Date().toISOString().slice(0, 10),
    readingMinutes: 4,
    isExample: false,
    hasMedicinalContext: false,
    primaryTag: 'philosophical_reflection',
    tags: ['philosophical_reflection'],
    keywords: [],
    image: HERO_IMAGE,
    imageAlt: '',
    isAiGenerated: true,
    sections: [
      {
        heading: '',
        epistemicTag: 'philosophical_reflection',
        paragraphs: [''],
      },
    ],
    references: [],
    relatedLinks: [],
    status: 'draft',
  };
}

export const AdminView: React.FC<AdminViewProps> = ({
  onNavigate,
  onDataChanged,
  sitePages,
}) => {
  const driveConfigured = isDriveConfigured();

  // Session token is kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [authorDisplayName, setAuthorDisplayName] = useState('BATCHO Maurice');

  // Access-code login form state (never hardcoded code)
  const [accessCode, setAccessCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [pingStatus, setPingStatus] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle');

  // Dashboard state
  const [activeTab, setActiveTab] = useState<'articles' | 'pages' | 'moderation'>('articles');
  const [articles, setArticles] = useState<StoredArticle[]>([]);
  const [editablePages, setEditablePages] = useState<SitePagesContent>(sitePages);
  const [comments, setComments] = useState<ReaderComment[]>([]);
  const [topics, setTopics] = useState<CercleTopic[]>([]);
  const [replies, setReplies] = useState<CercleReply[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [importingExamples, setImportingExamples] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Local backup recovery state
  const [localBackup, setLocalBackup] = useState<{
    editingId: string | null;
    draft: ArticlePayload;
    keywordsText: string;
    savedAt: number;
  } | null>(null);

  // Phone image compression & direct Drive upload state
  const [compressingImage, setCompressingImage] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [compressedImage, setCompressedImage] = useState<CompressedImageResult | null>(null);
  const [imageCompressError, setImageCompressError] = useState('');

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ArticlePayload | null>(null);
  const [keywordsText, setKeywordsText] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [autoSaveNote, setAutoSaveNote] = useState('');
  const autoSaveTimerRef = useRef<number | null>(null);
  const isSavingRef = useRef(false);
  const editingIdRef = useRef<string | null>(null);
  const pendingArticleIdRef = useRef<string | null>(null);

  const readBackupFromStorage = () => {
    try {
      const raw = window.localStorage.getItem(DRAFT_BACKUP_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.draft && typeof parsed.savedAt === 'number') {
        return parsed as {
          editingId: string | null;
          draft: ArticlePayload;
          keywordsText: string;
          savedAt: number;
        };
      }
      return null;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    editingIdRef.current = editingId;
  }, [editingId]);

  useEffect(() => {
    return () => {
      if (compressedImage?.previewUrl) {
        URL.revokeObjectURL(compressedImage.previewUrl);
      }
    };
  }, [compressedImage]);

  const handleSessionExpired = useCallback((message: string) => {
    setSessionToken(null);
    setSessionExpiresAt(null);
    setDraft(null);
    setEditingId(null);
    setAuthError(message || 'Votre session a expiré. Veuillez saisir votre code d’accès à nouveau.');
  }, []);

  // Expire session locally if timer passes
  useEffect(() => {
    if (!sessionToken || !sessionExpiresAt) return;
    const msLeft = sessionExpiresAt - Date.now();
    if (msLeft <= 0) {
      handleSessionExpired('Votre session a expiré. Veuillez vous reconnecter.');
      return;
    }
    const timer = window.setTimeout(() => {
      handleSessionExpired('Votre session a expiré par sécurité. Veuillez saisir votre code d’accès.');
    }, msLeft);
    return () => window.clearTimeout(timer);
  }, [sessionToken, sessionExpiresAt, handleSessionExpired]);

  const refreshAdminData = useCallback(
    async (tokenToUse?: string) => {
      const activeToken = tokenToUse ?? sessionToken;
      if (!activeToken) return;
      setLoadingData(true);
      setErrorMessage('');
      try {
        const bundle = await fetchAdminDriveBundle(activeToken);
        setArticles(bundle.articles);
        setEditablePages(mergeSitePages(bundle.pages));
        setComments(bundle.comments.map(mapComment));
        setTopics(bundle.topics.map(mapTopic));
        setReplies(bundle.replies.map(mapReply));
      } catch (err) {
        if (err instanceof DriveApiError && err.code === 'unauthorized') {
          handleSessionExpired(err.message);
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les données de votre Google Drive.'
        );
      } finally {
        setLoadingData(false);
      }
    },
    [sessionToken, handleSessionExpired]
  );

  useEffect(() => {
    if (sessionToken) {
      setLocalBackup(readBackupFromStorage());
      void refreshAdminData(sessionToken);
    }
  }, [sessionToken, refreshAdminData]);

  // Local safety backup + debounced automatic save for drafts (mutex protected)
  useEffect(() => {
    if (!draft || !isDirty || !sessionToken) return;

    const backupObj = {
      editingId: editingIdRef.current,
      draft,
      keywordsText,
      savedAt: Date.now(),
    };
    try {
      window.localStorage.setItem(DRAFT_BACKUP_KEY, JSON.stringify(backupObj));
      setLocalBackup(backupObj);
    } catch {
      // Ignore storage quota issues
    }

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(async () => {
      if (isSavingRef.current) return;

      if (draft.status !== 'draft' || !draft.title.trim()) {
        setAutoSaveNote('Copie locale enregistrée sur cet appareil');
        return;
      }

      isSavingRef.current = true;
      try {
        const payload: ArticlePayload = {
          ...draft,
          slug: slugifyFrench(draft.slug.trim() || draft.title),
          keywords: keywordsText
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean),
          status: 'draft',
        };
        const targetId =
          editingIdRef.current ||
          pendingArticleIdRef.current ||
          (pendingArticleIdRef.current = generateUniqueArticleId(payload.title));

        const saved = await saveArticleViaDrive(sessionToken, targetId, payload);
        editingIdRef.current = saved.id;
        setEditingId(saved.id);
        pendingArticleIdRef.current = null;
        setIsDirty(false);
        const nowStr = new Intl.DateTimeFormat('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date());
        setAutoSaveNote(`Brouillon enregistré dans Google Drive à ${nowStr}`);
        await refreshAdminData(sessionToken);
      } catch (err) {
        if (err instanceof DriveApiError && err.code === 'unauthorized') {
          handleSessionExpired(err.message);
          return;
        }
        setAutoSaveNote('Copie locale conservée (enregistrement Drive momentanément indisponible)');
      } finally {
        isSavingRef.current = false;
      }
    }, 3000);

    return () => {
      if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    };
  }, [draft, keywordsText, isDirty, sessionToken, refreshAdminData, handleSessionExpired]);

  const handlePing = async () => {
    setPingStatus('checking');
    setAuthError('');
    try {
      const ok = await pingDriveBackend();
      setPingStatus(ok ? 'ok' : 'error');
    } catch (err) {
      setPingStatus('error');
      setAuthError(
        err instanceof Error ? err.message : 'Impossible de joindre votre script Google Drive.'
      );
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessCode.trim()) return;
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await loginAdminWithCode(accessCode.trim());
      setSessionToken(res.token);
      setSessionExpiresAt(res.expiresAt);
      setAuthorDisplayName(res.authorName || 'BATCHO Maurice');
      setAccessCode('');
      setPingStatus('idle');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Code d’accès incorrect ou connexion impossible.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    const token = sessionToken;
    setDraft(null);
    setEditingId(null);
    setSessionToken(null);
    setSessionExpiresAt(null);
    setArticles([]);
    setComments([]);
    setTopics([]);
    setReplies([]);
    if (token) {
      await logoutAdminSession(token);
    }
  };

  const openNewDraft = () => {
    if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    editingIdRef.current = null;
    pendingArticleIdRef.current = null;
    setEditingId(null);
    setDraft(createBlankDraft());
    setKeywordsText('');
    setPreviewMode(false);
    setIsDirty(false);
    setAutoSaveNote('');
    setStatusMessage('');
    setActiveTab('articles');
  };

  const resumeLocalBackup = () => {
    const found = localBackup || readBackupFromStorage();
    if (!found) return;
    if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    editingIdRef.current = found.editingId;
    pendingArticleIdRef.current = null;
    setEditingId(found.editingId);
    setDraft(found.draft);
    setKeywordsText(found.keywordsText || '');
    setPreviewMode(false);
    setIsDirty(true);
    setActiveTab('articles');
    setAutoSaveNote('Copie locale récupérée — pensez à enregistrer.');
    setStatusMessage('Votre texte non enregistré a bien été restauré.');
  };

  const discardLocalBackup = () => {
    window.localStorage.removeItem(DRAFT_BACKUP_KEY);
    setLocalBackup(null);
  };

  const openEditArticle = (art: StoredArticle) => {
    if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    editingIdRef.current = art.id;
    pendingArticleIdRef.current = null;
    setEditingId(art.id);
    setDraft({
      slug: art.slug,
      rubrique: art.rubrique,
      title: art.title,
      subtitle: art.subtitle,
      introduction: art.introduction,
      author: art.author,
      publishedAt: art.publishedAt,
      readingMinutes: art.readingMinutes,
      isExample: art.isExample,
      hasMedicinalContext: Boolean(art.hasMedicinalContext),
      primaryTag: art.primaryTag,
      tags: [...art.tags],
      keywords: [...art.keywords],
      image: art.image || '',
      imageAlt: art.imageAlt,
      isAiGenerated: Boolean(art.isAiGenerated),
      sections:
        art.sections.length > 0
          ? art.sections.map((s) => ({
              ...s,
              paragraphs: [...s.paragraphs],
            }))
          : [{ heading: '', epistemicTag: art.primaryTag, paragraphs: [''] }],
      references: art.references.map((r) => ({ ...r })),
      relatedLinks: art.relatedLinks.map((l) => ({ ...l })),
      featuredInLibraryNote: art.featuredInLibraryNote,
      status: art.status,
    });
    setKeywordsText(art.keywords.join(', '));
    setPreviewMode(false);
    setIsDirty(false);
    setAutoSaveNote('');
    setStatusMessage('');
    setActiveTab('articles');
  };

  const mutateDraft = (updater: (prev: ArticlePayload) => ArticlePayload) => {
    setDraft((prev) => (prev ? updater(prev) : prev));
    setIsDirty(true);
    setAutoSaveNote('Modifications non enregistrées…');
  };

  const saveArticle = async (targetStatus: 'draft' | 'published') => {
    if (!draft || !sessionToken || isSavingRef.current) return;
    if (!draft.title.trim()) {
      setErrorMessage('Le titre de l’article est obligatoire.');
      return;
    }

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }

    isSavingRef.current = true;
    setSaving(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const payload: ArticlePayload = {
        ...draft,
        slug: slugifyFrench(draft.slug.trim() || draft.title),
        keywords: keywordsText
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
        status: targetStatus,
      };

      const targetId =
        editingIdRef.current ||
        pendingArticleIdRef.current ||
        (pendingArticleIdRef.current = generateUniqueArticleId(payload.title));

      const saved = await saveArticleViaDrive(sessionToken, targetId, payload);
      editingIdRef.current = saved.id;
      setEditingId(saved.id);
      pendingArticleIdRef.current = null;

      setDraft({ ...payload });
      setIsDirty(false);
      window.localStorage.removeItem(DRAFT_BACKUP_KEY);
      setLocalBackup(null);
      setStatusMessage(
        targetStatus === 'published'
          ? 'Article publié dans votre Google Drive et visible sur le site.'
          : 'Brouillon enregistré dans votre Google Drive.'
      );
      setAutoSaveNote(
        targetStatus === 'published' ? 'Publié et visible par les lecteurs' : 'Brouillon enregistré'
      );
      await refreshAdminData(sessionToken);
      onDataChanged();
    } catch (err) {
      if (err instanceof DriveApiError && err.code === 'unauthorized') {
        handleSessionExpired(err.message);
        return;
      }
      setErrorMessage(
        err instanceof Error ? err.message : 'Enregistrement impossible pour le moment.'
      );
    } finally {
      isSavingRef.current = false;
      setSaving(false);
    }
  };

  const handleTogglePublish = async (art: StoredArticle) => {
    if (!sessionToken) return;
    setErrorMessage('');
    setStatusMessage('');
    const nextStatus = art.status === 'published' ? 'draft' : 'published';
    try {
      await setArticleStatusViaDrive(sessionToken, art, nextStatus);
      setStatusMessage(
        nextStatus === 'published'
          ? `« ${art.title} » est désormais publié.`
          : `« ${art.title} » a été repassé en brouillon.`
      );
      await refreshAdminData(sessionToken);
      onDataChanged();
    } catch (err) {
      if (err instanceof DriveApiError && err.code === 'unauthorized') {
        handleSessionExpired(err.message);
        return;
      }
      setErrorMessage('Impossible de modifier le statut de cet article.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!sessionToken) return;
    setErrorMessage('');
    setStatusMessage('');
    try {
      await deleteArticleViaDrive(sessionToken, id);
      setConfirmDeleteId(null);
      if (editingId === id) {
        setDraft(null);
        setEditingId(null);
        editingIdRef.current = null;
      }
      setStatusMessage('Article supprimé.');
      await refreshAdminData(sessionToken);
      onDataChanged();
    } catch (err) {
      if (err instanceof DriveApiError && err.code === 'unauthorized') {
        handleSessionExpired(err.message);
        return;
      }
      setErrorMessage('Impossible de supprimer cet article.');
    }
  };

  const handleImportExamples = async () => {
    if (!sessionToken) return;
    setImportingExamples(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const existingIds = new Set(articles.map((a) => a.id));
      const count = await importExampleArticlesViaDrive(sessionToken, existingIds);
      if (count === 0) {
        setStatusMessage('Les articles d’exemple sont déjà présents dans votre Drive.');
      } else {
        setStatusMessage(`${count} article(s) d’exemple ajouté(s) dans votre Google Drive.`);
      }
      await refreshAdminData(sessionToken);
      onDataChanged();
    } catch (err) {
      if (err instanceof DriveApiError && err.code === 'unauthorized') {
        handleSessionExpired(err.message);
        return;
      }
      setErrorMessage('Impossible d’importer les exemples pour le moment.');
    } finally {
      setImportingExamples(false);
    }
  };

  const handlePhoneImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImageCompressError('');
    setCompressingImage(true);
    try {
      const result = await compressImageFile(file, { maxWidth: 1280, quality: 0.78 });
      setCompressedImage((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return result;
      });
    } catch (err) {
      setImageCompressError(
        err instanceof Error ? err.message : 'Impossible de compresser cette photo.'
      );
    } finally {
      setCompressingImage(false);
    }
  };

  const handleUploadCompressedToDrive = async () => {
    if (!compressedImage || !sessionToken) return;
    setUploadingImage(true);
    setImageCompressError('');
    try {
      const dataUrl = await blobToDataUrl(compressedImage.blob);
      const uploaded = await uploadImageViaDrive(sessionToken, {
        dataUrl,
        fileName: compressedImage.fileName,
      });
      mutateDraft((prev) => ({
        ...prev,
        image: uploaded.url,
        isAiGenerated: false,
      }));
      setStatusMessage('Photo enregistrée dans votre dossier Google Drive et liée à l’article.');
    } catch (err) {
      if (err instanceof DriveApiError && err.code === 'unauthorized') {
        handleSessionExpired(err.message);
        return;
      }
      setImageCompressError(
        err instanceof Error ? err.message : 'Impossible d’envoyer cette image vers Google Drive.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const insertFormat = (sectionIdx: number, tokenStart: string, tokenEnd: string, fallback: string) => {
    mutateDraft((prev) => {
      const nextSections = [...prev.sections];
      const sec = nextSections[sectionIdx];
      const currentText = sec.paragraphs.join('\n\n');
      const addition = currentText
        ? `${currentText} ${tokenStart}${fallback}${tokenEnd}`
        : `${tokenStart}${fallback}${tokenEnd}`;
      nextSections[sectionIdx] = { ...sec, paragraphs: [addition] };
      return { ...prev, sections: nextSections };
    });
  };

  const moderationAlertCount =
    comments.filter((c) => c.status === 'pending' || c.reportsCount > 0).length +
    topics.filter((t) => t.status === 'pending' || t.reportsCount > 0).length +
    replies.filter((r) => r.status === 'pending' || r.reportsCount > 0).length;

  const remainingMinutes = sessionExpiresAt
    ? Math.max(1, Math.round((sessionExpiresAt - Date.now()) / 60000))
    : null;

  // ─── Setup notice if VITE_APPS_SCRIPT_URL is not yet configured ────────────
  if (!driveConfigured) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 md:py-24">
        <div className="border border-[#E8DCC4] bg-[#F2EBD9]/50 p-7 sm:p-9 space-y-5">
          <div className="space-y-2">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
              Configuration initiale
            </p>
            <h1 className="font-serif text-[34px] leading-tight text-[#1F3D2B]">
              Connecter votre dossier Google Drive
            </h1>
            <p className="text-[15px] text-[#4A544C] leading-relaxed">
              Le site est prêt à enregistrer vos articles, les textes de toutes les pages et les
              commentaires dans un dossier privé de votre Google Drive. Il suffit de coller
              l’adresse de votre script Google Apps Script.
            </p>
          </div>

          <ol className="list-decimal pl-5 space-y-2.5 text-[14px] text-[#1C241E] leading-relaxed">
            <li>
              Ouvrez <strong>script.google.com</strong> avec votre compte Google et créez un
              nouveau projet.
            </li>
            <li>
              Copiez le contenu du fichier <strong>google-apps-script/Code.gs</strong> dans
              l’éditeur, puis enregistrez.
            </li>
            <li>
              Dans <strong>Paramètres du projet → Propriétés du script</strong>, ajoutez la clé{' '}
              <strong>ADMIN_ACCESS_CODE</strong> avec votre code secret personnel (jamais inscrit
              dans le site).
            </li>
            <li>
              Exécutez une fois la fonction <strong>initialiserDossierDrive</strong> pour créer le
              dossier privé dans votre Drive.
            </li>
            <li>
              Cliquez sur <strong>Déployer → Nouveau déploiement → Application Web</strong>{' '}
              (Exécuter en tant que : <strong>Moi</strong> ; Qui a accès :{' '}
              <strong>Tout le monde</strong>).
            </li>
            <li>
              Ajoutez l’adresse obtenue (finissant par <strong>/exec</strong>) dans le réglage{' '}
              <strong>VITE_APPS_SCRIPT_URL</strong> de votre site, puis republiez.
            </li>
          </ol>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'home' })}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-[#1F3D2B]/35 hover:border-[#1F3D2B] text-[#1F3D2B] text-[13px] font-medium cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour au magazine</span>
          </button>
        </div>
      </div>
    );
  }

  // ─── Signed-out: Access Code login (verified server-side in Google Apps Script) ─
  if (!sessionToken) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-16 md:py-24">
        <div className="border border-[#E8DCC4] bg-[#F2EBD9]/45 p-7 sm:p-9 space-y-6">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-1.5 text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
              <Lock className="w-3.5 h-3.5" />
              <span>Espace privé</span>
            </p>
            <h1 className="font-serif text-[36px] leading-tight text-[#1F3D2B]">
              Administrateur
            </h1>
            <p className="text-[14px] text-[#4A544C] leading-relaxed">
              Saisissez votre code d’accès personnel. Il est vérifié directement par votre script
              Google Drive privé et n’est jamais enregistré dans le site.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-access-code" className="block text-[13px] font-medium text-[#1F3D2B]">
                Code d’accès
              </label>
              <div className="relative">
                <input
                  id="admin-access-code"
                  type={showCode ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="Votre code secret"
                  className="w-full px-3.5 py-2.5 pr-11 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] text-[#1C241E] focus:outline-none focus:border-[#1F3D2B]"
                />
                <button
                  type="button"
                  onClick={() => setShowCode((s) => !s)}
                  aria-label={showCode ? 'Masquer le code' : 'Afficher le code'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#4A544C] hover:text-[#1F3D2B] cursor-pointer"
                >
                  {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <p className="text-[13px] text-[#7A271A] bg-[#FEF3F2] border border-[#FECDCA] px-3.5 py-2.5 leading-snug">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 bg-[#1F3D2B] hover:bg-[#152A1D] disabled:opacity-60 text-[#FAF7F0] text-[14px] font-medium transition-colors cursor-pointer"
            >
              {authBusy ? 'Vérification…' : 'Ouvrir l’administration'}
            </button>
          </form>

          <div className="pt-2 border-t border-[#E8DCC4] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'home' })}
              className="inline-flex items-center gap-1.5 text-[13px] text-[#6B4A33] hover:text-[#1F3D2B] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour au magazine</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePing()}
              disabled={pingStatus === 'checking'}
              className="text-[12px] text-[#4A544C] hover:text-[#1F3D2B] underline decoration-[#B8963E]/60 cursor-pointer"
            >
              {pingStatus === 'checking'
                ? 'Vérification…'
                : pingStatus === 'ok'
                  ? 'Script Drive joignable'
                  : 'Tester la connexion'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Authenticated Dashboard ("BATCHO Maurice") ────────────────────────────
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
      <header className="pb-6 border-b border-[#E8DCC4] flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
            Tableau de bord sécurisé
          </p>
          <h1 className="font-serif text-[36px] md:text-[44px] leading-tight text-[#1F3D2B]">
            {authorDisplayName}
          </h1>
          <p className="text-[13px] text-[#4A544C]">
            Connecté à votre dossier Google Drive privé
            {remainingMinutes ? ` · Expiration automatique dans environ ${remainingMinutes} min` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openNewDraft}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1F3D2B] hover:bg-[#152A1D] text-[#FAF7F0] text-[13px] font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvel article</span>
          </button>

          <button
            type="button"
            onClick={() => void handleImportExamples()}
            disabled={importingExamples}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#1F3D2B]/30 hover:border-[#1F3D2B] text-[#1F3D2B] text-[13px] font-medium disabled:opacity-60 cursor-pointer"
          >
            <Database className="w-4 h-4 text-[#7F631F]" />
            <span>{importingExamples ? 'Import en cours…' : 'Importer les exemples'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E8DCC4] text-[#4A544C] hover:text-[#1F3D2B] text-[13px] font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </header>

      {/* Main Navigation Tabs */}
      {!draft && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E8DCC4] pb-4">
          <button
            type="button"
            onClick={() => setActiveTab('articles')}
            className={`px-4 py-2.5 text-[13px] font-medium border transition-colors cursor-pointer ${
              activeTab === 'articles'
                ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                : 'border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B]'
            }`}
          >
            Articles ({articles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pages')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium border transition-colors cursor-pointer ${
              activeTab === 'pages'
                ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                : 'border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Pages du site</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('moderation')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium border transition-colors cursor-pointer ${
              activeTab === 'moderation'
                ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                : 'border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B]'
            }`}
          >
            <MessageSquareText className="w-4 h-4" />
            <span>Commentaires &amp; Cercle</span>
            {moderationAlertCount > 0 && (
              <span className="text-[11px] font-semibold px-1.5 py-0.5 bg-[#D6B866] text-[#152A1D]">
                {moderationAlertCount}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Local backup recovery banner */}
      {!draft && localBackup && activeTab === 'articles' && (
        <div className="p-4 sm:p-5 border border-[#B8963E]/60 bg-[#FAF7F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[14px] font-medium text-[#1F3D2B]">
              Un texte non enregistré a été conservé sur cet appareil
              {localBackup.draft.title ? ` : « ${localBackup.draft.title} »` : '.'}
            </p>
            <p className="text-[12px] text-[#6B4A33]">
              Dernière copie locale le{' '}
              {new Intl.DateTimeFormat('fr-FR', {
                day: 'numeric',
                month: 'long',
                hour: '2-digit',
                minute: '2-digit',
              }).format(new Date(localBackup.savedAt))}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resumeLocalBackup}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1F3D2B] hover:bg-[#152A1D] text-[#FAF7F0] text-[13px] font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reprendre l’écriture</span>
            </button>
            <button
              type="button"
              onClick={discardLocalBackup}
              className="px-3 py-2 border border-[#E8DCC4] text-[#4A544C] hover:text-[#7A271A] text-[12px] cursor-pointer"
            >
              Ignorer
            </button>
          </div>
        </div>
      )}

      {/* Feedback banners */}
      {statusMessage && (
        <div className="px-4 py-3 border border-[#1F3D2B]/30 bg-[#EBF3EE] text-[#1F3D2B] text-[14px]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="px-4 py-3 border border-[#FECDCA] bg-[#FEF3F2] text-[#7A271A] text-[14px]">
          {errorMessage}
        </div>
      )}

      {/* Tab Content */}
      {!draft && activeTab === 'pages' ? (
        <AdminPagesEditor
          sessionToken={sessionToken}
          initialPages={editablePages}
          onPagesSaved={(nextPages) => {
            setEditablePages(nextPages);
            onDataChanged();
          }}
          onSessionExpired={handleSessionExpired}
        />
      ) : !draft && activeTab === 'moderation' ? (
        <AdminModerationPanel
          sessionToken={sessionToken}
          comments={comments}
          topics={topics}
          replies={replies}
          loading={loadingData}
          onRefresh={() => refreshAdminData(sessionToken)}
          onNavigate={onNavigate}
          onSessionExpired={handleSessionExpired}
        />
      ) : draft ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8DCC4]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setEditingId(null);
                }}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6B4A33] hover:text-[#1F3D2B] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Liste des articles</span>
              </button>
              <span className="text-[12px] text-[#4A544C]">
                {autoSaveNote ||
                  (draft.status === 'published' ? 'Statut : Publié' : 'Statut : Brouillon')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#1F3D2B]/30 text-[#1F3D2B] text-[13px] font-medium cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>{previewMode ? 'Revenir à l’éditeur' : 'Prévisualiser'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveArticle('draft')}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E8DCC4] bg-[#FAF7F0] text-[#1F3D2B] hover:border-[#1F3D2B] text-[13px] font-medium cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Enregistrer brouillon</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveArticle('published')}
                className="px-4 py-2 bg-[#1F3D2B] hover:bg-[#152A1D] text-[#FAF7F0] text-[13px] font-medium cursor-pointer"
              >
                {draft.status === 'published' ? 'Mettre à jour' : 'Publier'}
              </button>
            </div>
          </div>

          {previewMode ? (
            <div className="max-w-3xl mx-auto border border-[#E8DCC4] bg-[#FAF7F0] p-6 sm:p-10 space-y-6">
              <p className="text-[12px] uppercase tracking-[0.14em] text-[#7F631F]">
                Aperçu avant publication ({draft.status === 'published' ? 'Publié' : 'Brouillon'})
              </p>
              <div className="text-[13px] text-[#4A544C]">
                {RUBRIQUES.find((r) => r.slug === draft.rubrique)?.title} · {draft.author} ·{' '}
                {formatFrenchDate(draft.publishedAt)} · {draft.readingMinutes} min
              </div>
              <h2 className="font-serif text-[38px] leading-tight text-[#1F3D2B]">
                {draft.title || 'Titre de l’article'}
              </h2>
              {draft.subtitle && (
                <p className="font-serif italic text-[21px] text-[#6B4A33]">{draft.subtitle}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {draft.tags.map((t) => (
                  <EpistemicTag key={t} kind={t} />
                ))}
              </div>
              {draft.image && (
                <figure className="space-y-1.5">
                  <div className="aspect-[16/9] overflow-hidden bg-[#E8DCC4]/40">
                    <ResilientImage src={draft.image} alt={draft.imageAlt || draft.title} />
                  </div>
                  {draft.isAiGenerated && (
                    <figcaption className="text-[11px] italic text-[#4A544C]">
                      {fr.disclaimers.aiImageCredit}
                    </figcaption>
                  )}
                </figure>
              )}
              <p className="editorial-dropcap text-[17px] leading-[1.82]">{draft.introduction}</p>
              {draft.hasMedicinalContext && (
                <div className="p-4 border border-[#6B4A33]/35 bg-[#F2EBD9]/55 text-[14px]">
                  <strong>{fr.disclaimers.medicalTitle} :</strong> {fr.disclaimers.medicalBody}
                </div>
              )}
              {draft.sections.map((sec, i) => (
                <section key={i} className="space-y-3 pt-2">
                  {sec.epistemicTag && <EpistemicTag kind={sec.epistemicTag} compact />}
                  {sec.heading && (
                    <h3 className="font-serif text-[28px] text-[#1F3D2B]">{sec.heading}</h3>
                  )}
                  <RichTextParagraph text={sec.paragraphs.join('\n\n')} />
                  {sec.pullQuote && (
                    <blockquote className="py-5 border-t border-b border-[#B8963E]/55 text-center font-serif italic text-[24px] text-[#1F3D2B]">
                      « {sec.pullQuote} »
                    </blockquote>
                  )}
                </section>
              ))}
              {draft.references.length > 0 && (
                <div className="pt-6 border-t border-[#E8DCC4] space-y-2">
                  <h3 className="font-serif text-[22px] text-[#1F3D2B]">Références</h3>
                  <ul className="space-y-1.5 text-[14px] text-[#4A544C]">
                    {draft.references.map((r, i) => (
                      <li key={i}>
                        <strong>
                          {i + 1}. {r.label}
                        </strong>{' '}
                        — {r.note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-6">
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-[#1F3D2B]">Titre *</label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      mutateDraft((prev) => ({
                        ...prev,
                        title: val,
                        slug: editingId ? prev.slug : slugifyFrench(val),
                      }));
                    }}
                    placeholder="Ex. : Le baobab et l’art silencieux de la réserve"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] font-serif text-[24px] text-[#1F3D2B] focus:outline-none focus:border-[#1F3D2B]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-[#1F3D2B]">Sous-titre</label>
                  <input
                    type="text"
                    value={draft.subtitle}
                    onChange={(e) => mutateDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] focus:outline-none focus:border-[#1F3D2B]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-[#1F3D2B]">Introduction</label>
                  <textarea
                    rows={4}
                    value={draft.introduction}
                    onChange={(e) =>
                      mutateDraft((prev) => ({ ...prev, introduction: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] leading-relaxed focus:outline-none focus:border-[#1F3D2B]"
                  />
                </div>

                {/* Sections & rich text editor */}
                <div className="space-y-5 pt-2">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-[26px] text-[#1F3D2B]">
                      Sections et texte enrichi
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        mutateDraft((prev) => ({
                          ...prev,
                          sections: [
                            ...prev.sections,
                            {
                              heading: '',
                              epistemicTag: prev.primaryTag,
                              paragraphs: [''],
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1F3D2B]/30 text-[12px] font-medium text-[#1F3D2B] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Ajouter une section</span>
                    </button>
                  </div>

                  {draft.sections.map((sec: ArticleSection, sIdx: number) => (
                    <div
                      key={sIdx}
                      className="p-5 border border-[#E8DCC4] bg-[#F2EBD9]/35 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[#6B4A33]">
                          Section {sIdx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <select
                            value={sec.epistemicTag || ''}
                            onChange={(e) => {
                              const val = e.target.value as EpistemicKind | '';
                              mutateDraft((prev) => {
                                const next = [...prev.sections];
                                next[sIdx] = {
                                  ...next[sIdx],
                                  epistemicTag: val || undefined,
                                };
                                return { ...prev, sections: next };
                              });
                            }}
                            className="px-2.5 py-1 bg-[#FAF7F0] border border-[#E8DCC4] text-[12px]"
                          >
                            <option value="">Sans étiquette</option>
                            {EPISTEMIC_LIST.map((k) => (
                              <option key={k} value={k}>
                                {fr.epistemicLabels[k].label}
                              </option>
                            ))}
                          </select>
                          {draft.sections.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                mutateDraft((prev) => ({
                                  ...prev,
                                  sections: prev.sections.filter((_, i) => i !== sIdx),
                                }))
                              }
                              aria-label="Supprimer cette section"
                              className="p-1.5 text-[#7A271A] hover:bg-[#FEF3F2] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        type="text"
                        placeholder="Sous-titre de la section"
                        value={sec.heading}
                        onChange={(e) =>
                          mutateDraft((prev) => {
                            const next = [...prev.sections];
                            next[sIdx] = { ...next[sIdx], heading: e.target.value };
                            return { ...prev, sections: next };
                          })
                        }
                        className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] font-medium"
                      />

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => insertFormat(sIdx, '**', '**', 'texte en gras')}
                          title="Gras"
                          className="p-1.5 border border-[#E8DCC4] bg-[#FAF7F0] hover:border-[#1F3D2B] cursor-pointer"
                        >
                          <Bold className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormat(sIdx, '*', '*', 'texte en italique')}
                          title="Italique"
                          className="p-1.5 border border-[#E8DCC4] bg-[#FAF7F0] hover:border-[#1F3D2B] cursor-pointer"
                        >
                          <Italic className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormat(sIdx, '\n- ', '', 'élément de liste')}
                          title="Liste"
                          className="p-1.5 border border-[#E8DCC4] bg-[#FAF7F0] hover:border-[#1F3D2B] cursor-pointer"
                        >
                          <List className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormat(sIdx, '\n> ', '', 'citation')}
                          title="Citation"
                          className="p-1.5 border border-[#E8DCC4] bg-[#FAF7F0] hover:border-[#1F3D2B] cursor-pointer"
                        >
                          <Quote className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertFormat(sIdx, '[', '](https://exemple.org)', 'texte du lien')
                          }
                          title="Lien HTTPS"
                          className="p-1.5 border border-[#E8DCC4] bg-[#FAF7F0] hover:border-[#1F3D2B] cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <textarea
                        rows={6}
                        placeholder="Contenu de la section (séparez les paragraphes par une ligne vide)…"
                        value={sec.paragraphs.join('\n\n')}
                        onChange={(e) => {
                          const paras = e.target.value.split(/\n{2,}/);
                          mutateDraft((prev) => {
                            const next = [...prev.sections];
                            next[sIdx] = { ...next[sIdx], paragraphs: paras };
                            return { ...prev, sections: next };
                          });
                        }}
                        className="w-full px-3 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] leading-relaxed"
                      />

                      <input
                        type="text"
                        placeholder="Citation mise en exergue (optionnelle)"
                        value={sec.pullQuote || ''}
                        onChange={(e) =>
                          mutateDraft((prev) => {
                            const next = [...prev.sections];
                            next[sIdx] = {
                              ...next[sIdx],
                              pullQuote: e.target.value || undefined,
                            };
                            return { ...prev, sections: next };
                          })
                        }
                        className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px] italic"
                      />
                    </div>
                  ))}
                </div>

                {/* References */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-[24px] text-[#1F3D2B]">
                      Références bibliographiques
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        mutateDraft((prev) => ({
                          ...prev,
                          references: [...prev.references, { label: '', note: '' }],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1F3D2B]/30 text-[12px] font-medium text-[#1F3D2B] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Ajouter une référence</span>
                    </button>
                  </div>
                  {draft.references.map((ref: ReferenceSlot, rIdx: number) => (
                    <div
                      key={rIdx}
                      className="p-4 border border-[#E8DCC4] bg-[#F2EBD9]/30 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Titre / auteur / année"
                          value={ref.label}
                          onChange={(e) =>
                            mutateDraft((prev) => {
                              const next = [...prev.references];
                              next[rIdx] = { ...next[rIdx], label: e.target.value };
                              return { ...prev, references: next };
                            })
                          }
                          className="flex-1 px-3 py-1.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            mutateDraft((prev) => ({
                              ...prev,
                              references: prev.references.filter((_, i) => i !== rIdx),
                            }))
                          }
                          className="p-1.5 text-[#7A271A] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Précision ou note de lecture"
                        value={ref.note}
                        onChange={(e) =>
                          mutateDraft((prev) => {
                            const next = [...prev.references];
                            next[rIdx] = { ...next[rIdx], note: e.target.value };
                            return { ...prev, references: next };
                          })
                        }
                        className="w-full px-3 py-1.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Sidebar Metadata */}
              <aside className="lg:col-span-4 space-y-5">
                <div className="p-5 border border-[#E8DCC4] bg-[#F2EBD9]/40 space-y-4">
                  <h2 className="font-serif text-[22px] text-[#1F3D2B]">Paramètres</h2>

                  <div className="space-y-1">
                    <label className="text-[12px] font-medium text-[#6B4A33]">Rubrique</label>
                    <select
                      value={draft.rubrique}
                      onChange={(e) =>
                        mutateDraft((prev) => ({
                          ...prev,
                          rubrique: e.target.value as RubriqueSlug,
                        }))
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
                    >
                      {RUBRIQUES.map((r) => (
                        <option key={r.slug} value={r.slug}>
                          {r.number}. {r.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[12px] font-medium text-[#6B4A33]">
                      Adresse web de l’article
                    </label>
                    <input
                      type="text"
                      value={draft.slug}
                      onChange={(e) =>
                        mutateDraft((prev) => ({ ...prev, slug: slugifyFrench(e.target.value) }))
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px] font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[12px] font-medium text-[#6B4A33]">Date</label>
                      <input
                        type="date"
                        value={draft.publishedAt}
                        onChange={(e) =>
                          mutateDraft((prev) => ({ ...prev, publishedAt: e.target.value }))
                        }
                        className="w-full px-2.5 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[12px] font-medium text-[#6B4A33]">Lecture (min)</label>
                      <input
                        type="number"
                        min={1}
                        max={180}
                        value={draft.readingMinutes}
                        onChange={(e) =>
                          mutateDraft((prev) => ({
                            ...prev,
                            readingMinutes: Number(e.target.value) || 1,
                          }))
                        }
                        className="w-full px-2.5 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[12px] font-medium text-[#6B4A33]">Auteur</label>
                    <input
                      type="text"
                      value={draft.author}
                      onChange={(e) =>
                        mutateDraft((prev) => ({ ...prev, author: e.target.value }))
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[12px] font-medium text-[#6B4A33]">
                      Étiquette éditoriale principale
                    </label>
                    <select
                      value={draft.primaryTag}
                      onChange={(e) => {
                        const kind = e.target.value as EpistemicKind;
                        mutateDraft((prev) => ({
                          ...prev,
                          primaryTag: kind,
                          tags: prev.tags.includes(kind) ? prev.tags : [kind, ...prev.tags],
                        }));
                      }}
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px]"
                    >
                      {EPISTEMIC_LIST.map((k) => (
                        <option key={k} value={k}>
                          {fr.epistemicLabels[k].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[12px] font-medium text-[#6B4A33]">
                      Étiquettes visibles sur l’article
                    </p>
                    {EPISTEMIC_LIST.map((k) => (
                      <label key={k} className="flex items-center gap-2 text-[13px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.tags.includes(k)}
                          onChange={(e) => {
                            mutateDraft((prev) => {
                              const next = e.target.checked
                                ? Array.from(new Set([...prev.tags, k]))
                                : prev.tags.filter((x) => x !== k);
                              return {
                                ...prev,
                                tags: next.length > 0 ? next : [prev.primaryTag],
                              };
                            });
                          }}
                        />
                        <span>{fr.epistemicLabels[k].label}</span>
                      </label>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[12px] font-medium text-[#6B4A33]">
                      Mots-clés (séparés par virgules)
                    </label>
                    <input
                      type="text"
                      value={keywordsText}
                      onChange={(e) => {
                        setKeywordsText(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="baobab, Sahel, résilience"
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px]"
                    />
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[#E8DCC4]">
                    <label className="text-[12px] font-medium text-[#6B4A33]">
                      Image principale (bibliothèque, Drive ou lien)
                    </label>
                    <select
                      value={BUILTIN_IMAGES.some((b) => b.url === draft.image) ? draft.image : ''}
                      onChange={(e) => {
                        if (e.target.value) {
                          mutateDraft((prev) => ({
                            ...prev,
                            image: e.target.value,
                            isAiGenerated: true,
                          }));
                        }
                      }}
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px]"
                    >
                      <option value="">Lien d’image personnalisé…</option>
                      {BUILTIN_IMAGES.map((img) => (
                        <option key={img.url} value={img.url}>
                          {img.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="https://... (adresse sécurisée de l’image)"
                      value={draft.image}
                      onChange={(e) => mutateDraft((prev) => ({ ...prev, image: e.target.value }))}
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="Courte description de l’image"
                      value={draft.imageAlt}
                      onChange={(e) =>
                        mutateDraft((prev) => ({ ...prev, imageAlt: e.target.value }))
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px]"
                    />

                    {/* Phone image compressor + direct Google Drive upload */}
                    <div className="p-3 border border-[#E8DCC4] bg-[#FAF7F0] space-y-2.5">
                      <p className="text-[12px] font-medium text-[#1F3D2B]">
                        Ajouter une photo depuis mon téléphone
                      </p>
                      <label className="inline-flex items-center gap-2 px-3 py-2 border border-[#1F3D2B]/35 hover:border-[#1F3D2B] text-[#1F3D2B] text-[12px] font-medium cursor-pointer w-full justify-center">
                        <ImagePlus className="w-4 h-4 text-[#7F631F]" />
                        <span>
                          {compressingImage ? 'Compression…' : 'Choisir et compresser une photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => void handlePhoneImageSelect(e)}
                        />
                      </label>
                      {imageCompressError && (
                        <p className="text-[12px] text-[#7A271A]">{imageCompressError}</p>
                      )}
                      {compressedImage && (
                        <div className="space-y-2">
                          <img
                            src={compressedImage.previewUrl}
                            alt="Aperçu compressé"
                            className="w-full aspect-[16/9] object-cover border border-[#E8DCC4]"
                          />
                          <p className="text-[11px] text-[#4A544C]">
                            Poids réduit : <strong>{formatFileSize(compressedImage.originalBytes)}</strong> →{' '}
                            <strong>{formatFileSize(compressedImage.compressedBytes)}</strong> ({compressedImage.width}×{compressedImage.height}px)
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={uploadingImage}
                              onClick={() => void handleUploadCompressedToDrive()}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1F3D2B] hover:bg-[#152A1D] disabled:opacity-60 text-[#FAF7F0] text-[12px] font-medium cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>{uploadingImage ? 'Envoi…' : 'Envoyer vers mon Drive'}</span>
                            </button>
                            <a
                              href={compressedImage.previewUrl}
                              download={compressedImage.fileName}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E8DCC4] text-[#4A544C] hover:text-[#1F3D2B] text-[12px]"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Télécharger</span>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#E8DCC4] text-[13px]">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.isAiGenerated}
                        onChange={(e) =>
                          mutateDraft((prev) => ({ ...prev, isAiGenerated: e.target.checked }))
                        }
                      />
                      <span>Image générée par IA</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.hasMedicinalContext}
                        onChange={(e) =>
                          mutateDraft((prev) => ({
                            ...prev,
                            hasMedicinalContext: e.target.checked,
                          }))
                        }
                      />
                      <span>Afficher l’avertissement médical</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.isExample}
                        onChange={(e) =>
                          mutateDraft((prev) => ({ ...prev, isExample: e.target.checked }))
                        }
                      />
                      <span>Marquer comme « Exemple »</span>
                    </label>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      ) : (
        <section className="space-y-4">
          {loadingData ? (
            <p className="py-12 text-center text-[#4A544C]">Chargement de vos articles…</p>
          ) : articles.length === 0 ? (
            <div className="py-14 px-6 border border-[#E8DCC4] bg-[#F2EBD9]/40 text-center space-y-4">
              <p className="font-serif text-[26px] text-[#1F3D2B]">
                Aucun article enregistré dans votre Drive pour le moment
              </p>
              <p className="text-[14px] text-[#4A544C] max-w-md mx-auto">
                Cliquez sur <strong>« Importer les exemples »</strong> pour copier les 6 articles
                de départ dans votre dossier Google Drive, ou créez votre premier article.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8DCC4] border-t border-b border-[#E8DCC4]">
              {articles.map((art) => (
                <div
                  key={art.id}
                  className="py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#4A544C]">
                      <span
                        className={`px-2 py-0.5 font-medium border ${
                          art.status === 'published'
                            ? 'border-[#1F3D2B]/35 text-[#1F3D2B] bg-[#EBF3EE]'
                            : 'border-[#B8963E]/55 text-[#7F631F] bg-[#FAF7F0]'
                        }`}
                      >
                        {art.status === 'published' ? 'Publié' : 'Brouillon'}
                      </span>
                      <span>{RUBRIQUES.find((r) => r.slug === art.rubrique)?.title}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatFrenchDate(art.publishedAt)}</span>
                      {art.isExample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#7F631F]">Exemple</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-serif text-[24px] leading-snug text-[#1F3D2B] truncate">
                      {art.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditArticle(art)}
                      className="px-3.5 py-2 border border-[#1F3D2B]/30 hover:border-[#1F3D2B] text-[#1F3D2B] text-[12px] font-medium cursor-pointer"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleTogglePublish(art)}
                      className="px-3.5 py-2 border border-[#E8DCC4] hover:border-[#1F3D2B] text-[#1F3D2B] text-[12px] font-medium cursor-pointer"
                    >
                      {art.status === 'published' ? 'Dépublier' : 'Publier'}
                    </button>
                    {art.status === 'published' && (
                      <button
                        type="button"
                        onClick={() => onNavigate({ view: 'article', slug: art.slug })}
                        className="px-3 py-2 border border-[#E8DCC4] text-[#4A544C] hover:text-[#1F3D2B] text-[12px] cursor-pointer"
                      >
                        Voir
                      </button>
                    )}
                    {confirmDeleteId === art.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDelete(art.id)}
                          className="px-3 py-2 bg-[#7A271A] text-white text-[12px] font-medium cursor-pointer"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-2 border border-[#E8DCC4] text-[12px] cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(art.id)}
                        aria-label={`Supprimer ${art.title}`}
                        className="p-2 border border-[#E8DCC4] text-[#7A271A] hover:bg-[#FEF3F2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
