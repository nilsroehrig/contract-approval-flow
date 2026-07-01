import type { Contract } from '../../domain/contract';

export type PortForDeliveringContractsToCustomers = {
	deliver(contract: Contract): Promise<void>;
};
