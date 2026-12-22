import React, { useMemo, useState } from 'react';
import { Check, Edit3, Flag, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import {
  CERCLE_THEMES,
  formatRelativeDateFr,
  moderateCommunityItem,
  type CercleReply,
  type CercleTopic,
  type ReaderComment,
} from '../lib/communityService';
import { DriveApiError } from '../lib/driveClient';
import type { AppRoute } from '../types/editorial';

type ModerationFilter = 'pending' | 'reported' | 'approved' | 'all';

type UnifiedItem =
  | { kind: 'comment'; data: ReaderComment }
  | { kind: 'topic'; data: CercleTopic }
  | { kind: 'reply'; data: CercleReply };

interface AdminModerationPanelProps {
  sessionToken: string;
  comments: ReaderComment[];
  topics: CercleTopic[];
  replies: CercleReply[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
  onSessionExpired: (message: string) => void;
}

export const AdminModerationPanel: React.FC<AdminModerationPanelProps> = ({
  sessionToken,
  comments,
  topics,
  replies,
  loading,
  onRefresh,
  onNavigate,
  onSessionExpired,
}) => {
  const [filter, setFilter] = useState<ModerationFilter>('pending');
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Inline edit state
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [editContent, setEditContent] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const allItems = useMemo<UnifiedItem[]>(() => {
    const merged: UnifiedItem[] = [
      ...comments.map((data) => ({ kind: 'comment' as const, data })),
      ...topics.map((data) => ({ kind: 'topic' as const, data })),
      ...replies.map((data) => ({ kind: 'reply' as const, data })),
    ];
    return merged.sort((a, b) => b.data.createdAtMs - a.data.createdAtMs);
  }, [comments, topics, replies]);

  const counts = useMemo(() => {
    return {
      pending: allItems.filter((i) => i.data.status === 'pending').length,
      reported: allItems.filter((i) => i.data.reportsCount > 0).length,
      approved: allItems.filter((i) => i.data.status === 'approved').length,
      all: allItems.length,
    };
  }, [allItems]);

  const visibleItems = useMemo(() => {
    if (filter === 'pending') return allItems.filter((i) => i.data.status === 'pending');
    if (filter === 'reported') return allItems.filter((i) => i.data.reportsCount > 0);
    if (filter === 'approved') return allItems.filter((i) => i.data.status === 'approved');
    return allItems;
  }, [allItems, filter]);

  const itemKey = (item: UnifiedItem) => `${item.kind}:${item.data.id}`;

  const handleActionError = (err: unknown, fallback: string) => {
    if (err instanceof DriveApiError && err.code === 'unauthorized') {
      onSessionExpired(err.message);
      return;
    }
    setErrorMsg(err instanceof Error ? err.message : fallback);
  };

  const startEdit = (item: UnifiedItem) => {
    setEditingKey(itemKey(item));
    setEditAuthor(item.data.authorName);
    setEditContent(item.data.content);
    setEditTitle(item.kind === 'topic' ? item.data.title : '');
    setFeedback('');
    setErrorMsg('');
  };

  const handleApprove = async (item: UnifiedItem) => {
    const key = itemKey(item);
    setBusyKey(key);
    setFeedback('');
    setErrorMsg('');
    try {
      await moderateCommunityItem(sessionToken, {
        kind: item.kind,
        id: item.data.id,
        operation: 'approve',
      });
      setFeedback('Message approuvé et désormais visible par les lecteurs.');
      await onRefresh();
    } catch (err) {
      handleActionError(err, 'Impossible d’approuver ce message.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleClearReports = async (item: UnifiedItem) => {
    const key = itemKey(item);
    setBusyKey(key);
    setFeedback('');
    setErrorMsg('');
    try {
      await moderateCommunityItem(sessionToken, {
        kind: item.kind,
        id: item.data.id,
        operation: 'reset_reports',
      });
      setFeedback('Les signalements ont été retirés après vérification.');
      await onRefresh();
    } catch (err) {
      handleActionError(err, 'Impossible de mettre à jour les signalements.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveEdit = async (item: UnifiedItem) => {
    const key = itemKey(item);
    setBusyKey(key);
    setFeedback('');
    setErrorMsg('');
    try {
      await moderateCommunityItem(sessionToken, {
        kind: item.kind,
        id: item.data.id,
        operation: 'edit',
        authorName: editAuthor,
        content: editContent,
        ...(item.kind === 'topic' ? { title: editTitle } : {}),
      });
      setEditingKey(null);
      setFeedback('Message enregistré avec la mention « modifié par la modération ».');
      await onRefresh();
    } catch (err) {
      handleActionError(err, 'Impossible d’enregistrer la modification.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDelete = async (item: UnifiedItem) => {
    const key = itemKey(item);
    setBusyKey(key);
    setFeedback('');
    setErrorMsg('');
    try {
      await moderateCommunityItem(sessionToken, {
        kind: item.kind,
        id: item.data.id,
        operation: 'delete',
      });
      setConfirmDeleteKey(null);
      setFeedback('Message supprimé définitivement.');
      await onRefresh();
    } catch (err) {
      handleActionError(err, 'Impossible de supprimer ce message.');
    } finally {
      setBusyKey(null);
    }
  };

  const kindLabel = (item: UnifiedItem) => {
    if (item.kind === 'comment') {
      return item.data.parentId ? 'Réponse à un commentaire' : 'Commentaire d’article';
    }
    if (item.kind === 'topic') {
      const th = CERCLE_THEMES.find((x) => x.value === item.data.theme)?.label;
      return `Sujet du Cercle · ${th || 'Discussion libre'}`;
    }
    return 'Réponse dans le Cercle';
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'pending', label: `En attente (${counts.pending})` },
              { id: 'reported', label: `Signalés (${counts.reported})` },
              { id: 'approved', label: `Approuvés (${counts.approved})` },
              { id: 'all', label: `Tout (${counts.all})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 text-[13px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                  : 'border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void onRefresh()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E8DCC4] text-[13px] text-[#4A544C] hover:text-[#1F3D2B] cursor-pointer self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Actualiser</span>
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-3 border border-[#1F3D2B]/30 bg-[#EBF3EE] text-[#1F3D2B] text-[14px]">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="px-4 py-3 border border-[#FECDCA] bg-[#FEF3F2] text-[#7A271A] text-[14px]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <p className="py-12 text-center text-[15px] text-[#4A544C]">Chargement des messages…</p>
      ) : visibleItems.length === 0 ? (
        <div className="py-14 px-6 border border-[#E8DCC4] bg-[#F2EBD9]/40 text-center space-y-2">
          <ShieldCheck className="w-7 h-7 text-[#1F3D2B] mx-auto" strokeWidth={1.5} />
          <p className="font-serif text-[24px] text-[#1F3D2B]">
            Aucun message dans cette vue
          </p>
          <p className="text-[14px] text-[#4A544C]">
            Les nouveaux commentaires et sujets proposés par les lecteurs apparaîtront ici pour
            validation.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E8DCC4] border-t border-b border-[#E8DCC4]">
          {visibleItems.map((item) => {
            const key = itemKey(item);
            const isEditing = editingKey === key;
            const isBusy = busyKey === key;

            return (
              <article key={key} className="py-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span
                    className={`px-2 py-0.5 font-medium border ${
                      item.data.status === 'approved'
                        ? 'border-[#1F3D2B]/35 text-[#1F3D2B] bg-[#EBF3EE]'
                        : 'border-[#B8963E]/60 text-[#7F631F] bg-[#FAF7F0]'
                    }`}
                  >
                    {item.data.status === 'approved' ? 'Approuvé' : 'En attente'}
                  </span>
                  <span className="text-[#6B4A33] font-medium">{kindLabel(item)}</span>
                  <span aria-hidden="true" className="text-[#4A544C]">·</span>
                  <span className="text-[#4A544C]">{formatRelativeDateFr(item.data.createdAtMs)}</span>
                  {item.data.reportsCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FEF3F2] border border-[#FECDCA] text-[#7A271A] font-medium">
                      <Flag className="w-3 h-3" />
                      <span>
                        {item.data.reportsCount} signalement{item.data.reportsCount > 1 ? 's' : ''}
                      </span>
                    </span>
                  )}
                  {item.data.moderatedEdited && (
                    <span className="italic text-[#6B4A33]">modifié par la modération</span>
                  )}
                </div>

                {item.kind === 'comment' && (
                  <p className="text-[12px] text-[#4A544C]">
                    Sur l’article :{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate({ view: 'article', slug: item.data.articleSlug })}
                      className="underline decoration-[#B8963E] text-[#1F3D2B] hover:text-[#6B4A33] cursor-pointer"
                    >
                      {item.data.articleTitle}
                    </button>
                  </p>
                )}
                {item.kind === 'reply' && (
                  <p className="text-[12px] text-[#4A544C]">
                    En réponse au sujet : <strong>{item.data.topicTitle}</strong>
                  </p>
                )}

                {isEditing ? (
                  <div className="p-4 border border-[#E8DCC4] bg-[#F2EBD9]/40 space-y-3">
                    {item.kind === 'topic' && (
                      <div className="space-y-1">
                        <label className="text-[12px] font-medium text-[#6B4A33]">Titre du sujet</label>
                        <input
                          type="text"
                          maxLength={140}
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
                        />
                      </div>
                    )}
                    <div className="space-y-1">
                      <label className="text-[12px] font-medium text-[#6B4A33]">Nom ou pseudonyme</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={editAuthor}
                        onChange={(e) => setEditAuthor(e.target.value)}
                        className="w-full sm:max-w-xs px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[12px] font-medium text-[#6B4A33]">
                        Message (la mention « modifié par la modération » sera ajoutée)
                      </label>
                      <textarea
                        rows={4}
                        maxLength={item.kind === 'topic' ? 2000 : 1500}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px] leading-relaxed"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSaveEdit(item)}
                        className="px-4 py-2 bg-[#1F3D2B] text-[#FAF7F0] text-[12px] font-medium disabled:opacity-60 cursor-pointer"
                      >
                        Enregistrer la modification
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingKey(null)}
                        className="px-3.5 py-2 border border-[#E8DCC4] text-[12px] text-[#4A544C] cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {item.kind === 'topic' && (
                      <h3 className="font-serif text-[23px] leading-snug text-[#1F3D2B]">
                        {item.data.title}
                      </h3>
                    )}
                    <p className="text-[14px] font-semibold text-[#1F3D2B]">
                      {item.data.authorName}
                    </p>
                    <p className="text-[15px] leading-[1.7] text-[#1C241E] whitespace-pre-line break-words">
                      {item.data.content}
                    </p>
                  </div>
                )}

                {!isEditing && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {item.data.status === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleApprove(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1F3D2B] hover:bg-[#152A1D] text-[#FAF7F0] text-[12px] font-medium disabled:opacity-60 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approuver</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#1F3D2B]/30 hover:border-[#1F3D2B] text-[#1F3D2B] text-[12px] font-medium cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Modifier</span>
                    </button>
                    {item.data.reportsCount > 0 && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleClearReports(item)}
                        className="px-3.5 py-2 border border-[#E8DCC4] hover:border-[#1F3D2B] text-[#6B4A33] text-[12px] cursor-pointer"
                      >
                        Retirer les signalements
                      </button>
                    )}
                    {confirmDeleteKey === key ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(item)}
                          className="px-3 py-2 bg-[#7A271A] text-white text-[12px] font-medium cursor-pointer"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2.5 py-2 border border-[#E8DCC4] text-[12px] cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteKey(key)}
                        aria-label="Supprimer ce message"
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E8DCC4] text-[#7A271A] hover:bg-[#FEF3F2] text-[12px] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Supprimer</span>
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
