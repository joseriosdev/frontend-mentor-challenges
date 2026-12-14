/** One shortened link, as shown in the list and saved in localStorage. */
export type ShortLink = {
  id: string;
  original: string;
  short: string;
  createdAt: number;
};

/** Result of checking what the user typed: the normalized URL, or why it was rejected. */
export type ValidationResult = { ok: true; url: string } | { ok: false; message: string };

/** Result of asking the API for a short link: never thrown, always returned. */
export type ShortenResult = { ok: true; shortUrl: string } | { ok: false; message: string };

/** What is.gd answers with `format=json` (errors also come back with HTTP 200). */
export type IsGdResponse = { shorturl: string } | { errorcode: number; errormessage: string };
