import { base64UrlEncode, createCodeChallenge, createCodeVerifier, randomString } from './pkce';

describe('pkce', () => {
  it('matches the S256 example from RFC 7636 appendix B', async () => {
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    await expect(createCodeChallenge(verifier)).resolves.toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });

  it('creates verifiers of a valid length with only unreserved characters', () => {
    const verifier = createCodeVerifier();
    expect(verifier).toHaveLength(64);
    expect(verifier).toMatch(/^[A-Za-z0-9\-_]+$/);
  });

  it('creates a different random string each time', () => {
    expect(randomString(32)).not.toBe(randomString(32));
  });

  it('rejects invalid lengths', () => {
    expect(() => randomString(0)).toThrow(RangeError);
  });

  it('encodes base64url without padding', () => {
    const bytes = new Uint8Array([251, 255, 254]).buffer;
    expect(base64UrlEncode(bytes)).toBe('-__-');
  });
});
