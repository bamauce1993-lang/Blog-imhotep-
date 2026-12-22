/**
 * =====================================================================
 *  LES ENSEIGNANTES SILENCIEUSES — Application Web Google Apps Script
 *  Stockage privé dans Google Drive (articles, pages du site, commentaires,
 *  Le Cercle des Curieux) — aucune base Firebase nécessaire.
 * =====================================================================
 *
 *  CONFIGURATION DANS GOOGLE APPS SCRIPT (script.google.com) :
 *  1. Paramètres du projet (icône engrenage) → Propriétés du script :
 *       - Clé : ADMIN_ACCESS_CODE   | Valeur : votre code secret d'accès (min. 8 caractères)
 *       - (Optionnel) Clé : ADMIN_SESSION_MINUTES | Valeur : 60 (durée de session en minutes)
 *     IMPORTANT : ne mettez JAMAIS ce code dans le code du site web.
 *
 *  2. Déployer → Nouveau déploiement → Application Web :
 *       - Exécuter en tant que : Moi (votre compte Google)
 *       - Qui a accès : Tout le monde
 *
 *  3. Copiez l'URL de l'application web (/exec) et renseignez-la dans
 *     la variable VITE_APPS_SCRIPT_URL de votre site.
 *
 *  4. Exécutez une première fois la fonction `initialiserDossierDrive()`
 *     depuis l'éditeur Apps Script pour créer le dossier privé et autoriser Drive.
 */

var FOLDER_NAME = 'Les Enseignantes Silencieuses - Données';
var IMAGES_FOLDER_NAME = 'Images';
var FILES = {
  articles: 'articles.json',
  pages: 'pages.json',
  comments: 'comments.json',
  topics: 'cercle_topics.json',
  replies: 'cercle_replies.json',
};

var MAX_LOGIN_ATTEMPTS = 5;
var LOCKOUT_SECONDS = 15 * 60; // 15 minutes
var DEFAULT_SESSION_MINUTES = 60;
var COMMENT_COOLDOWN_SECONDS = 30;
var ALLOWED_RUBRIQUES = [
  'botanique-et-plantes',
  'sagesse-africaine',
  'science-et-decouverte',
  'philosophie-et-sagesse',
  'spiritualite-et-nature',
  'bibliotheque',
];
var ALLOWED_THEMES = ALLOWED_RUBRIQUES.concat(['libre']);
var ALLOWED_TAGS = [
  'scientific_fact',
  'hypothesis',
  'traditional_knowledge',
  'philosophical_reflection',
  'spiritual_belief',
];

