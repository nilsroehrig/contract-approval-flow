import { describe, expect, it } from 'vitest';

import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createSendContractToCustomerUseCase } from './send-contract-to-customer';
import {
	createContract,
	createContractDelivery,
	createContractStore,
	salesperson,
	supervisor
} from './test-support';

describe('sendContractToCustomer', () => {
	it('sends an existing contract to its customer', async () => {
		const contract = createContract();
		const contracts = createContractStore([contract]);
		const contractDelivery = createContractDelivery();
		const sendContractToCustomer = createSendContractToCustomerUseCase({
			contracts,
			contractDelivery
		});

		await sendContractToCustomer({ sender: supervisor, contractId: contract.id });

		expect(contractDelivery.delivered).toEqual([contract]);
	});

	it('rejects sending by salespeople', async () => {
		const contract = createContract();
		const contractDelivery = createContractDelivery();
		const sendContractToCustomer = createSendContractToCustomerUseCase({
			contracts: createContractStore([contract]),
			contractDelivery
		});

		await expect(
			sendContractToCustomer({ sender: salesperson, contractId: contract.id })
		).rejects.toBeInstanceOf(UnauthorizedAccessError);
		expect(contractDelivery.delivered).toEqual([]);
	});

	it('rejects missing contracts', async () => {
		const sendContractToCustomer = createSendContractToCustomerUseCase({
			contracts: createContractStore(),
			contractDelivery: createContractDelivery()
		});

		await expect(
			sendContractToCustomer({ sender: supervisor, contractId: 'missing' })
		).rejects.toBeInstanceOf(ResourceNotFoundError);
	});
});
