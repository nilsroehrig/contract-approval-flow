import { mkdtemp, readFile, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { Contract } from 'contract-approval-flow/domain';
import { createDiskEmailProvider } from './disk-email-provider';
import { createEmailContractDeliveryAdapter } from './email-contract-delivery';
import { renderContractPdf } from './pdf-contract-renderer';

describe('createEmailContractDeliveryAdapter', () => {
	it('writes an eml file with a pdf attachment for the fixed demo recipient', async () => {
		const outboxDirectory = await mkdtemp(join(tmpdir(), 'bossmove-outbox-'));
		const contract: Contract = {
			id: 'contract-1',
			author: {
				id: 'maya-seller',
				name: 'Maya Schneider',
				role: 'salesperson',
				servedSegment: { id: 'enterprise', name: 'Enterprise' }
			},
			approver: {
				id: 'robin-manager',
				name: 'Robin Keller',
				role: 'sales supervisor'
			},
			customer: {
				id: 'customer-1',
				name: 'Acme GmbH',
				segment: { id: 'enterprise', name: 'Enterprise' }
			},
			details: { title: 'Enterprise Platform Agreement', value: '42000' }
		};

		try {
			const delivery = createEmailContractDeliveryAdapter({
				recipient: 'customer-demo@example.test',
				emailProvider: createDiskEmailProvider({ outboxDirectory }),
				renderPdf: renderContractPdf
			});

			await delivery.deliver(contract);

			const files = await readdir(outboxDirectory);
			expect(files).toHaveLength(1);
			expect(files[0]).toMatch(/contract-1.*\.eml$/);

			const eml = await readFile(join(outboxDirectory, files[0]!), 'utf8');
			expect(eml).toContain('To: customer-demo@example.test');
			expect(eml).toContain('Subject: Your signed contract contract-1');
			expect(eml).toContain('Content-Type: application/pdf; name="contract-1.pdf"');
			expect(eml).toContain('Content-Transfer-Encoding: base64');
			expect(eml).toContain('Acme GmbH');
		} finally {
			await rm(outboxDirectory, { recursive: true, force: true });
		}
	});
});
