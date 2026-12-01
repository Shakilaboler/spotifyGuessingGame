// Helpers for the OAuth 2.0 Authorization Code flow with PKCE (RFC 7636).

// 64 unreserved characters. 256 is a multiple of 64, so every character is equally likely.
const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Cryptographically random string made of URL-safe characters. */
export function randomString(length: number, cryptoSource: Crypto = globalThis.crypto): string {
  if (!Number.isInteger(length) || length < 1) {
    throw new RangeError('length must be a positive integer');
  }
  const bytes = new Uint8Array(length);
  cryptoSource.getRandomValues(bytes);
  return Array.from(bytes, (byte) => CHARSET[byte % CHARSET.length]).join('');
}

/** A code verifier must be 43 to 128 characters long. */
export function createCodeVerifier(cryptoSource: Crypto = globalThis.crypto): string {
  return randomString(64, cryptoSource);
}

export function base64UrlEncode(buffer: ArrayBuffer): string {
  let binary = '';
  for (const byte of new Uint8Array(buffer)) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** S256 code challenge: base64url(sha256(verifier)). */
export async function createCodeChallenge(
  verifier: string,
  subtle: SubtleCrypto = globalThis.crypto.subtle,
): Promise<string> {
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64UrlEncode(digest);
}
