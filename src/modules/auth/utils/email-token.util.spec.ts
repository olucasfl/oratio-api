import { emailTokenCandidates, hashEmailToken } from './email-token.util';

describe('email token util', () => {
  it('hashes with a prefix and never returns the token itself', () => {
    const hashed = hashEmailToken('abc');
    expect(hashed).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(hashed).not.toContain('abc');
  });

  it('accepts both the hash and the legacy plaintext value of a link token', () => {
    expect(emailTokenCandidates('abc')).toEqual([hashEmailToken('abc'), 'abc']);
  });

  it('never matches a leaked stored hash against itself', () => {
    const stored = hashEmailToken('abc');
    expect(emailTokenCandidates(stored)).not.toContain(stored);
  });
});
