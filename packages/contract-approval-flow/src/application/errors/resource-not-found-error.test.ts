import { describe, expect, it } from 'vitest';

import { ApplicationError } from './application-error';
import { isResourceNotFoundError, ResourceNotFoundError } from './resource-not-found-error';

describe('ResourceNotFoundError', () => {
	it('creates errors from constrained codes', () => {
		const error = new ResourceNotFoundError('contract_draft_not_found', 'draft-1');

		expect(error).toBeInstanceOf(ApplicationError);
		expect(error.code).toBe('contract_draft_not_found');
		expect(error.message).toBe('Contract draft not found.');
		expect(error.resourceId).toBe('draft-1');
		expect(isResourceNotFoundError(error)).toBe(true);
	});

	it('does not identify plain errors', () => {
		expect(isResourceNotFoundError(new Error('Nope'))).toBe(false);
	});
});