// ─── Points d'entrée HTTP ────────────────────────────────────────────────────

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = String(params.action || 'ping');

    if (action === 'ping') {
      return jsonResponse({ ok: true, service: 'les-enseignantes-silencieuses-drive' });
    }
    if (action === 'public_bundle') {
      return jsonResponse(handlePublicBundle());
    }
    if (action === 'public_comments') {
      return jsonResponse(handlePublicComments(String(params.articleSlug || '')));
    }
    if (action === 'public_cercle') {
      return jsonResponse(handlePublicCercle());
    }
    return jsonResponse({ ok: false, error: 'Action inconnue.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: safeErrorMessage(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    var raw = (e && e.postData && e.postData.contents) || '{}';
    if (raw.length > 4 * 1024 * 1024) {
      return jsonResponse({ ok: false, error: 'Requête trop volumineuse.' });
    }
    var body = JSON.parse(raw);
    var action = String(body.action || '');

    // Actions publiques en lecture (sans verrou)
    if (action === 'ping') {
      return jsonResponse({ ok: true, service: 'les-enseignantes-silencieuses-drive' });
    }
    if (action === 'public_bundle') {
      return jsonResponse(handlePublicBundle());
    }
    if (action === 'public_comments') {
      return jsonResponse(handlePublicComments(String(body.articleSlug || '')));
    }
    if (action === 'public_cercle') {
      return jsonResponse(handlePublicCercle());
    }

    // Actions d'authentification administrateur
    if (action === 'admin_login') {
      return jsonResponse(handleAdminLogin(body));
    }
    if (action === 'admin_verify') {
      return jsonResponse(handleAdminVerify(String(body.token || '')));
    }
    if (action === 'admin_logout') {
      return jsonResponse(handleAdminLogout(String(body.token || '')));
    }

    // Verrou pour toutes les écritures concurrentes
    locked = lock.tryLock(15000);
    if (!locked) {
      return jsonResponse({
        ok: false,
        error: 'Le serveur est momentanément occupé. Réessayez dans quelques secondes.',
      });
    }

    // Actions publiques d'écriture (toujours en attente / +1)
    if (action === 'submit_comment') {
      return jsonResponse(handleSubmitComment(body));
    }
    if (action === 'submit_topic') {
      return jsonResponse(handleSubmitTopic(body));
    }
    if (action === 'submit_reply') {
      return jsonResponse(handleSubmitReply(body));
    }
    if (action === 'react_like') {
      return jsonResponse(handleReaction(body, 'likesCount'));
    }
    if (action === 'react_report') {
      return jsonResponse(handleReaction(body, 'reportsCount'));
    }

    // Actions administrateur protégées par jeton de session
    if (action.indexOf('admin_') === 0) {
      var session = requireAdminSession(String(body.token || ''));
      if (!session.ok) {
        return jsonResponse(session);
      }

      if (action === 'admin_data') {
        return jsonResponse(handleAdminData());
      }
      if (action === 'admin_save_article') {
        return jsonResponse(handleAdminSaveArticle(body.article));
      }
      if (action === 'admin_delete_article') {
        return jsonResponse(handleAdminDeleteArticle(String(body.id || '')));
      }
      if (action === 'admin_import_examples') {
        return jsonResponse(handleAdminImportExamples(body.articles));
      }
      if (action === 'admin_save_pages') {
        return jsonResponse(handleAdminSavePages(body.pages));
      }
      if (action === 'admin_moderate_item') {
        return jsonResponse(handleAdminModerateItem(body));
      }
      if (action === 'admin_upload_image') {
        return jsonResponse(handleAdminUploadImage(body));
      }
    }

    return jsonResponse({ ok: false, error: 'Action non reconnue.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: safeErrorMessage(err) });
  } finally {
    if (locked) {
      lock.releaseLock();
    }
  }
}

// ─── Initialisation manuelle du dossier Drive privé ──────────────────────────

function initialiserDossierDrive() {
  var folder = getOrCreateDataFolder();
  ensureFile(folder, FILES.articles, []);
  ensureFile(folder, FILES.pages, null);
  ensureFile(folder, FILES.comments, []);
  ensureFile(folder, FILES.topics, []);
  ensureFile(folder, FILES.replies, []);
  getOrCreateImagesFolder(folder);

  var hasCode = Boolean(getConfiguredAccessCode());
  Logger.log('Dossier privé prêt : ' + folder.getName() + ' (ID: ' + folder.getId() + ')');
  Logger.log('Code d’accès ADMIN_ACCESS_CODE configuré : ' + (hasCode ? 'OUI' : 'NON — à ajouter dans Propriétés du script'));
}

// ─── Authentification & gestion de session côté script ───────────────────────

function getConfiguredAccessCode() {
  var props = PropertiesService.getScriptProperties();
  var code = props.getProperty('ADMIN_ACCESS_CODE');
  return code ? String(code) : '';
}

function getSessionDurationSeconds() {
  var props = PropertiesService.getScriptProperties();
  var raw = Number(props.getProperty('ADMIN_SESSION_MINUTES'));
  var mins = !isNaN(raw) && raw >= 5 && raw <= 1440 ? Math.floor(raw) : DEFAULT_SESSION_MINUTES;
  return mins * 60;
}

function sha256Hex(input) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(input), Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < digest.length; i++) {
    var b = (digest[i] + 256) % 256;
    var s = b.toString(16);
    hex += s.length === 1 ? '0' + s : s;
  }
  return hex;
}

