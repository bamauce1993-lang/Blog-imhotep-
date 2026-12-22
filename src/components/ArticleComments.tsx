import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownRight, Flag, Heart, MessageSquareText } from 'lucide-react';
import {
  createPendingComment,
  fetchApprovedCommentsForArticle,
  formatRelativeDateFr,
  getRemainingCooldownSeconds,
  hasLikedItem,
  hasReportedItem,
  incrementCommentLike,
  incrementCommentReport,
  markLikedItem,
  markReportedItem,
  markSubmittedNow,
  type ReaderComment,
} from '../lib/communityService';

interface ArticleCommentsProps {
  articleId: string;
  articleSlug: string;
  articleTitle: string;
}

export const ArticleComments: React.FC<ArticleCommentsProps> = ({
  articleId,
  articleSlug,
  articleTitle,
}) => {
  const [comments, setComments] = useState<ReaderComment[]>([]);
  const [loading, setLoading] = useState(true);

  // Main form state (NO email required)
  const [authorName, setAuthorName] = useState('');
  const [content, setContent] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const mountedAtRef = useRef<number>(Date.now());

  // Inline reply state
  const [replyingTo, setReplyingTo] = useState<ReaderComment | null>(null);
  const [replyAuthor, setReplyAuthor] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [replyHoneypot, setReplyHoneypot] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyFeedback, setReplyFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Local reaction state
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});
  const [reactionNote, setReactionNote] = useState<string>('');

  const loadComments = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchApprovedCommentsForArticle(articleSlug);
      setComments(list);
      const likedMap: Record<string, boolean> = {};
      const reportedMap: Record<string, boolean> = {};
      for (const c of list) {
        const key = `comment:${c.id}`;
        if (hasLikedItem(key)) likedMap[c.id] = true;
        if (hasReportedItem(key)) reportedMap[c.id] = true;
      }
      setLikedIds(likedMap);
      setReportedIds(reportedMap);
    } finally {
      setLoading(false);
    }
  }, [articleSlug]);

  useEffect(() => {
    mountedAtRef.current = Date.now();
    setReplyingTo(null);
    setFeedback(null);
    setReplyFeedback(null);
    void loadComments();
  }, [loadComments]);

  const { roots, repliesByParent } = useMemo(() => {
    const r: ReaderComment[] = [];
    const map: Record<string, ReaderComment[]> = {};
    for (const c of comments) {
      if (!c.parentId) {
        r.push(c);
      } else {
        if (!map[c.parentId]) map[c.parentId] = [];
        map[c.parentId].push(c);
      }
    }
    return { roots: r, repliesByParent: map };
  }, [comments]);

  const handleSubmitMain = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    // Honeypot anti-spam: silent pretend-success for bots
    if (honeypot.trim() !== '') {
      setAuthorName('');
      setContent('');
      setFeedback({
        kind: 'success',
        text: 'Votre commentaire a bien été envoyé. Il sera publié après validation par la modération.',
      });
      return;
    }

    if (Date.now() - mountedAtRef.current < 1500) {
      setFeedback({
        kind: 'error',
        text: 'Veuillez patienter un instant avant d’envoyer votre message.',
      });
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

    const cleanName = authorName.trim();
    const cleanContent = content.trim();
    if (cleanName.length < 2) {
      setFeedback({
        kind: 'error',
        text: 'Indiquez un nom ou un pseudonyme d’au moins 2 caractères.',
      });
      return;
    }
    if (cleanContent.length < 3) {
      setFeedback({
        kind: 'error',
        text: 'Votre message doit contenir au moins 3 caractères.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await createPendingComment({
        articleId,
        articleSlug,
        articleTitle,
        parentId: '',
        authorName: cleanName,
        content: cleanContent,
        website: honeypot,
      });
      markSubmittedNow();
      setAuthorName('');
      setContent('');
      setFeedback({
        kind: 'success',
        text: 'Merci pour votre partage. Votre commentaire est en attente de validation par la modération avant son apparition publique.',
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Impossible d’envoyer votre commentaire pour le moment. Vérifiez votre connexion puis réessayez.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyingTo) return;
    setReplyFeedback(null);

    if (replyHoneypot.trim() !== '') {
      setReplyAuthor('');
      setReplyContent('');
      setReplyingTo(null);
      setFeedback({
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

    const cleanName = replyAuthor.trim();
    const cleanContent = replyContent.trim();
    if (cleanName.length < 2) {
      setReplyFeedback({
        kind: 'error',
        text: 'Indiquez un nom ou un pseudonyme d’au moins 2 caractères.',
      });
      return;
    }
    if (cleanContent.length < 3) {
      setReplyFeedback({
        kind: 'error',
        text: 'Votre réponse doit contenir au moins 3 caractères.',
      });
      return;
    }

    setReplySubmitting(true);
    try {
      await createPendingComment({
        articleId,
        articleSlug,
        articleTitle,
        parentId: replyingTo.id,
        authorName: cleanName,
        content: cleanContent,
        website: replyHoneypot,
      });
      markSubmittedNow();
      setReplyAuthor('');
      setReplyContent('');
      setReplyingTo(null);
      setFeedback({
        kind: 'success',
        text: 'Merci. Votre réponse est en attente de validation par la modération.',
      });
    } catch {
      setReplyFeedback({
        kind: 'error',
        text: 'Impossible d’envoyer votre réponse pour le moment. Réessayez dans quelques instants.',
      });
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleLike = async (comment: ReaderComment) => {
    const key = `comment:${comment.id}`;
    if (likedIds[comment.id] || hasLikedItem(key)) return;
    setReactionNote('');
    try {
      await incrementCommentLike(comment.id);
      markLikedItem(key);
      setLikedIds((prev) => ({ ...prev, [comment.id]: true }));
      setComments((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, likesCount: c.likesCount + 1 } : c))
      );
    } catch {
      setReactionNote('Impossible d’enregistrer votre appréciation pour le moment.');
    }
  };

  const handleReport = async (comment: ReaderComment) => {
    const key = `comment:${comment.id}`;
    if (reportedIds[comment.id] || hasReportedItem(key)) return;
    setReactionNote('');
    try {
      await incrementCommentReport(comment.id);
      markReportedItem(key);
      setReportedIds((prev) => ({ ...prev, [comment.id]: true }));
      setComments((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, reportsCount: c.reportsCount + 1 } : c))
      );
      setReactionNote('Signalement transmis à la modération. Merci de votre vigilance.');
    } catch {
      setReactionNote('Impossible d’enregistrer ce signalement pour le moment.');
    }
  };

  const renderComment = (comment: ReaderComment, isReply = false) => {
    const liked = Boolean(likedIds[comment.id]);
    const reported = Boolean(reportedIds[comment.id]);
    return (
      <div
        key={comment.id}
        className={`py-5 space-y-2.5 ${isReply ? 'pl-5 sm:pl-8 border-l border-[#B8963E]/45 mt-3' : 'border-b border-[#E8DCC4]'}`}
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#4A544C]">
          <span className="font-semibold text-[#1F3D2B]">{comment.authorName}</span>
          <span aria-hidden="true">·</span>
          <span>{formatRelativeDateFr(comment.createdAtMs)}</span>
          {comment.moderatedEdited && (
            <>
              <span aria-hidden="true">·</span>
              <span className="italic text-[#6B4A33] text-[12px]">modifié par la modération</span>
            </>
          )}
        </div>

        <p className="text-[15px] leading-[1.72] text-[#1C241E] whitespace-pre-line break-words">
          {comment.content}
        </p>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[12px] text-[#4A544C]">
          <button
            type="button"
            disabled={liked}
            onClick={() => handleLike(comment)}
            className={`inline-flex items-center gap-1.5 transition-colors ${
              liked ? 'text-[#1F3D2B] font-medium cursor-default' : 'hover:text-[#1F3D2B] cursor-pointer'
            }`}
          >
            <Heart className="w-3.5 h-3.5" fill={liked ? '#B8963E' : 'none'} stroke={liked ? '#B8963E' : 'currentColor'} />
            <span className="tabular-nums">
              {comment.likesCount > 0 ? comment.likesCount : ''}{' '}
              {liked ? 'Apprécié' : 'J’apprécie'}
            </span>
          </button>

          {!isReply && (
            <button
              type="button"
              onClick={() => {
                setReplyingTo(replyingTo?.id === comment.id ? null : comment);
                setReplyFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 hover:text-[#1F3D2B] transition-colors cursor-pointer"
            >
              <CornerDownRight className="w-3.5 h-3.5" />
              <span>Répondre</span>
            </button>
          )}

          <button
            type="button"
            disabled={reported}
            onClick={() => handleReport(comment)}
            className={`inline-flex items-center gap-1.5 transition-colors ${
              reported ? 'text-[#6B4A33] italic cursor-default' : 'hover:text-[#7A271A] cursor-pointer'
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span>{reported ? 'Signalé' : 'Signaler'}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <section
      id="la-parole-aux-lecteurs"
      className="mt-14 pt-10 border-t border-[#E8DCC4] space-y-8 no-print"
    >
      <div className="space-y-2">
        <div className="flex items-center gap-2.5 text-[#1F3D2B]">
          <MessageSquareText className="w-5 h-5 text-[#7F631F]" />
          <h2 className="font-serif text-[28px] sm:text-[32px] leading-tight uppercase tracking-[0.04em]">
            La parole aux lecteurs
          </h2>
        </div>
        <p className="text-[14px] text-[#4A544C] leading-relaxed">
          Partagez une réflexion ou une question en toute simplicité. Aucune adresse e-mail n’est
          demandée. Chaque message est lu avant publication pour préserver un échange calme et
          respectueux.
        </p>
      </div>

      {/* Formulaire principal */}
      <form
        onSubmit={handleSubmitMain}
        className="p-5 sm:p-7 border border-[#E8DCC4] bg-[#F2EBD9]/45 space-y-4"
        noValidate
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="comment-author" className="block text-[13px] font-medium text-[#1F3D2B]">
              Nom ou pseudonyme *
            </label>
            <input
              id="comment-author"
              type="text"
              required
              maxLength={60}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Ex. : Aminata, lecteur curieux…"
              className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] text-[#1C241E] focus:outline-none focus:border-[#1F3D2B]"
            />
          </div>
        </div>

        {/* Champ piège anti-spam invisible */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="comment-website">Ne pas remplir ce champ</label>
          <input
            id="comment-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="comment-content" className="block text-[13px] font-medium text-[#1F3D2B]">
              Votre message *
            </label>
            <span className="text-[11px] text-[#4A544C] tabular-nums">{content.length}/1500</span>
          </div>
          <textarea
            id="comment-content"
            rows={4}
            required
            maxLength={1500}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Écrivez votre commentaire, votre observation ou votre question…"
            className="w-full px-3.5 py-2.5 bg-[#FAF7F0] border border-[#E8DCC4] text-[15px] leading-relaxed text-[#1C241E] focus:outline-none focus:border-[#1F3D2B]"
          />
        </div>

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

        <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-6 py-3 bg-[#1F3D2B] hover:bg-[#152A1D] disabled:opacity-60 text-[#FAF7F0] text-[12px] sm:text-[13px] font-semibold tracking-[0.09em] uppercase transition-colors cursor-pointer"
          >
            {submitting ? 'Envoi en cours…' : 'Publier mon commentaire'}
          </button>
          <span className="text-[12px] text-[#6B4A33]">
            Validation avant affichage public.
          </span>
        </div>
      </form>

      {reactionNote && (
        <p role="status" className="text-[13px] text-[#6B4A33] px-3 py-2 border border-[#E8DCC4] bg-[#F2EBD9]/40">
          {reactionNote}
        </p>
      )}

      {/* Liste des commentaires approuvés */}
      <div className="space-y-1">
        {loading ? (
          <p className="py-6 text-[14px] text-[#4A544C]">Chargement des échanges…</p>
        ) : roots.length === 0 ? (
          <p className="py-6 text-[14px] italic text-[#4A544C] border-t border-[#E8DCC4]">
            Aucun commentaire publié pour le moment. Soyez le premier à partager votre lecture.
          </p>
        ) : (
          <div className="border-t border-[#E8DCC4]">
            {roots.map((root) => (
              <div key={root.id}>
                {renderComment(root, false)}
                {(repliesByParent[root.id] || []).map((rep) => renderComment(rep, true))}

                {replyingTo?.id === root.id && (
                  <form
                    onSubmit={handleSubmitReply}
                    className="my-4 pl-5 sm:pl-8 border-l border-[#B8963E] space-y-3"
                    noValidate
                  >
                    <p className="text-[12px] text-[#6B4A33]">
                      Répondre à <strong>{root.authorName}</strong>
                    </p>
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
                      placeholder="Votre réponse *"
                      className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px] leading-relaxed focus:outline-none focus:border-[#1F3D2B]"
                    />
                    {replyFeedback && (
                      <p className="text-[13px] text-[#7A271A]">{replyFeedback.text}</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={replySubmitting}
                        className="px-4 py-2 bg-[#1F3D2B] text-[#FAF7F0] text-[12px] font-medium hover:bg-[#152A1D] disabled:opacity-60 cursor-pointer"
                      >
                        {replySubmitting ? 'Envoi…' : 'Envoyer la réponse'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        className="px-3.5 py-2 border border-[#E8DCC4] text-[12px] text-[#4A544C] hover:text-[#1F3D2B] cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
