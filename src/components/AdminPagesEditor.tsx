import React, { useState } from 'react';
import { ImagePlus, RotateCcw, Save, Upload } from 'lucide-react';
import { getDefaultSitePages } from '../data/defaultSitePages';
import { savePagesViaDrive, uploadImageViaDrive } from '../lib/articlesService';
import { DriveApiError } from '../lib/driveClient';
import type { SitePagesContent } from '../types/siteContent';
import { blobToDataUrl, compressImageFile, formatFileSize } from '../utils/imageCompress';
import { ResilientImage } from './ResilientImage';

interface AdminPagesEditorProps {
  sessionToken: string;
  initialPages: SitePagesContent;
  onPagesSaved: (pages: SitePagesContent) => void;
  onSessionExpired: (message: string) => void;
}

type PageSectionKey = 'home' | 'auteur' | 'rubriques' | 'audio' | 'cercle' | 'charte' | 'footer';

const PAGE_SECTIONS: { id: PageSectionKey; label: string }[] = [
  { id: 'home', label: 'Accueil' },
  { id: 'auteur', label: 'À propos de Maurice BATCHO' },
  { id: 'rubriques', label: 'Six rubriques' },
  { id: 'audio', label: 'Espace audio' },
  { id: 'cercle', label: 'Le Cercle des Curieux' },
  { id: 'charte', label: 'Charte & confidentialité' },
  { id: 'footer', label: 'Pied de page' },
];

interface ImageFieldUploaderProps {
  label: string;
  value: string;
  altValue: string;
  onChangeUrl: (url: string) => void;
  onChangeAlt: (alt: string) => void;
  sessionToken: string;
  onSessionExpired: (msg: string) => void;
}

