import type { Contract } from 'contract-approval-flow/domain';
import type { PortForDeliveringContractsToCustomers } from 'contract-approval-flow/ports/out';
import type { DiskEmailProvider } from './disk-email-provider';

type Dependencies = {
	recipient: string;
	emailProvider: DiskEmailProvider;
	renderPdf(contract: Contract): Buffer;
};

export function createEmailContractDeliveryAdapter(
	dependencies: Dependencies
): PortForDeliveringContractsToCustomers {
	return {
		async deliver(contract) {
			await dependencies.emailProvider.send({
				to: dependencies.recipient,
				from: 'bossmove@example.test',
				subject: `Your signed contract ${contract.id}`,
				text: `Hello ${contract.customer.name},\n\nplease find your signed contract attached.\n\nBossMove`,
				attachments: [
					{
						filename: `${contract.id}.pdf`,
						contentType: 'application/pdf',
						content: dependencies.renderPdf(contract)
					}
				]
			});
		}
	};
}
