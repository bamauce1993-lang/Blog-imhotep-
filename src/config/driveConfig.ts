/**
 * Adresse de l'application web Google Apps Script (/exec).
 * Cette URL n'est pas secrète : la sécurité de /admin repose uniquement sur
 * le code d'accès conservé dans les « Propriétés du script » côté Google.
 */
export const APPS_SCRIPT_URL: string = (
  (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined) || ''
).trim();

export function isDriveConfigured(): boolean {
  return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec(?:\?.*)?$/i.test(
    APPS_SCRIPT_URL
  );
}
