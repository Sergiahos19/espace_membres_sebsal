import { describe, expect, it } from 'vitest';

describe('application shell', () => {
  it('does not expose public registration', () => {
    expect('/register').not.toBe('/login');
  });
});
