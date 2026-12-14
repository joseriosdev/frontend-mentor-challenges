import { describe, expect, it } from 'vitest';
import { ERROR_MESSAGES } from './messages';
import { validateUrlInput } from './validate-url';

describe('validateUrlInput', () => {
  it('asks for a link when the input is empty or only spaces', () => {
    expect(validateUrlInput('')).toEqual({ ok: false, message: ERROR_MESSAGES.empty });
    expect(validateUrlInput('   ')).toEqual({ ok: false, message: ERROR_MESSAGES.empty });
  });

  it('adds https:// when the scheme is missing', () => {
    expect(validateUrlInput('www.frontendmentor.io')).toEqual({
      ok: true,
      url: 'https://www.frontendmentor.io/',
    });
  });

  it('rejects text that is not a web link', () => {
    for (const input of ['not a link', 'ftp://files.example.com', 'https://hello']) {
      expect(validateUrlInput(input)).toEqual({ ok: false, message: ERROR_MESSAGES.invalid });
    }
  });
});
