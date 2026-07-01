import { describe, expect, it } from 'vitest';

import { ApplicationError } from './application-error';
import { isUnauthorizedAccessError, UnauthorizedAccessError } from './unauthorized-access-error';

describe('UnauthorizedAccessError', () => {
	it('creates errors from constrained codes', () => {
		const error = new UnauthorizedAccessError('only_salespeople_can_draft_contracts');

		expect(error).toBeInstanceOf(ApplicationError);
		expect(error.code).toBe('only_salespeople_can_draft_contracts');
		expect(error.message).toBe('Only salespeople can create contract drafts.');
		expect(isUnauthorizedAccessError(error)).toBe(true);
	});

	it('does not identify plain errors', () => {
		expect(isUnauthorizedAccessError(new Error('Nope'))).toBe(false);
	});
});