const ImageFieldUploader: React.FC<ImageFieldUploaderProps> = ({
  label,
  value,
  altValue,
  onChangeUrl,
  onChangeAlt,
  sessionToken,
  onSessionExpired,
}) => {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setNote('');
    setBusy(true);
    try {
      const compressed = await compressImageFile(file, { maxWidth: 1280, quality: 0.78 });
      const dataUrl = await blobToDataUrl(compressed.blob);
      const uploaded = await uploadImageViaDrive(sessionToken, {
        dataUrl,
        fileName: compressed.fileName,
      });
      URL.revokeObjectURL(compressed.previewUrl);
      onChangeUrl(uploaded.url);
      setNote(
        `Photo allégée (${formatFileSize(compressed.originalBytes)} → ${formatFileSize(compressed.compressedBytes)}) et enregistrée dans votre Drive.`
      );
    } catch (error) {
      if (error instanceof DriveApiError && error.code === 'unauthorized') {
        onSessionExpired(error.message);
        return;
      }
      setErr(error instanceof Error ? error.message : 'Impossible d’envoyer cette image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 border border-[#E8DCC4] bg-[#FAF7F0] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-[#1F3D2B]">{label}</p>
        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1F3D2B]/35 hover:border-[#1F3D2B] text-[#1F3D2B] text-[12px] font-medium cursor-pointer">
          {busy ? <Upload className="w-3.5 h-3.5 animate-pulse" /> : <ImagePlus className="w-3.5 h-3.5 text-[#7F631F]" />}
          <span>{busy ? 'Envoi vers Drive…' : 'Envoyer une photo'}</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={(e) => void handleUpload(e)}
          />
        </label>
      </div>

      {value && (
        <div className="w-full max-w-xs aspect-[16/10] overflow-hidden border border-[#E8DCC4] bg-[#E8DCC4]/30">
          <ResilientImage src={value} alt={altValue || label} />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input
          type="text"
          value={value}
          onChange={(e) => onChangeUrl(e.target.value)}
          placeholder="Lien https://... de l’image"
          className="px-3 py-2 bg-[#F2EBD9]/35 border border-[#E8DCC4] text-[12px] text-[#1C241E]"
        />
        <input
          type="text"
          value={altValue}
          onChange={(e) => onChangeAlt(e.target.value)}
          placeholder="Courte description de l’image"
          className="px-3 py-2 bg-[#F2EBD9]/35 border border-[#E8DCC4] text-[12px] text-[#1C241E]"
        />
      </div>

      {note && <p className="text-[12px] text-[#1F3D2B]">{note}</p>}
      {err && <p className="text-[12px] text-[#7A271A]">{err}</p>}
    </div>
  );
};

export const AdminPagesEditor: React.FC<AdminPagesEditorProps> = ({
  sessionToken,
  initialPages,
  onPagesSaved,
  onSessionExpired,
}) => {
  const [section, setSection] = useState<PageSectionKey>('home');
  const [pages, setPages] = useState<SitePagesContent>(initialPages);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const updatePages = (updater: (prev: SitePagesContent) => SitePagesContent) => {
    setPages((prev) => updater(prev));
    setDirty(true);
    setFeedback('');
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback('');
    setErrorMsg('');
    try {
      const saved = await savePagesViaDrive(sessionToken, pages);
      setPages(saved);
      setDirty(false);
      onPagesSaved(saved);
      setFeedback('Les textes et images des pages ont été enregistrés dans votre Google Drive et mis à jour sur le site.');
    } catch (error) {
      if (error instanceof DriveApiError && error.code === 'unauthorized') {
        onSessionExpired(error.message);
        return;
      }
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Impossible d’enregistrer les modifications des pages.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setPages(getDefaultSitePages());
    setDirty(true);
    setFeedback('Valeurs d’origine restaurées dans l’éditeur. Cliquez sur « Enregistrer les pages » pour confirmer.');
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {PAGE_SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`px-3.5 py-2 text-[13px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                section === item.id
                  ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                  : 'border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E8DCC4] text-[12px] text-[#4A544C] hover:text-[#1F3D2B] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Textes d’origine</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#1F3D2B] hover:bg-[#152A1D] disabled:opacity-60 text-[#FAF7F0] text-[13px] font-medium cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Enregistrement…' : dirty ? 'Enregistrer les pages *' : 'Enregistrer les pages'}</span>
          </button>
        </div>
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

      {/* ACCUEIL */}
      {section === 'home' && (
        <div className="p-6 border border-[#E8DCC4] bg-[#F2EBD9]/35 space-y-4">
          <h2 className="font-serif text-[26px] text-[#1F3D2B]">Page d’accueil</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[12px] font-medium text-[#6B4A33]">Devise</label>
              <input
                type="text"
                value={pages.home.motto}
                onChange={(e) =>
                  updatePages((p) => ({ ...p, home: { ...p.home, motto: e.target.value } }))
                }
                className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[12px] font-medium text-[#6B4A33]">Signature fondateur</label>
              <input
                type="text"
                value={pages.home.founderCredit}
                onChange={(e) =>
                  updatePages((p) => ({ ...p, home: { ...p.home, founderCredit: e.target.value } }))
                }
                className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Texte d’introduction</label>
            <textarea
              rows={3}
              value={pages.home.homeIntro}
              onChange={(e) =>
                updatePages((p) => ({ ...p, home: { ...p.home, homeIntro: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px] leading-relaxed"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Texte du bouton principal</label>
            <input
              type="text"
              value={pages.home.primaryCta}
              onChange={(e) =>
                updatePages((p) => ({ ...p, home: { ...p.home, primaryCta: e.target.value } }))
              }
              className="w-full sm:max-w-xs px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>

          <ImageFieldUploader
            label="Image de couverture d’accueil (utilisée si l’animation 3D est désactivée ou réduite)"
            value={pages.home.heroImage}
            altValue={pages.home.heroImageAlt}
            onChangeUrl={(url) =>
              updatePages((p) => ({ ...p, home: { ...p.home, heroImage: url } }))
            }
            onChangeAlt={(alt) =>
              updatePages((p) => ({ ...p, home: { ...p.home, heroImageAlt: alt } }))
            }
            sessionToken={sessionToken}
            onSessionExpired={onSessionExpired}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E8DCC4]">
            <div className="space-y-1">
              <label className="text-[12px] font-medium text-[#6B4A33]">Titre section Audio</label>
              <input
                type="text"
                value={pages.home.audioSectionTitle}
                onChange={(e) =>
                  updatePages((p) => ({
                    ...p,
                    home: { ...p.home, audioSectionTitle: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[12px] font-medium text-[#6B4A33]">Titre lettre d’information</label>
              <input
                type="text"
                value={pages.home.newsletterTitle}
                onChange={(e) =>
                  updatePages((p) => ({
                    ...p,
                    home: { ...p.home, newsletterTitle: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Texte section Audio</label>
            <textarea
              rows={2}
              value={pages.home.audioSectionIntro}
              onChange={(e) =>
                updatePages((p) => ({
                  ...p,
                  home: { ...p.home, audioSectionIntro: e.target.value },
                }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Présentation du Cercle sur l’accueil</label>
            <textarea
              rows={2}
              value={pages.home.cercleIntro}
              onChange={(e) =>
                updatePages((p) => ({ ...p, home: { ...p.home, cercleIntro: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Texte de la lettre d’information</label>
            <textarea
              rows={2}
              value={pages.home.newsletterDescription}
              onChange={(e) =>
                updatePages((p) => ({
                  ...p,
                  home: { ...p.home, newsletterDescription: e.target.value },
                }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
        </div>
      )}

      {/* AUTEUR */}
      {section === 'auteur' && (
        <div className="p-6 border border-[#E8DCC4] bg-[#F2EBD9]/35 space-y-4">
          <h2 className="font-serif text-[26px] text-[#1F3D2B]">Page À propos de Maurice BATCHO</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[12px] font-medium text-[#6B4A33]">Titre principal</label>
              <input
                type="text"
                value={pages.auteur.pageTitle}
                onChange={(e) =>
                  updatePages((p) => ({ ...p, auteur: { ...p.auteur, pageTitle: e.target.value } }))
                }
                className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[12px] font-medium text-[#6B4A33]">Sous-titre</label>
              <input
                type="text"
                value={pages.auteur.subtitle}
                onChange={(e) =>
                  updatePages((p) => ({ ...p, auteur: { ...p.auteur, subtitle: e.target.value } }))
                }
                className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
              />
            </div>
          </div>

          <ImageFieldUploader
            label="Portrait de l’auteur"
            value={pages.auteur.portraitUrl}
            altValue={pages.auteur.portraitAlt}
            onChangeUrl={(url) =>
              updatePages((p) => ({ ...p, auteur: { ...p.auteur, portraitUrl: url } }))
            }
            onChangeAlt={(alt) =>
              updatePages((p) => ({ ...p, auteur: { ...p.auteur, portraitAlt: alt } }))
            }
            sessionToken={sessionToken}
            onSessionExpired={onSessionExpired}
          />

          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">
              Biographie (séparez chaque paragraphe par une ligne vide)
            </label>
            <textarea
              rows={7}
              value={pages.auteur.bioParagraphs.join('\n\n')}
              onChange={(e) => {
                const paras = e.target.value.split(/\n{2,}/);
                updatePages((p) => ({ ...p, auteur: { ...p.auteur, bioParagraphs: paras } }));
              }}
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px] leading-relaxed"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E8DCC4]">
            <p className="text-[13px] font-medium text-[#1F3D2B]">Blocs complémentaires de la page</p>
            {pages.auteur.slots.map((slot, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-[#FAF7F0] border border-[#E8DCC4]">
                <input
                  type="text"
                  value={slot.title}
                  onChange={(e) =>
                    updatePages((p) => {
                      const next = [...p.auteur.slots];
                      next[idx] = { ...next[idx], title: e.target.value };
                      return { ...p, auteur: { ...p.auteur, slots: next } };
                    })
                  }
                  className="px-3 py-2 bg-[#F2EBD9]/35 border border-[#E8DCC4] text-[13px] font-medium"
                />
                <input
                  type="text"
                  value={slot.placeholder}
                  onChange={(e) =>
                    updatePages((p) => {
                      const next = [...p.auteur.slots];
                      next[idx] = { ...next[idx], placeholder: e.target.value };
                      return { ...p, auteur: { ...p.auteur, slots: next } };
                    })
                  }
                  className="px-3 py-2 bg-[#F2EBD9]/35 border border-[#E8DCC4] text-[13px]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RUBRIQUES */}
      {section === 'rubriques' && (
        <div className="space-y-5">
          {pages.rubriques.map((rub, idx) => (
            <div key={rub.slug} className="p-5 border border-[#E8DCC4] bg-[#F2EBD9]/35 space-y-3">
              <h3 className="font-serif text-[23px] text-[#1F3D2B]">
                {idx + 1}. {rub.title}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[12px] font-medium text-[#6B4A33]">Titre</label>
                  <input
                    type="text"
                    value={rub.title}
                    onChange={(e) =>
                      updatePages((p) => {
                        const next = [...p.rubriques];
                        next[idx] = { ...next[idx], title: e.target.value };
                        return { ...p, rubriques: next };
                      })
                    }
                    className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] font-medium text-[#6B4A33]">Sous-titre</label>
                  <input
                    type="text"
                    value={rub.subtitle}
                    onChange={(e) =>
                      updatePages((p) => {
                        const next = [...p.rubriques];
                        next[idx] = { ...next[idx], subtitle: e.target.value };
                        return { ...p, rubriques: next };
                      })
                    }
                    className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[12px] font-medium text-[#6B4A33]">Présentation</label>
                <textarea
                  rows={2}
                  value={rub.description}
                  onChange={(e) =>
                    updatePages((p) => {
                      const next = [...p.rubriques];
                      next[idx] = { ...next[idx], description: e.target.value };
                      return { ...p, rubriques: next };
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
                />
              </div>
              <ImageFieldUploader
                label={`Image de la rubrique « ${rub.title} »`}
                value={rub.image}
                altValue={rub.imageAlt}
                onChangeUrl={(url) =>
                  updatePages((p) => {
                    const next = [...p.rubriques];
                    next[idx] = { ...next[idx], image: url };
                    return { ...p, rubriques: next };
                  })
                }
                onChangeAlt={(alt) =>
                  updatePages((p) => {
                    const next = [...p.rubriques];
                    next[idx] = { ...next[idx], imageAlt: alt };
                    return { ...p, rubriques: next };
                  })
                }
                sessionToken={sessionToken}
                onSessionExpired={onSessionExpired}
              />
            </div>
          ))}
        </div>
      )}

      {/* AUDIO */}
      {section === 'audio' && (
        <div className="p-6 border border-[#E8DCC4] bg-[#F2EBD9]/35 space-y-4">
          <h2 className="font-serif text-[26px] text-[#1F3D2B]">Espace audio</h2>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Titre</label>
            <input
              type="text"
              value={pages.audio.title}
              onChange={(e) =>
                updatePages((p) => ({ ...p, audio: { ...p.audio, title: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Sous-titre</label>
            <textarea
              rows={2}
              value={pages.audio.subtitle}
              onChange={(e) =>
                updatePages((p) => ({ ...p, audio: { ...p.audio, subtitle: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Message d’attente</label>
            <textarea
              rows={2}
              value={pages.audio.comingSoon}
              onChange={(e) =>
                updatePages((p) => ({ ...p, audio: { ...p.audio, comingSoon: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
        </div>
      )}

      {/* CERCLE */}
      {section === 'cercle' && (
        <div className="p-6 border border-[#E8DCC4] bg-[#F2EBD9]/35 space-y-4">
          <h2 className="font-serif text-[26px] text-[#1F3D2B]">Le Cercle des Curieux</h2>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Titre</label>
            <input
              type="text"
              value={pages.cercle.title}
              onChange={(e) =>
                updatePages((p) => ({ ...p, cercle: { ...p.cercle, title: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Description</label>
            <textarea
              rows={3}
              value={pages.cercle.description}
              onChange={(e) =>
                updatePages((p) => ({ ...p, cercle: { ...p.cercle, description: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
        </div>
      )}

      {/* CHARTE */}
      {section === 'charte' && (
        <div className="p-6 border border-[#E8DCC4] bg-[#F2EBD9]/35 space-y-4">
          <h2 className="font-serif text-[26px] text-[#1F3D2B]">Charte éditoriale et confidentialité</h2>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Titre de la page</label>
            <input
              type="text"
              value={pages.charte.title}
              onChange={(e) =>
                updatePages((p) => ({ ...p, charte: { ...p.charte, title: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Introduction</label>
            <textarea
              rows={2}
              value={pages.charte.intro}
              onChange={(e) =>
                updatePages((p) => ({ ...p, charte: { ...p.charte, intro: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Titre avertissement médical</label>
            <input
              type="text"
              value={pages.charte.medicalTitle}
              onChange={(e) =>
                updatePages((p) => ({
                  ...p,
                  charte: { ...p.charte, medicalTitle: e.target.value },
                }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Texte avertissement médical</label>
            <textarea
              rows={3}
              value={pages.charte.medicalBody}
              onChange={(e) =>
                updatePages((p) => ({
                  ...p,
                  charte: { ...p.charte, medicalBody: e.target.value },
                }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Confidentialité (navigation)</label>
            <textarea
              rows={3}
              value={pages.charte.privacyIntro}
              onChange={(e) =>
                updatePages((p) => ({
                  ...p,
                  charte: { ...p.charte, privacyIntro: e.target.value },
                }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Confidentialité (commentaires et Cercle)</label>
            <textarea
              rows={4}
              value={pages.charte.privacyCommunity}
              onChange={(e) =>
                updatePages((p) => ({
                  ...p,
                  charte: { ...p.charte, privacyCommunity: e.target.value },
                }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
        </div>
      )}

      {/* FOOTER */}
      {section === 'footer' && (
        <div className="p-6 border border-[#E8DCC4] bg-[#F2EBD9]/35 space-y-4">
          <h2 className="font-serif text-[26px] text-[#1F3D2B]">Pied de page</h2>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Description du magazine</label>
            <textarea
              rows={3}
              value={pages.footer.description}
              onChange={(e) =>
                updatePages((p) => ({
                  ...p,
                  footer: { ...p.footer, description: e.target.value },
                }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#6B4A33]">Note de prudence en bas de page</label>
            <textarea
              rows={2}
              value={pages.footer.medicalNote}
              onChange={(e) =>
                updatePages((p) => ({
                  ...p,
                  footer: { ...p.footer, medicalNote: e.target.value },
                }))
              }
              className="w-full px-3 py-2 bg-[#FAF7F0] border border-[#E8DCC4] text-[14px]"
            />
          </div>
        </div>
      )}
    </section>
  );
};
