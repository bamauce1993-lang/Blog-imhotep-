import React, { useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  Bold,
  Check,
  Copy,
  Database,
  Eye,
  EyeOff,
  Italic,
  Link2,
  List,
  LogOut,
  Plus,
  Quote,
  Save,
  Trash2,
} from 'lucide-react';
import { HERO_IMAGE, RUBRIQUES } from '../data/editorialContent';
import { fr } from '../i18n/fr';
import {
  checkAdminAuthorization,
  createArticleInFirestore,
  deleteArticleFromFirestore,
  fetchAllArticlesForAdmin,
  migrateExampleArticlesToFirestore,
  setArticleStatusInFirestore,
  slugifyFrench,
  updateArticleInFirestore,
  type FirestoreArticlePayload,
  type StoredArticle,
} from '../lib/articlesService';
import { auth, firebaseProjectInfo } from '../lib/firebase';
import type { AppRoute, ArticleSection, EpistemicKind, ReferenceSlot, RubriqueSlug } from '../types/editorial';
import { formatFrenchDate } from '../utils/storage';
import { EpistemicTag } from '../components/EpistemicTag';
import { RichTextParagraph } from '../components/RichTextContent';
import { ResilientImage } from '../components/ResilientImage';

interface AdminViewProps {
  onNavigate: (route: AppRoute) => void;
  onArticlesChanged: () => void;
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

function createBlankDraft(): FirestoreArticlePayload {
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

function formatAuthError(code?: string, message?: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Adresse e-mail ou mot de passe incorrect.';
    case 'auth/invalid-email':
      return 'Veuillez saisir une adresse e-mail valide.';
    case 'auth/operation-not-allowed':
      return 'La connexion par e-mail et mot de passe n’est pas encore activée dans la console Firebase (Authentication → Sign-in method → E-mail/Mot de passe).';
    case 'auth/too-many-requests':
      return 'Trop de tentatives récentes. Patientez quelques instants avant de réessayer.';
    case 'auth/network-request-failed':
      return 'Connexion réseau impossible. Vérifiez votre accès Internet.';
    default:
      return message || 'Connexion impossible pour le moment.';
  }
}

export const AdminView: React.FC<AdminViewProps> = ({ onNavigate, onArticlesChanged }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  // Login form state (never hardcoded password)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [copiedUid, setCopiedUid] = useState(false);

  // Dashboard state
  const [articles, setArticles] = useState<StoredArticle[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [migrating, setMigrating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<FirestoreArticlePayload | null>(null);
  const [keywordsText, setKeywordsText] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [autoSaveNote, setAutoSaveNote] = useState('');
  const autoSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAuthError('');
      if (!nextUser) {
        setIsAuthorized(null);
        setArticles([]);
        return;
      }
      setIsAuthorized(null);
      try {
        const res = await checkAdminAuthorization(nextUser.uid);
        setIsAuthorized(res.isAdmin);
      } catch {
        setIsAuthorized(false);
      }
    });
    return unsub;
  }, []);

  const refreshArticles = async () => {
    setLoadingArticles(true);
    setErrorMessage('');
    try {
      const list = await fetchAllArticlesForAdmin();
      setArticles(list);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? 'Impossible de charger les articles.' : String(err)
      );
    } finally {
      setLoadingArticles(false);
    }
  };

  useEffect(() => {
    if (isAuthorized === true) {
      void refreshArticles();
    }
  }, [isAuthorized]);

  // Local safety backup + debounced Firestore auto-save for drafts
  useEffect(() => {
    if (!draft || !isDirty || !user || !isAuthorized) return;

    try {
      window.localStorage.setItem(
        DRAFT_BACKUP_KEY,
        JSON.stringify({ editingId, draft, keywordsText, savedAt: Date.now() })
      );
    } catch {
      // Ignore localStorage quota issues
    }

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(async () => {
      // Auto-save to Firestore strictly for drafts (never overwrite a live published article mid-edit)
      if (draft.status !== 'draft' || !draft.title.trim()) {
        setAutoSaveNote('Sauvegarde locale active');
        return;
      }

      try {
        const payload: FirestoreArticlePayload = {
          ...draft,
          slug: draft.slug.trim() || slugifyFrench(draft.title),
          keywords: keywordsText
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean),
          status: 'draft',
        };
        if (editingId) {
          await updateArticleInFirestore(editingId, payload);
        } else {
          const newId = slugifyFrench(payload.title) || `brouillon-${Date.now()}`;
          const created = await createArticleInFirestore(newId, payload, user.uid);
          setEditingId(created.id);
        }
        setIsDirty(false);
        const nowStr = new Intl.DateTimeFormat('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date());
        setAutoSaveNote(`Brouillon enregistré automatiquement à ${nowStr}`);
        void refreshArticles();
      } catch {
        setAutoSaveNote('Sauvegarde automatique locale active (hors ligne ou erreur d’écriture)');
      }
    }, 2500);

    return () => {
      if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    };
  }, [draft, keywordsText, isDirty, editingId, user, isAuthorized]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
    } catch (err) {
      const firebaseErr = err as { code?: string; message?: string };
      setAuthError(formatAuthError(firebaseErr.code, firebaseErr.message));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setDraft(null);
    setEditingId(null);
    await signOut(auth);
  };

  const openNewDraft = () => {
    setEditingId(null);
    setDraft(createBlankDraft());
    setKeywordsText('');
    setPreviewMode(false);
    setIsDirty(false);
    setAutoSaveNote('');
    setStatusMessage('');
  };

  const openEditArticle = (art: StoredArticle) => {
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
  };

  const mutateDraft = (updater: (prev: FirestoreArticlePayload) => FirestoreArticlePayload) => {
    setDraft((prev) => (prev ? updater(prev) : prev));
    setIsDirty(true);
    setAutoSaveNote('Modifications non enregistrées…');
  };

  const saveArticle = async (targetStatus: 'draft' | 'published') => {
    if (!draft || !user) return;
    if (!draft.title.trim()) {
      setErrorMessage('Le titre de l’article est obligatoire.');
      return;
    }
    setSaving(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const payload: FirestoreArticlePayload = {
        ...draft,
        slug: slugifyFrench(draft.slug.trim() || draft.title),
        keywords: keywordsText
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
        status: targetStatus,
      };

      if (editingId) {
        await updateArticleInFirestore(editingId, payload);
      } else {
        const newId = slugifyFrench(payload.title) || `article-${Date.now()}`;
        const created = await createArticleInFirestore(newId, payload, user.uid);
        setEditingId(created.id);
      }

      setDraft({ ...payload });
      setIsDirty(false);
      window.localStorage.removeItem(DRAFT_BACKUP_KEY);
      setStatusMessage(
        targetStatus === 'published'
          ? 'Article publié avec succès.'
          : 'Brouillon enregistré avec succès.'
      );
      setAutoSaveNote(
        targetStatus === 'published' ? 'Publié et visible par les lecteurs' : 'Brouillon enregistré'
      );
      await refreshArticles();
      onArticlesChanged();
    } catch {
      setErrorMessage(
        'Enregistrement refusé. Vérifiez que votre UID est autorisé dans la base Firestore.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (art: StoredArticle) => {
    setErrorMessage('');
    setStatusMessage('');
    const nextStatus = art.status === 'published' ? 'draft' : 'published';
    try {
      await setArticleStatusInFirestore(art.id, art, nextStatus);
      setStatusMessage(
        nextStatus === 'published' ? `« ${art.title} » est publié.` : `« ${art.title} » est dépublié.`
      );
      await refreshArticles();
      onArticlesChanged();
    } catch {
      setErrorMessage('Impossible de modifier le statut de cet article.');
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await deleteArticleFromFirestore(id);
      setConfirmDeleteId(null);
      if (editingId === id) {
        setDraft(null);
        setEditingId(null);
      }
      setStatusMessage('Article supprimé.');
      await refreshArticles();
      onArticlesChanged();
    } catch {
      setErrorMessage('Impossible de supprimer cet article.');
    }
  };

  const handleMigrateExamples = async () => {
    if (!user) return;
    setMigrating(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const existingIds = new Set(articles.map((a) => a.id));
      const count = await migrateExampleArticlesToFirestore(user.uid, existingIds);
      if (count === 0) {
        setStatusMessage('Tous les articles d’exemple sont déjà présents dans Firestore.');
      } else {
        setStatusMessage(`${count} article(s) d’exemple migré(s) vers Firestore.`);
      }
      await refreshArticles();
      onArticlesChanged();
    } catch {
      setErrorMessage('Échec de la migration des exemples vers Firestore.');
    } finally {
      setMigrating(false);
    }
  };

  const insertFormat = (sectionIdx: number, tokenStart: string, tokenEnd: string, fallback: string) => {
    mutateDraft((prev) => {
      const nextSections = [...prev.sections];
      const sec = nextSections[sectionIdx];
      const currentText = sec.paragraphs.join('\n\n');
      const addition = currentText ? `${currentText} ${tokenStart}${fallback}${tokenEnd}` : `${tokenStart}${fallback}${tokenEnd}`;
      nextSections[sectionIdx] = { ...sec, paragraphs: [addition] };
      return { ...prev, sections: nextSections };
    });
  };

  const handleCopyUid = async () => {
    if (!user) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      setCopiedUid(false);
    }
  };

  // Loading auth state
  if (!authReady) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center text-[15px] text-[#4A544C]">
        Vérification de la session…
      </div>
    );
  }

  // Signed-out: Clean Email + Password Login (NO public signup!)
  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-16 md:py-24">
        <div className="border border-[#E8DCC4] bg-[#F2EBD9]/45 p-7 sm:p-9 space-y-6">
          <div className="space-y-2">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
              Espace privé
            </p>
            <h1 className="font-serif text-[36px] leading-tight text-[#1F3D2B]">
              Administration
            </h1>
            <p className="text-[14px] text-[#4A544C] leading-relaxed">
              Connexion réservée à l’administrateur autorisé de Les Enseignantes Silencieuses.
              Aucune inscription publique n’est ouverte.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-[13px] font-medium text-[#1F3D2B]">
                Adresse e-mail
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] text-[#1C241E] focus:outline-none focus:border-[#1F3D2B]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-[13px] font-medium text-[#1F3D2B]">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-11 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] text-[#1C241E] focus:outline-none focus:border-[#1F3D2B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#4A544C] hover:text-[#1F3D2B] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
              {authBusy ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'home' })}
            className="inline-flex items-center gap-1.5 text-[13px] text-[#6B4A33] hover:text-[#1F3D2B] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour au magazine</span>
          </button>
        </div>
      </div>
    );
  }

  // Signed in, checking admin allowlist
  if (isAuthorized === null) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center text-[15px] text-[#4A544C]">
        Vérification de votre autorisation administrateur…
      </div>
    );
  }

  // Signed in, UID not yet present in /admins/{uid}
  if (!isAuthorized) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 md:py-24 space-y-6">
        <div className="border border-[#6B4A33]/35 bg-[#F2EBD9]/55 p-7 sm:p-9 space-y-5">
          <div className="space-y-2">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
              Autorisation requise
            </p>
            <h1 className="font-serif text-[34px] text-[#1F3D2B]">
              Votre compte n’est pas encore autorisé à écrire
            </h1>
            <p className="text-[14px] text-[#1C241E] leading-relaxed">
              Les règles de sécurité Firestore bloquent toute écriture tant que votre identifiant
              unique (UID) n’est pas enregistré dans la collection <code className="px-1 bg-[#FAF7F0]">admins</code>.
            </p>
          </div>

          <div className="p-4 bg-[#FAF7F0] border border-[#E8DCC4] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] text-[#6B4A33]">Votre UID Firebase</p>
              <p className="font-mono text-[13px] text-[#1F3D2B] break-all select-all">
                {user.uid}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyUid}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-[#1F3D2B]/30 hover:border-[#1F3D2B] text-[12px] font-medium text-[#1F3D2B] shrink-0 cursor-pointer"
            >
              {copiedUid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUid ? 'UID copié' : 'Copier l’UID'}</span>
            </button>
          </div>

          <ol className="list-decimal pl-5 space-y-2 text-[14px] text-[#1C241E] leading-relaxed">
            <li>
              Ouvrez la base Firestore du projet <strong>{firebaseProjectInfo.projectId}</strong>{' '}
              (base <strong>{firebaseProjectInfo.databaseId}</strong>).
            </li>
            <li>
              Créez la collection <strong>admins</strong>, avec un document dont l’ID est votre UID
              ci-dessus.
            </li>
            <li>
              Ajoutez deux champs : <strong>name</strong> = <em>BATCHO Maurice</em> (string) et{' '}
              <strong>role</strong> = <em>admin</em> (string), puis rechargez cette page.
            </li>
          </ol>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#1F3D2B] text-[#FAF7F0] text-[13px] font-medium hover:bg-[#152A1D] cursor-pointer"
            >
              Vérifier à nouveau
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#E8DCC4] text-[#4A544C] hover:text-[#1F3D2B] text-[13px] font-medium cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Se déconnecter</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authorized Admin Dashboard ("BATCHO Maurice")
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
      {/* Top Bar */}
      <header className="pb-6 border-b border-[#E8DCC4] flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
            Tableau de bord sécurisé
          </p>
          <h1 className="font-serif text-[36px] md:text-[44px] leading-tight text-[#1F3D2B]">
            BATCHO Maurice
          </h1>
          <p className="text-[13px] text-[#4A544C]">
            Connecté · Seul votre UID autorisé peut créer, modifier, publier ou supprimer.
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
            onClick={handleMigrateExamples}
            disabled={migrating}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#1F3D2B]/30 hover:border-[#1F3D2B] text-[#1F3D2B] text-[13px] font-medium disabled:opacity-60 cursor-pointer"
          >
            <Database className="w-4 h-4 text-[#7F631F]" />
            <span>{migrating ? 'Migration…' : 'Importer les exemples'}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E8DCC4] text-[#4A544C] hover:text-[#1F3D2B] text-[13px] font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </header>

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

      {/* Editor View */}
      {draft ? (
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
                onClick={() => saveArticle('draft')}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E8DCC4] bg-[#FAF7F0] text-[#1F3D2B] hover:border-[#1F3D2B] text-[13px] font-medium cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Enregistrer brouillon</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveArticle('published')}
                className="px-4 py-2 bg-[#1F3D2B] hover:bg-[#152A1D] text-[#FAF7F0] text-[13px] font-medium cursor-pointer"
              >
                {draft.status === 'published' ? 'Mettre à jour' : 'Publier'}
              </button>
            </div>
          </div>

          {previewMode ? (
            /* Live Preview */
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
                        <strong>{i + 1}. {r.label}</strong> — {r.note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            /* Editor Form */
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

                      {/* Simple rich-text formatting toolbar */}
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
                      Adresse lisible (slug)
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

                  <div className="space-y-2 pt-2 border-t border-[#E8DCC4]">
                    <label className="text-[12px] font-medium text-[#6B4A33]">
                      Image principale (bibliothèque intégrée ou URL HTTPS)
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
                      <option value="">URL personnalisée…</option>
                      {BUILTIN_IMAGES.map((img) => (
                        <option key={img.url} value={img.url}>
                          {img.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="https://... ou /src/assets/images/..."
                      value={draft.image}
                      onChange={(e) => mutateDraft((prev) => ({ ...prev, image: e.target.value }))}
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[12px]"
                    />
                    <input
                      type="text"
                      placeholder="Description de l’image (alt)"
                      value={draft.imageAlt}
                      onChange={(e) =>
                        mutateDraft((prev) => ({ ...prev, imageAlt: e.target.value }))
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[13px]"
                    />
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
        /* Article List */
        <section className="space-y-4">
          {loadingArticles ? (
            <p className="py-12 text-center text-[#4A544C]">Chargement des articles…</p>
          ) : articles.length === 0 ? (
            <div className="py-14 px-6 border border-[#E8DCC4] bg-[#F2EBD9]/40 text-center space-y-4">
              <p className="font-serif text-[26px] text-[#1F3D2B]">
                Aucun article dans Firestore pour le moment
              </p>
              <p className="text-[14px] text-[#4A544C] max-w-md mx-auto">
                Cliquez sur <strong>« Importer les exemples »</strong> pour migrer les 6 articles
                d’exemple vers votre base sécurisée, ou créez votre premier article.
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
                      onClick={() => handleTogglePublish(art)}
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
                          onClick={() => handleDelete(art.id)}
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