function timingSafeEqualStr(a, b) {
  var sa = String(a || '');
  var sb = String(b || '');
  var len = Math.max(sa.length, sb.length);
  var diff = sa.length ^ sb.length;
  for (var i = 0; i < len; i++) {
    var ca = i < sa.length ? sa.charCodeAt(i) : 0;
    var cb = i < sb.length ? sb.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

function handleAdminLogin(body) {
  var configured = getConfiguredAccessCode();
  if (!configured || configured.length < 4) {
    return {
      ok: false,
      code: 'not_configured',
      error: 'Le code d’accès administrateur n’est pas encore défini dans les Propriétés du script (ADMIN_ACCESS_CODE).',
    };
  }

  var cache = CacheService.getScriptCache();
  var lockKey = 'admin_lockout_until';
  var failKey = 'admin_fail_count';
  var nowMs = Date.now();

  var lockedUntil = Number(cache.get(lockKey) || 0);
  if (lockedUntil > nowMs) {
    var minsLeft = Math.max(1, Math.ceil((lockedUntil - nowMs) / 60000));
    return {
      ok: false,
      code: 'locked',
      error: 'Trop de tentatives échouées. Réessayez dans ' + minsLeft + ' minute' + (minsLeft > 1 ? 's.' : '.'),
    };
  }

  var provided = String(body.accessCode || '');
  var providedHash = sha256Hex(provided);
  var expectedHash = sha256Hex(configured);

  if (!provided || !timingSafeEqualStr(providedHash, expectedHash)) {
    var fails = Number(cache.get(failKey) || 0) + 1;
    if (fails >= MAX_LOGIN_ATTEMPTS) {
      var until = nowMs + LOCKOUT_SECONDS * 1000;
      cache.put(lockKey, String(until), LOCKOUT_SECONDS);
      cache.remove(failKey);
      return {
        ok: false,
        code: 'locked',
        error: 'Trop de codes incorrects. Accès bloqué pendant 15 minutes par sécurité.',
      };
    }
    cache.put(failKey, String(fails), LOCKOUT_SECONDS);
    var remaining = MAX_LOGIN_ATTEMPTS - fails;
    return {
      ok: false,
      code: 'invalid_code',
      error: 'Code d’accès incorrect. Essais restants avant blocage : ' + remaining + '.',
    };
  }

  // Succès : réinitialise les tentatives et crée une session temporaire
  cache.remove(failKey);
  cache.remove(lockKey);

  var ttlSeconds = getSessionDurationSeconds();
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var tokenHash = sha256Hex(token);
  var expiresAt = nowMs + ttlSeconds * 1000;

  var sessionObj = {
    expiresAt: expiresAt,
    createdAt: nowMs,
  };
  cache.put('sess_' + tokenHash, JSON.stringify(sessionObj), Math.min(ttlSeconds, 21600));

  return {
    ok: true,
    token: token,
    expiresAt: expiresAt,
    authorName: 'BATCHO Maurice',
  };
}

function requireAdminSession(token) {
  if (!token || token.length < 16) {
    return { ok: false, code: 'unauthorized', error: 'Session expirée ou non connectée.' };
  }
  var cache = CacheService.getScriptCache();
  var key = 'sess_' + sha256Hex(token);
  var raw = cache.get(key);
  if (!raw) {
    return { ok: false, code: 'unauthorized', error: 'Session expirée. Veuillez vous reconnecter.' };
  }
  var data = JSON.parse(raw);
  if (!data || !data.expiresAt || Date.now() > Number(data.expiresAt)) {
    cache.remove(key);
    return { ok: false, code: 'unauthorized', error: 'Session expirée. Veuillez vous reconnecter.' };
  }
  return { ok: true, expiresAt: Number(data.expiresAt) };
}

function handleAdminVerify(token) {
  var check = requireAdminSession(token);
  if (!check.ok) return check;
  return { ok: true, expiresAt: check.expiresAt, authorName: 'BATCHO Maurice' };
}

function handleAdminLogout(token) {
  if (token && token.length >= 16) {
    CacheService.getScriptCache().remove('sess_' + sha256Hex(token));
  }
  return { ok: true };
}

// ─── Lectures publiques (uniquement contenus publiés & messages approuvés) ──

function handlePublicBundle() {
  var articles = readJsonFile(FILES.articles, []).filter(function (a) {
    return a && a.status === 'published';
  });
  articles.sort(function (a, b) {
    return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
  });
  var pages = readJsonFile(FILES.pages, null);
  return {
    ok: true,
    articles: articles,
    pages: pages,
  };
}

function handlePublicComments(articleSlug) {
  var safeSlug = sanitizeSlug(articleSlug);
  var comments = readJsonFile(FILES.comments, []).filter(function (c) {
    return c && c.status === 'approved' && c.articleSlug === safeSlug;
  });
  comments.sort(function (a, b) {
    return (Number(a.createdAtMs) || 0) - (Number(b.createdAtMs) || 0);
  });
  return { ok: true, comments: comments };
}

function handlePublicCercle() {
  var topics = readJsonFile(FILES.topics, []).filter(function (t) {
    return t && t.status === 'approved';
  });
  topics.sort(function (a, b) {
    return (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0);
  });
  var replies = readJsonFile(FILES.replies, []).filter(function (r) {
    return r && r.status === 'approved';
  });
  replies.sort(function (a, b) {
    return (Number(a.createdAtMs) || 0) - (Number(b.createdAtMs) || 0);
  });
  return { ok: true, topics: topics, replies: replies };
}

// ─── Soumissions publiques (toujours "en attente" + anti-spam) ───────────────

function checkSpamGuard(body) {
  // Champ piège invisible rempli par un robot
  if (body.website && String(body.website).trim() !== '') {
    return { blockedAsBot: true };
  }
  // Délai minimum global léger entre deux envois (par clé client anonyme)
  var clientKey = String(body.clientKey || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  if (clientKey) {
    var cache = CacheService.getScriptCache();
    var cKey = 'cd_' + clientKey;
    if (cache.get(cKey)) {
      return {
        error: 'Merci de patienter quelques secondes avant d’envoyer un nouveau message.',
      };
    }
    cache.put(cKey, '1', COMMENT_COOLDOWN_SECONDS);
  }
  return { ok: true };
}

function handleSubmitComment(body) {
  var guard = checkSpamGuard(body);
  if (guard.blockedAsBot) return { ok: true, pending: true };
  if (guard.error) return { ok: false, error: guard.error };

  var authorName = cleanText(body.authorName, 60);
  var content = cleanText(body.content, 1500);
  var articleSlug = sanitizeSlug(body.articleSlug || '');
  var articleId = cleanId(body.articleId || articleSlug);
  var articleTitle = cleanText(body.articleTitle || 'Article', 240);
  var parentId = body.parentId ? cleanId(body.parentId) : '';

  if (authorName.length < 2) {
    return { ok: false, error: 'Indiquez un nom ou pseudonyme d’au moins 2 caractères.' };
  }
  if (content.length < 3) {
    return { ok: false, error: 'Votre message doit contenir au moins 3 caractères.' };
  }

  var now = Date.now();
  var list = readJsonFile(FILES.comments, []);
  var entry = {
    id: 'com-' + Utilities.getUuid().replace(/-/g, '').slice(0, 14),
    articleId: articleId,
    articleSlug: articleSlug,
    articleTitle: articleTitle,
    parentId: parentId,
    authorName: authorName,
    content: content,
    status: 'pending',
    likesCount: 0,
    reportsCount: 0,
    moderatedEdited: false,
    createdAtMs: now,
    updatedAtMs: now,
  };
  list.push(entry);
  writeJsonFile(FILES.comments, list);
  return { ok: true, id: entry.id, status: 'pending' };
}

function handleSubmitTopic(body) {
  var guard = checkSpamGuard(body);
  if (guard.blockedAsBot) return { ok: true, pending: true };
  if (guard.error) return { ok: false, error: guard.error };

  var title = cleanText(body.title, 140);
  var authorName = cleanText(body.authorName, 60);
  var content = cleanText(body.content, 2000);
  var theme = ALLOWED_THEMES.indexOf(body.theme) >= 0 ? body.theme : 'libre';

  if (title.length < 3) {
    return { ok: false, error: 'Le titre doit contenir au moins 3 caractères.' };
  }
  if (authorName.length < 2) {
    return { ok: false, error: 'Indiquez un nom ou pseudonyme d’au moins 2 caractères.' };
  }
  if (content.length < 5) {
    return { ok: false, error: 'Présentez votre sujet en au moins 5 caractères.' };
  }

  var now = Date.now();
  var list = readJsonFile(FILES.topics, []);
  var entry = {
    id: 'suj-' + Utilities.getUuid().replace(/-/g, '').slice(0, 14),
    title: title,
    theme: theme,
    authorName: authorName,
    content: content,
    status: 'pending',
    likesCount: 0,
    reportsCount: 0,
    moderatedEdited: false,
    createdAtMs: now,
    updatedAtMs: now,
  };
  list.push(entry);
  writeJsonFile(FILES.topics, list);
  return { ok: true, id: entry.id, status: 'pending' };
}

function handleSubmitReply(body) {
  var guard = checkSpamGuard(body);
  if (guard.blockedAsBot) return { ok: true, pending: true };
  if (guard.error) return { ok: false, error: guard.error };

  var topicId = cleanId(body.topicId || '');
  var topicTitle = cleanText(body.topicTitle || 'Sujet', 140);
  var authorName = cleanText(body.authorName, 60);
  var content = cleanText(body.content, 1500);

  if (!topicId) {
    return { ok: false, error: 'Sujet introuvable.' };
  }
  if (authorName.length < 2) {
    return { ok: false, error: 'Indiquez un nom ou pseudonyme d’au moins 2 caractères.' };
  }
  if (content.length < 3) {
    return { ok: false, error: 'Votre réponse doit contenir au moins 3 caractères.' };
  }

  var now = Date.now();
  var list = readJsonFile(FILES.replies, []);
  var entry = {
    id: 'rep-' + Utilities.getUuid().replace(/-/g, '').slice(0, 14),
    topicId: topicId,
    topicTitle: topicTitle,
    authorName: authorName,
    content: content,
    status: 'pending',
    likesCount: 0,
    reportsCount: 0,
    moderatedEdited: false,
    createdAtMs: now,
    updatedAtMs: now,
  };
  list.push(entry);
  writeJsonFile(FILES.replies, list);
  return { ok: true, id: entry.id, status: 'pending' };
}

function handleReaction(body, fieldName) {
  var kind = String(body.kind || '');
  var id = cleanId(body.id || '');
  var fileName = kind === 'comment' ? FILES.comments : kind === 'topic' ? FILES.topics : kind === 'reply' ? FILES.replies : '';
  if (!fileName || !id) {
    return { ok: false, error: 'Élément introuvable.' };
  }

  // Protection anti-abus : 1 réaction par client/élément toutes les 24h via cache
  var clientKey = String(body.clientKey || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  if (clientKey) {
    var rk = 'rx_' + fieldName + '_' + kind + '_' + id + '_' + clientKey;
    var cache = CacheService.getScriptCache();
    if (cache.get(rk)) {
      return { ok: false, error: 'Votre action a déjà été prise en compte.' };
    }
    cache.put(rk, '1', 21600);
  }

  var list = readJsonFile(fileName, []);
  var found = false;
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id && list[i].status === 'approved') {
      list[i][fieldName] = (Number(list[i][fieldName]) || 0) + 1;
      found = true;
      break;
    }
  }
  if (!found) {
    return { ok: false, error: 'Message introuvable ou non publié.' };
  }
  writeJsonFile(fileName, list);
  return { ok: true };
}

// ─── Actions d'administration (protégées) ────────────────────────────────────

function handleAdminData() {
  var articles = readJsonFile(FILES.articles, []);
  articles.sort(function (a, b) {
    return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
  });
  var pages = readJsonFile(FILES.pages, null);
  var comments = readJsonFile(FILES.comments, []).sort(function (a, b) {
    return (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0);
  });
  var topics = readJsonFile(FILES.topics, []).sort(function (a, b) {
    return (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0);
  });
  var replies = readJsonFile(FILES.replies, []).sort(function (a, b) {
    return (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0);
  });

  return {
    ok: true,
    articles: articles,
    pages: pages,
    comments: comments,
    topics: topics,
    replies: replies,
  };
}

function sanitizeArticleObject(input) {
  if (!input || typeof input !== 'object') {
    throw new Error('Contenu d’article invalide.');
  }
  var title = cleanText(input.title || 'Sans titre', 240);
  var slug = sanitizeSlug(input.slug || title);
  var id = input.id ? cleanId(input.id) : slug.slice(0, 60) + '-' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
  var rubrique = ALLOWED_RUBRIQUES.indexOf(input.rubrique) >= 0 ? input.rubrique : 'botanique-et-plantes';
  var primaryTag = ALLOWED_TAGS.indexOf(input.primaryTag) >= 0 ? input.primaryTag : 'philosophical_reflection';
  var rawTags = Array.isArray(input.tags) ? input.tags : [primaryTag];
  var tags = rawTags.filter(function (t) { return ALLOWED_TAGS.indexOf(t) >= 0; }).slice(0, 5);
  if (tags.length === 0) tags = [primaryTag];

  var publishedAt = /^\d{4}-\d{2}-\d{2}$/.test(String(input.publishedAt || ''))
    ? String(input.publishedAt)
    : Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd');

  var sections = Array.isArray(input.sections) ? input.sections.slice(0, 30).map(function (s) {
    var paras = Array.isArray(s.paragraphs) ? s.paragraphs.slice(0, 40).map(function (p) {
      return String(p || '').slice(0, 8000);
    }) : [''];
    var sec = {
      heading: cleanText(s.heading || '', 240),
      paragraphs: paras,
    };
    if (s.epistemicTag && ALLOWED_TAGS.indexOf(s.epistemicTag) >= 0) sec.epistemicTag = s.epistemicTag;
    if (s.pullQuote) sec.pullQuote = cleanText(s.pullQuote, 600);
    if (s.figure && typeof s.figure === 'object') sec.figure = s.figure;
    return sec;
  }) : [];

  var refs = Array.isArray(input.references) ? input.references.slice(0, 30).map(function (r) {
    var obj = {
      label: cleanText(r.label || '', 300),
      note: cleanText(r.note || '', 600),
    };
    if (r.url && /^https?:\/\//i.test(String(r.url).trim())) obj.url = String(r.url).trim().slice(0, 500);
    if (r.isPlaceholder !== undefined) obj.isPlaceholder = Boolean(r.isPlaceholder);
    return obj;
  }) : [];

  var keywords = Array.isArray(input.keywords) ? input.keywords.slice(0, 20).map(function (k) {
    return cleanText(k, 60);
  }).filter(Boolean) : [];

  return {
    id: id,
    slug: slug,
    rubrique: rubrique,
    title: title,
    subtitle: cleanText(input.subtitle || '', 420),
    introduction: cleanText(input.introduction || '', 3000),
    author: cleanText(input.author || 'BATCHO Maurice', 120),
    publishedAt: publishedAt,
    readingMinutes: Math.min(180, Math.max(1, Math.round(Number(input.readingMinutes) || 1))),
    isExample: Boolean(input.isExample),
    hasMedicinalContext: Boolean(input.hasMedicinalContext),
    primaryTag: primaryTag,
    tags: tags,
    keywords: keywords,
    image: sanitizeImageUrl(input.image || ''),
    imageAlt: cleanText(input.imageAlt || '', 300),
    isAiGenerated: Boolean(input.isAiGenerated),
    sections: sections,
    references: refs,
    relatedLinks: Array.isArray(input.relatedLinks) ? input.relatedLinks.slice(0, 20) : [],
    featuredInLibraryNote: input.featuredInLibraryNote ? cleanText(input.featuredInLibraryNote, 200) : '',
    status: input.status === 'published' ? 'published' : 'draft',
    updatedAtMs: Date.now(),
  };
}

function handleAdminSaveArticle(input) {
  var clean = sanitizeArticleObject(input);
  var list = readJsonFile(FILES.articles, []);
  var idx = -1;
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === clean.id) {
      idx = i;
      break;
    }
  }
  if (idx >= 0) {
    clean.createdAtMs = list[idx].createdAtMs || Date.now();
    list[idx] = clean;
  } else {
    clean.createdAtMs = Date.now();
    list.push(clean);
  }
  writeJsonFile(FILES.articles, list);
  return { ok: true, article: clean };
}

function handleAdminDeleteArticle(id) {
  var safeId = cleanId(id);
  var list = readJsonFile(FILES.articles, []);
  var next = list.filter(function (a) { return a.id !== safeId; });
  writeJsonFile(FILES.articles, next);
  return { ok: true, deleted: list.length - next.length };
}

function handleAdminImportExamples(incomingArticles) {
  if (!Array.isArray(incomingArticles)) {
    return { ok: false, error: 'Liste d’articles invalide.' };
  }
  var list = readJsonFile(FILES.articles, []);
  var existingIds = {};
  for (var i = 0; i < list.length; i++) existingIds[list[i].id] = true;

  var added = 0;
  for (var j = 0; j < incomingArticles.length && j < 30; j++) {
    var clean = sanitizeArticleObject(incomingArticles[j]);
    if (!existingIds[clean.id]) {
      clean.createdAtMs = Date.now();
      list.push(clean);
      existingIds[clean.id] = true;
      added++;
    }
  }
  if (added > 0) {
    writeJsonFile(FILES.articles, list);
  }
  return { ok: true, added: added };
}

function handleAdminSavePages(pages) {
  if (!pages || typeof pages !== 'object') {
    return { ok: false, error: 'Contenu des pages invalide.' };
  }
  writeJsonFile(FILES.pages, pages);
  return { ok: true, pages: pages };
}

function handleAdminModerateItem(body) {
  var kind = String(body.kind || '');
  var operation = String(body.operation || '');
  var id = cleanId(body.id || '');
  var fileName = kind === 'comment' ? FILES.comments : kind === 'topic' ? FILES.topics : kind === 'reply' ? FILES.replies : '';
  if (!fileName || !id) {
    return { ok: false, error: 'Élément introuvable.' };
  }

  var list = readJsonFile(fileName, []);
  if (operation === 'delete') {
    var filtered = list.filter(function (item) { return item.id !== id; });
    writeJsonFile(fileName, filtered);
    return { ok: true };
  }

  var found = false;
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      if (operation === 'approve') {
        list[i].status = 'approved';
      } else if (operation === 'reset_reports') {
        list[i].reportsCount = 0;
      } else if (operation === 'edit') {
        if (body.authorName !== undefined) list[i].authorName = cleanText(body.authorName, 60);
        if (body.content !== undefined) list[i].content = cleanText(body.content, kind === 'topic' ? 2000 : 1500);
        if (kind === 'topic' && body.title !== undefined) list[i].title = cleanText(body.title, 140);
        list[i].moderatedEdited = true;
      }
      list[i].updatedAtMs = Date.now();
      found = true;
      break;
    }
  }
  if (!found) {
    return { ok: false, error: 'Message introuvable.' };
  }
  writeJsonFile(fileName, list);
  return { ok: true };
}

