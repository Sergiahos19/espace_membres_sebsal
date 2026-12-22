import { describe, expect, it, vi } from 'vitest';
import { ContractsService } from './contracts.service.js';

describe('ContractsService', () => {
  it('uses the authenticated signer instead of a user id supplied in the request body', async () => {
    const createSignature = vi.fn().mockResolvedValue({ id: 'signature-1' });
    const transaction = {
      contractSignature: { create: createSignature },
      user: { update: vi.fn().mockResolvedValue({}) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    const prisma = {
      contractVersion: { findUnique: vi.fn().mockResolvedValue({ contractId: 'contract-1' }) },
      contract: { findFirst: vi.fn().mockResolvedValue({ id: 'contract-1', versions: [{ id: 'version-1' }] }) },
      user: { findUnique: vi.fn().mockResolvedValue({ contractRequired: true }) },
      $transaction: vi.fn((callback: (tx: typeof transaction) => unknown) => callback(transaction)),
    };
    const service = new ContractsService(prisma as never);

    await service.sign('authenticated-user', {
      contractId: 'contract-1',
      contractVersionId: 'version-1',
      method: 'CANVAS',
      signatureImageUrl: 'data:image/png;base64,signature',
      consent: true,
      userId: 'forged-user',
    } as never);

    expect(createSignature).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: 'authenticated-user' }),
    });
    expect(transaction.user.update).toHaveBeenCalledWith({
      where: { id: 'authenticated-user' },
      data: { contractRequired: false },
    });
  });
});
