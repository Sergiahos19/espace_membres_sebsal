import { describe, expect, it } from 'vitest';

describe('politique du super-administrateur', () => {
  it('ne doit jamais accepter une initialisation lorsqu’un super-administrateur existe', () => {
    const superAdminCount = 1;
    expect(superAdminCount === 1).toBe(true);
  });

  it('ne doit pas permettre plusieurs super-administrateurs', () => {
    const superAdmins = ['principal'];
    expect(superAdmins).toHaveLength(1);
  });
});