function handleAdminUploadImage(body) {
  var base64Data = String(body.base64Data || '');
  var mimeType = String(body.mimeType || 'image/jpeg');
  var fileName = cleanText(body.fileName || 'photo.jpg', 80).replace(/[^a-zA-Z0-9._-]/g, '-');

  if (!base64Data || base64Data.length > 3 * 1024 * 1024) {
    return { ok: false, error: 'Image vide ou trop lourde après compression.' };
  }
  if (['image/jpeg', 'image/png', 'image/webp'].indexOf(mimeType) < 0) {
    return { ok: false, error: 'Format d’image non pris en charge.' };
  }

  var dataFolder = getOrCreateDataFolder();
  var imagesFolder = getOrCreateImagesFolder(dataFolder);
  var decoded = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(decoded, mimeType, Date.now() + '-' + fileName);
  var file = imagesFolder.createFile(blob);

  // Partage en lecture seule uniquement sur cette photo afin qu'elle s'affiche sur le site.
  // Le dossier JSON privé (articles, brouillons, commentaires) reste strictement privé.
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  var fileId = file.getId();
  var publicUrl = 'https://lh3.googleusercontent.com/d/' + fileId + '=w1400';

  return {
    ok: true,
    fileId: fileId,
    url: publicUrl,
  };
}

