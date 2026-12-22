import { APPS_SCRIPT_URL, isDriveConfigured } from '../config/driveConfig';

const CLIENT_KEY_STORAGE = 'les_enseignantes_client_key_v1';

export class DriveApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = 'DriveApiError';
    this.code = code;
  }
}

export interface DriveApiResponse {
  ok: boolean;
  error?: string;
  code?: string;
  [key: string]: unknown;
}

/**
 * Generates or retrieves an anonymous browser identifier used only by the
 * Google Apps Script anti-spam cooldown and duplicate-reaction guard.
 */
export function getAnonymousClientKey(): string {
  try {
    const existing = window.localStorage.getItem(CLIENT_KEY_STORAGE);
    if (existing && /^[a-zA-Z0-9_-]{8,40}$/.test(existing)) {
      return existing;
    }
    const fresh =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 24)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(CLIENT_KEY_STORAGE, fresh);
    return fresh;
  } catch {
    return '';
  }
}

async function parseJsonSafe(res: Response): Promise<DriveApiResponse> {
  const text = await res.text();
  if (!text) {
    throw new DriveApiError('Le service Google Drive a renvoyé une réponse vide.');
  }
  try {
    return JSON.parse(text) as DriveApiResponse;
  } catch {
    throw new DriveApiError(
      'Réponse inattendue du script Google Drive. Vérifiez que l’application web est déployée avec l’accès « Tout le monde » et que l’adresse se termine par /exec.'
    );
  }
}

export async function callDriveGet<T extends DriveApiResponse = DriveApiResponse>(
  action: string,
  params: Record<string, string> = {}
): Promise<T> {
  if (!isDriveConfigured()) {
    throw new DriveApiError(
      'La connexion au dossier Google Drive n’est pas encore configurée.',
      'not_configured'
    );
  }

  const url = new URL(APPS_SCRIPT_URL);
  url.searchParams.set('action', action);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString(), {
    method: 'GET',
    redirect: 'follow',
  });

  if (!res.ok) {
    throw new DriveApiError(`Impossible de joindre Google Drive (${res.status}).`);
  }

  const data = await parseJsonSafe(res);
  if (!data.ok) {
    throw new DriveApiError(
      typeof data.error === 'string' ? data.error : 'Erreur lors de la lecture Google Drive.',
      typeof data.code === 'string' ? data.code : undefined
    );
  }
  return data as T;
}

/**
 * Uses text/plain to prevent CORS OPTIONS preflight requests, which Google
 * Apps Script Web Apps do not support.
 */
export async function callDrivePost<T extends DriveApiResponse = DriveApiResponse>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  if (!isDriveConfigured()) {
    throw new DriveApiError(
      'La connexion au dossier Google Drive n’est pas encore configurée.',
      'not_configured'
    );
  }

  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action,
      ...payload,
    }),
  });

  if (!res.ok) {
    throw new DriveApiError(`Impossible de contacter le script Google Drive (${res.status}).`);
  }

  const data = await parseJsonSafe(res);
  if (!data.ok) {
    throw new DriveApiError(
      typeof data.error === 'string' ? data.error : 'Une erreur est survenue avec Google Drive.',
      typeof data.code === 'string' ? data.code : undefined
    );
  }
  return data as T;
}

export async function pingDriveBackend(): Promise<boolean> {
  const data = await callDriveGet('ping');
  return Boolean(data.ok);
}
