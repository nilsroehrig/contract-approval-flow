import { describe, expect, it } from 'vitest';

import { ApplicationError } from './application-error';
import {
	InvalidContractDraftStateError,
	isInvalidContractDraftStateError
} from './invalid-contract-draft-state-error';

describe('InvalidContractDraftStateError', () => {
	it('creates errors from constrained codes', () => {
		const error = new InvalidContractDraftStateError(
			'contract_draft_cannot_be_submitted',
			'reviewed'
		);

		expect(error).toBeInstanceOf(ApplicationError);
		expect(error.code).toBe('contract_draft_cannot_be_submitted');
		expect(error.message).toBe('Contract draft cannot be submitted in its current state.');
		expect(error.currentState).toBe('reviewed');
		expect(isInvalidContractDraftStateError(error)).toBe(true);
	});

	it('does not identify plain errors', () => {
		expect(isInvalidContractDraftStateError(new Error('Nope'))).toBe(false);
	});
});
