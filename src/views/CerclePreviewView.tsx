import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Flag,
  Heart,
  MessageSquareText,
  Plus,
} from 'lucide-react';
import { fr } from '../i18n/fr';
import {
  CERCLE_THEMES,
  createPendingReply,
  createPendingTopic,
  fetchPublicCercle,
  formatRelativeDateFr,
  getRemainingCooldownSeconds,
  hasLikedItem,
  hasReportedItem,
  incrementReplyLike,
  incrementReplyReport,
  incrementTopicLike,
  incrementTopicReport,
  markLikedItem,
  markReportedItem,
  markSubmittedNow,
  type CercleReply,
  type CercleTheme,
  type CercleTopic,
} from '../lib/communityService';
import type { AppRoute } from '../types/editorial';
import type { SitePagesContent } from '../types/siteContent';

interface CerclePreviewViewProps {
  onNavigate: (route: AppRoute) => void;
  content?: SitePagesContent['cercle'];
}

export const CerclePreviewView: React.FC<CerclePreviewViewProps> = ({
  onNavigate,
  content: pageContent,
}) => {
  const [topics, setTopics] = useState<CercleTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTheme, setSelectedTheme] = useState<'all' | CercleTheme>('all');

  // New topic form state
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState<CercleTheme>('libre');
  const [authorName, setAuthorName] = useState('');
  const [content, setContent] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const mountedAtRef = useRef<number>(Date.now());

  // Expanded topic & replies cache
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [repliesMap, setRepliesMap] = useState<Record<string, CercleReply[]>>({});
  const [loadingRepliesId, setLoadingRepliesId] = useState<string | null>(null);

  // Reply form per expanded topic
  const [replyAuthor, setReplyAuthor] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [replyHoneypot, setReplyHoneypot] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyFeedback, setReplyFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Reactions
  const [likedKeys, setLikedKeys] = useState<Record<string, boolean>>({});
  const [reportedKeys, setReportedKeys] = useState<Record<string, boolean>>({});
  const [reactionNote, setReactionNote] = useState('');

  const loadCercle = useCallback(async () => {
    setLoading(true);
    try {
      const { topics: list, replies } = await fetchPublicCercle();
      setTopics(list);
      const grouped: Record<string, CercleReply[]> = {};
      const lk: Record<string, boolean> = {};
      const rp: Record<string, boolean> = {};
      for (const t of list) {
        const key = `topic:${t.id}`;
        if (hasLikedItem(key)) lk[key] = true;
        if (hasReportedItem(key)) rp[key] = true;
      }
      for (const r of replies) {
        if (!grouped[r.topicId]) grouped[r.topicId] = [];
        grouped[r.topicId].push(r);
        const key = `reply:${r.id}`;
        if (hasLikedItem(key)) lk[key] = true;
        if (hasReportedItem(key)) rp[key] = true;
      }
      setRepliesMap(grouped);
      setLikedKeys((prev) => ({ ...prev, ...lk }));
      setReportedKeys((prev) => ({ ...prev, ...rp }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedAtRef.current = Date.now();
    void loadCercle();
  }, [loadCercle]);

  const filteredTopics = useMemo(() => {
    if (selectedTheme === 'all') return topics;
    return topics.filter((t) => t.theme === selectedTheme);
  }, [topics, selectedTheme]);

  const toggleTopic = async (topicId: string) => {
    if (expandedId === topicId) {
      setExpandedId(null);
      setReplyFeedback(null);
      return;
    }
    setExpandedId(topicId);
    setReplyFeedback(null);
    setLoadingRepliesId(null);
  };

  const handleSubmitTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (honeypot.trim() !== '') {
      setTitle('');
      setAuthorName('');
      setContent('');
      setFormOpen(false);
      setFeedback({
        kind: 'success',
        text: 'Votre sujet a bien été transmis. Il apparaîtra après validation par la modération.',
      });
      return;
    }

    if (Date.now() - mountedAtRef.current < 1500) {
      setFeedback({ kind: 'error', text: 'Veuillez patienter un instant avant d’envoyer votre sujet.' });
      return;
    }

    const waitSec = getRemainingCooldownSeconds();
    if (waitSec > 0) {
      setFeedback({
        kind: 'error',
        text: `Merci de patienter ${waitSec} seconde${waitSec > 1 ? 's' : ''} avant d’envoyer un nouveau message.`,
      });
      return;
    }

    if (title.trim().length < 3) {
      setFeedback({ kind: 'error', text: 'Le titre du sujet doit contenir au moins 3 caractères.' });
      return;
    }
    if (authorName.trim().length < 2) {
      setFeedback({ kind: 'error', text: 'Indiquez un nom ou un pseudonyme d’au moins 2 caractères.' });
      return;
    }
    if (content.trim().length < 5) {
      setFeedback({ kind: 'error', text: 'Présentez votre sujet en quelques mots (minimum 5 caractères).' });
      return;
    }

    setSubmitting(true);
    try {
      await createPendingTopic({ title, theme, authorName, content, website: honeypot });
      markSubmittedNow();
      setTitle('');
      setAuthorName('');
      setContent('');
      setFormOpen(false);
      setFeedback({
        kind: 'success',
        text: 'Merci pour votre proposition. Votre sujet est en attente de validation avant d’apparaître dans le Cercle.',
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Impossible d’envoyer ce sujet pour le moment. Vérifiez votre connexion puis réessayez.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, topic: CercleTopic) => {
    e.preventDefault();
    setReplyFeedback(null);

    if (replyHoneypot.trim() !== '') {
      setReplyAuthor('');
      setReplyContent('');
      setReplyFeedback({
        kind: 'success',
        text: 'Votre réponse a bien été envoyée. Elle sera visible après validation.',
      });
      return;
    }

    const waitSec = getRemainingCooldownSeconds();
    if (waitSec > 0) {
      setReplyFeedback({
        kind: 'error',
        text: `Merci de patienter ${waitSec} seconde${waitSec > 1 ? 's' : ''} avant d’envoyer un nouveau message.`,
      });
      return;
    }

    if (replyAuthor.trim().length < 2) {
      setReplyFeedback({ kind: 'error', text: 'Indiquez un nom ou un pseudonyme d’au moins 2 caractères.' });
      return;
    }
    if (replyContent.trim().length < 3) {
      setReplyFeedback({ kind: 'error', text: 'Votre réponse doit contenir au moins 3 caractères.' });
      return;
    }

    setReplySubmitting(true);
    try {
      await createPendingReply({
        topicId: topic.id,
        topicTitle: topic.title,
        authorName: replyAuthor,
        content: replyContent,
        website: replyHoneypot,
      });
      markSubmittedNow();
      setReplyAuthor('');
      setReplyContent('');
      setReplyFeedback({
        kind: 'success',
        text: 'Merci. Votre réponse est en attente de validation par la modération.',
      });
    } catch {
      setReplyFeedback({
        kind: 'error',
        text: 'Impossible d’envoyer votre réponse pour le moment. Réessayez plus tard.',
      });
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleTopicLike = async (topic: CercleTopic) => {
    const key = `topic:${topic.id}`;
    if (likedKeys[key] || hasLikedItem(key)) return;
    setReactionNote('');
    try {
      await incrementTopicLike(topic.id);
      markLikedItem(key);
      setLikedKeys((prev) => ({ ...prev, [key]: true }));
      setTopics((prev) =>
        prev.map((t) => (t.id === topic.id ? { ...t, likesCount: t.likesCount + 1 } : t))
      );
    } catch {
      setReactionNote('Impossible d’enregistrer votre appréciation pour le moment.');
    }
  };

  const handleTopicReport = async (topic: CercleTopic) => {
    const key = `topic:${topic.id}`;
    if (reportedKeys[key] || hasReportedItem(key)) return;
    setReactionNote('');
    try {
      await incrementTopicReport(topic.id);
      markReportedItem(key);
      setReportedKeys((prev) => ({ ...prev, [key]: true }));
      setTopics((prev) =>
        prev.map((t) => (t.id === topic.id ? { ...t, reportsCount: t.reportsCount + 1 } : t))
      );
      setReactionNote('Signalement transmis à la modération. Merci.');
    } catch {
      setReactionNote('Impossible d’enregistrer ce signalement pour le moment.');
    }
  };

  const handleReplyLike = async (topicId: string, reply: CercleReply) => {
    const key = `reply:${reply.id}`;
    if (likedKeys[key] || hasLikedItem(key)) return;
    setReactionNote('');
    try {
      await incrementReplyLike(reply.id);
      markLikedItem(key);
      setLikedKeys((prev) => ({ ...prev, [key]: true }));
      setRepliesMap((prev) => ({
        ...prev,
        [topicId]: (prev[topicId] || []).map((r) =>
          r.id === reply.id ? { ...r, likesCount: r.likesCount + 1 } : r
        ),
      }));
    } catch {
      setReactionNote('Impossible d’enregistrer votre appréciation pour le moment.');
    }
  };

  const handleReplyReport = async (topicId: string, reply: CercleReply) => {
    const key = `reply:${reply.id}`;
    if (reportedKeys[key] || hasReportedItem(key)) return;
    setReactionNote('');
    try {
      await incrementReplyReport(reply.id);
      markReportedItem(key);
      setReportedKeys((prev) => ({ ...prev, [key]: true }));
      setRepliesMap((prev) => ({
        ...prev,
        [topicId]: (prev[topicId] || []).map((r) =>
          r.id === reply.id ? { ...r, reportsCount: r.reportsCount + 1 } : r
        ),
      }));
      setReactionNote('Signalement transmis à la modération. Merci.');
    } catch {
      setReactionNote('Impossible d’enregistrer ce signalement pour le moment.');
    }
  };

  const themeLabel = (value: CercleTheme) =>
    CERCLE_THEMES.find((x) => x.value === value)?.label || 'Discussion libre';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-10">
      <header className="space-y-5 pb-8 border-b border-[#E8DCC4]">
        <div className="inline-flex items-center gap-2 text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
          <MessageSquareText className="w-4 h-4 text-[#7F631F]" />
          <span>Espace communautaire</span>
        </div>
        <h1 className="font-serif text-[38px] md:text-[52px] leading-[1.08] text-[#1F3D2B]">
          {pageContent?.title || fr.cercle.title}
        </h1>
        <p className="text-[16px] text-[#4A544C] leading-[1.75]">
          {pageContent?.description ||
            'Le salon d’échange général du magazine : proposez des sujets, partagez vos observations végétales et dialoguez autour des sciences, de la philosophie et des savoirs africains. Aucune adresse e-mail n’est demandée ; chaque message est relu avant publication.'}
        </p>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setFormOpen((o) => !o);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#1F3D2B] hover:bg-[#152A1D] text-[#FAF7F0] text-[13px] font-semibold tracking-[0.06em] uppercase transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{formOpen ? 'Fermer le formulaire' : 'Proposer un sujet'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'charte' })}
            className="text-[13px] text-[#6B4A33] underline decoration-[#B8963E] underline-offset-4 hover:text-[#1F3D2B] cursor-pointer"
          >
            Charte de modération
          </button>
        </div>
      </header>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 text-[14px] leading-snug border ${
            feedback.kind === 'success'
              ? 'border-[#1F3D2B]/30 bg-[#EBF3EE] text-[#1F3D2B]'
              : 'border-[#FECDCA] bg-[#FEF3F2] text-[#7A271A]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Formulaire pour proposer un sujet */}
      {formOpen && (
        <form
          onSubmit={handleSubmitTopic}
          className="p-5 sm:p-7 border border-[#E8DCC4] bg-[#F2EBD9]/45 space-y-4"
          noValidate
        >
          <h2 className="font-serif text-[26px] text-[#1F3D2B]">Ouvrir un nouveau sujet</h2>

          <div className="space-y-1.5">
            <label htmlFor="cercle-title" className="block text-[13px] font-medium text-[#1F3D2B]">
              Titre du sujet *
            </label>
            <input
              id="cercle-title"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. : Quels arbres de votre enfance vous ont marqué ?"
              className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] focus:outline-none focus:border-[#1F3D2B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="cercle-author" className="block text-[13px] font-medium text-[#1F3D2B]">
                Nom ou pseudonyme *
              </label>
              <input
                id="cercle-author"
                type="text"
                required
                maxLength={60}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] focus:outline-none focus:border-[#1F3D2B]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cercle-theme" className="block text-[13px] font-medium text-[#1F3D2B]">
                Thème
              </label>
              <select
                id="cercle-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value as CercleTheme)}
                className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] focus:outline-none focus:border-[#1F3D2B]"
              >
                {CERCLE_THEMES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sr-only" aria-hidden="true">
            <label htmlFor="cercle-website">Ne pas remplir ce champ</label>
            <input
              id="cercle-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="cercle-content" className="block text-[13px] font-medium text-[#1F3D2B]">
                Votre message *
              </label>
              <span className="text-[11px] text-[#4A544C] tabular-nums">{content.length}/2000</span>
            </div>
            <textarea
              id="cercle-content"
              rows={5}
              required
              maxLength={2000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Partagez votre question, votre observation ou le point de départ de la discussion…"
              className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] leading-relaxed focus:outline-none focus:border-[#1F3D2B]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-[#1F3D2B] hover:bg-[#152A1D] disabled:opacity-60 text-[#FAF7F0] text-[13px] font-semibold uppercase tracking-[0.08em] cursor-pointer"
            >
              {submitting ? 'Envoi en cours…' : 'Envoyer mon sujet'}
            </button>
            <span className="text-[12px] text-[#6B4A33]">
              Visible après validation par la modération.
            </span>
          </div>
        </form>
      )}

      {/* Filtres de thème */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedTheme('all')}
          className={`px-3 py-1.5 text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            selectedTheme === 'all'
              ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
              : 'border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B]'
          }`}
        >
          Tous les thèmes
        </button>
        {CERCLE_THEMES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setSelectedTheme(t.value)}
            className={`px-3 py-1.5 text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              selectedTheme === t.value
                ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                : 'border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {reactionNote && (
        <p role="status" className="text-[13px] text-[#6B4A33] px-3 py-2 border border-[#E8DCC4] bg-[#F2EBD9]/40">
          {reactionNote}
        </p>
      )}

      {/* Liste des sujets */}
      <section className="border-t border-[#E8DCC4]">
        {loading ? (
          <p className="py-12 text-center text-[15px] text-[#4A544C]">Chargement des discussions…</p>
        ) : filteredTopics.length === 0 ? (
          <div className="py-14 px-6 border-b border-[#E8DCC4] text-center space-y-3">
            <p className="font-serif text-[26px] text-[#1F3D2B]">
              Aucun sujet publié pour le moment
            </p>
            <p className="text-[14px] text-[#4A544C] max-w-md mx-auto">
              Le Cercle attend ses premières questions et observations. Proposez un sujet pour
              ouvrir le dialogue.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E8DCC4] border-b border-[#E8DCC4]">
            {filteredTopics.map((topic) => {
              const tKey = `topic:${topic.id}`;
              const tLiked = Boolean(likedKeys[tKey]);
              const tReported = Boolean(reportedKeys[tKey]);
              const isOpen = expandedId === topic.id;
              const reps = repliesMap[topic.id] || [];

              return (
                <article key={topic.id} className="py-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#4A544C]">
                    <span className="text-[#6B4A33] font-medium">{themeLabel(topic.theme)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#1F3D2B]">{topic.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDateFr(topic.createdAtMs)}</span>
                    {topic.moderatedEdited && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="italic text-[#6B4A33]">modifié par la modération</span>
                      </>
                    )}
                  </div>

                  <h2 className="font-serif text-[27px] sm:text-[31px] leading-snug text-[#1F3D2B]">
                    {topic.title}
                  </h2>

                  <p className="text-[15px] leading-[1.75] text-[#1C241E] whitespace-pre-line break-words">
                    {topic.content}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[13px] text-[#4A544C]">
                    <button
                      type="button"
                      disabled={tLiked}
                      onClick={() => void handleTopicLike(topic)}
                      className={`inline-flex items-center gap-1.5 ${
                        tLiked ? 'text-[#1F3D2B] font-medium cursor-default' : 'hover:text-[#1F3D2B] cursor-pointer'
                      }`}
                    >
                      <Heart
                        className="w-4 h-4"
                        fill={tLiked ? '#B8963E' : 'none'}
                        stroke={tLiked ? '#B8963E' : 'currentColor'}
                      />
                      <span className="tabular-nums">
                        {topic.likesCount > 0 ? topic.likesCount : ''} {tLiked ? 'Apprécié' : 'J’apprécie'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void toggleTopic(topic.id)}
                      className="inline-flex items-center gap-1.5 font-medium text-[#1F3D2B] hover:text-[#6B4A33] cursor-pointer"
                    >
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      <span>{isOpen ? 'Masquer les réponses' : 'Voir les réponses / répondre'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={tReported}
                      onClick={() => void handleTopicReport(topic)}
                      className={`inline-flex items-center gap-1.5 ${
                        tReported ? 'text-[#6B4A33] italic cursor-default' : 'hover:text-[#7A271A] cursor-pointer'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>{tReported ? 'Signalé' : 'Signaler'}</span>
                    </button>
                  </div>

                  {/* Réponses au sujet */}
                  {isOpen && (
                    <div className="pt-4 pl-4 sm:pl-7 border-l border-[#B8963E]/55 space-y-5">
                      {loadingRepliesId === topic.id ? (
                        <p className="text-[13px] text-[#4A544C]">Chargement des réponses…</p>
                      ) : reps.length === 0 ? (
                        <p className="text-[14px] italic text-[#4A544C]">
                          Aucune réponse publiée pour l’instant.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#E8DCC4]">
                          {reps.map((r) => {
                            const rKey = `reply:${r.id}`;
                            const rLiked = Boolean(likedKeys[rKey]);
                            const rReported = Boolean(reportedKeys[rKey]);
                            return (
                              <div key={r.id} className="py-4 first:pt-0 space-y-2">
                                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#4A544C]">
                                  <span className="font-semibold text-[#1F3D2B]">{r.authorName}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{formatRelativeDateFr(r.createdAtMs)}</span>
                                  {r.moderatedEdited && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="italic text-[#6B4A33]">modifié par la modération</span>
                                    </>
                                  )}
                                </div>
                                <p className="text-[15px] leading-[1.7] text-[#1C241E] whitespace-pre-line break-words">
                                  {r.content}
                                </p>
                                <div className="flex items-center gap-4 text-[12px] text-[#4A544C]">
                                  <button
                                    type="button"
                                    disabled={rLiked}
                                    onClick={() => void handleReplyLike(topic.id, r)}
                                    className={`inline-flex items-center gap-1 ${
                                      rLiked ? 'text-[#1F3D2B] font-medium cursor-default' : 'hover:text-[#1F3D2B] cursor-pointer'
                                    }`}
                                  >
                                    <Heart
                                      className="w-3.5 h-3.5"
                                      fill={rLiked ? '#B8963E' : 'none'}
                                      stroke={rLiked ? '#B8963E' : 'currentColor'}
                                    />
                                    <span className="tabular-nums">
                                      {r.likesCount > 0 ? r.likesCount : ''} {rLiked ? 'Apprécié' : 'J’apprécie'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={rReported}
                                    onClick={() => void handleReplyReport(topic.id, r)}
                                    className={`inline-flex items-center gap-1 ${
                                      rReported ? 'text-[#6B4A33] italic cursor-default' : 'hover:text-[#7A271A] cursor-pointer'
                                    }`}
                                  >
                                    <Flag className="w-3.5 h-3.5" />
                                    <span>{rReported ? 'Signalé' : 'Signaler'}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Formulaire de réponse */}
                      <form
                        onSubmit={(e) => void handleSubmitReply(e, topic)}
                        className="p-4 border border-[#E8DCC4] bg-[#F2EBD9]/40 space-y-3"
                        noValidate
                      >
                        <p className="text-[13px] font-medium text-[#1F3D2B]">Répondre à ce sujet</p>
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={replyAuthor}
                          onChange={(e) => setReplyAuthor(e.target.value)}
                          placeholder="Votre nom ou pseudonyme *"
                          className="w-full sm:max-w-xs px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px] focus:outline-none focus:border-[#1F3D2B]"
                        />
                        <div className="sr-only" aria-hidden="true">
                          <input
                            type="text"
                            tabIndex={-1}
                            autoComplete="off"
                            value={replyHoneypot}
                            onChange={(e) => setReplyHoneypot(e.target.value)}
                          />
                        </div>
                        <textarea
                          rows={3}
                          required
                          maxLength={1500}
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          placeholder="Écrivez votre réponse *"
                          className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px] leading-relaxed focus:outline-none focus:border-[#1F3D2B]"
                        />
                        {replyFeedback && (
                          <p
                            role="status"
                            className={`text-[13px] ${
                              replyFeedback.kind === 'success' ? 'text-[#1F3D2B]' : 'text-[#7A271A]'
                            }`}
                          >
                            {replyFeedback.text}
                          </p>
                        )}
                        <button
                          type="submit"
                          disabled={replySubmitting}
                          className="px-4 py-2 bg-[#1F3D2B] hover:bg-[#152A1D] text-[#FAF7F0] text-[12px] font-medium disabled:opacity-60 cursor-pointer"
                        >
                          {replySubmitting ? 'Envoi…' : 'Publier ma réponse'}
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
