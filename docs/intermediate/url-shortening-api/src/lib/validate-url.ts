import { ERROR_MESSAGES } from './messages';
import type { ValidationResult } from './types';

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:\/\//i;

/**
 * Checks what the user typed and returns a normalized http(s) URL.
 * "www.example.com" is accepted and becomes "https://www.example.com/".
 */
export function validateUrlInput(raw: string): ValidationResult {
  const value = raw.trim();
  if (value === '') return { ok: false, message: ERROR_MESSAGES.empty };

  const invalid: ValidationResult = { ok: false, message: ERROR_MESSAGES.invalid };
  if (/\s/.test(value)) return invalid;

  const candidate = HAS_SCHEME.test(value) ? value : `https://${value}`;
  if (!URL.canParse(candidate)) return invalid;

  const url = new URL(candidate);
  const isWeb = url.protocol === 'http:' || url.protocol === 'https:';
  // A real public host has a dot and no empty label ("hello", "example." and "a..b" fail)
  const hasDomain = url.hostname.split('.').length > 1 && !url.hostname.split('.').includes('');
  // "user:pass@host" is how "mailto:x@y.com" parses once https:// is added: not a web link
  const hasCredentials = url.username !== '' || url.password !== '';
  if (!isWeb || !hasDomain || hasCredentials) return invalid;

  return { ok: true, url: url.href };
}