// ─── Utilitaires Google Drive & validation ───────────────────────────────────

function getOrCreateDataFolder() {
  var props = PropertiesService.getScriptProperties();
  var savedId = props.getProperty('DRIVE_FOLDER_ID');
  if (savedId) {
    try {
      var existingFolder = DriveApp.getFolderById(savedId);
      if (!existingFolder.isTrashed()) return existingFolder;
    } catch (e) {
      // Dossier introuvable : on le recherche par nom ou on le recrée
    }
  }
  var iter = DriveApp.getFoldersByName(FOLDER_NAME);
  var folder = iter.hasNext() ? iter.next() : DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('DRIVE_FOLDER_ID', folder.getId());
  return folder;
}

function getOrCreateImagesFolder(parentFolder) {
  var iter = parentFolder.getFoldersByName(IMAGES_FOLDER_NAME);
  return iter.hasNext() ? iter.next() : parentFolder.createFolder(IMAGES_FOLDER_NAME);
}

function ensureFile(folder, name, initialValue) {
  var iter = folder.getFilesByName(name);
  if (iter.hasNext()) return iter.next();
  return folder.createFile(name, JSON.stringify(initialValue, null, 2), 'application/json');
}

function readJsonFile(name, fallback) {
  var folder = getOrCreateDataFolder();
  var file = ensureFile(folder, name, fallback);
  try {
    var content = file.getBlob().getDataAsString('UTF-8');
    if (!content) return fallback;
    var parsed = JSON.parse(content);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (e) {
    return fallback;
  }
}

function writeJsonFile(name, value) {
  var folder = getOrCreateDataFolder();
  var file = ensureFile(folder, name, value);
  file.setContent(JSON.stringify(value, null, 2));
}

function cleanText(val, maxLen) {
  return String(val || '').trim().slice(0, maxLen);
}

function cleanId(val) {
  return String(val || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

function sanitizeSlug(val) {
  var s = String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
  return s || 'article';
}

function sanitizeImageUrl(val) {
  var s = String(val || '').trim().slice(0, 1000);
  if (!s) return '';
  if (/^https?:\/\//i.test(s) || s.indexOf('/src/assets/images/') === 0) {
    return s;
  }
  return '';
}

function safeErrorMessage(err) {
  return err && err.message ? String(err.message).slice(0, 200) : 'Erreur serveur inattendue.';
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
