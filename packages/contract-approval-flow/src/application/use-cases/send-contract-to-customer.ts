import { isSalesSupervisor } from '../domain/employee';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForSendingContractsToCustomers } from '../ports/in/send-contract-to-customer';
import type { PortForManagingContracts } from '../ports/out/manage-contracts';
import type { PortForDeliveringContractsToCustomers } from '../ports/out/send-contracts-to-customers';

type SendContractToCustomerDependencies = {
	contracts: PortForManagingContracts;
	contractDelivery: PortForDeliveringContractsToCustomers;
};

export function createSendContractToCustomerUseCase(
	dependencies: SendContractToCustomerDependencies
): PortForSendingContractsToCustomers {
	return async function sendContractToCustomer({ sender, contractId }) {
		if (!isSalesSupervisor(sender)) {
			throw new UnauthorizedAccessError('only_sales_supervisors_can_send_contracts');
		}

		const contract = await dependencies.contracts.findById(contractId);

		if (!contract) {
			throw new ResourceNotFoundError('contract_not_found', contractId);
		}

		await dependencies.contractDelivery.deliver(contract);
	};
}
