import { applicationErrorBrand, ApplicationError } from './application-error';

const resourceNotFoundErrorBrand = Symbol('resourceNotFoundErrorBrand');

const resourceNotFoundMessages = {
	contract_draft_not_found: 'Contract draft not found.',
	contract_not_found: 'Contract not found.'
} as const;

export type ResourceNotFoundErrorCode = keyof typeof resourceNotFoundMessages;

export class ResourceNotFoundError extends ApplicationError {
	constructor(
		code: ResourceNotFoundErrorCode,
		public readonly resourceId: string
	) {
		super(resourceNotFoundMessages[code], code, resourceNotFoundErrorBrand);
		this.name = 'ResourceNotFoundError';
	}
}

export function isResourceNotFoundError(error: unknown): error is ResourceNotFoundError {
	return (
		error instanceof ApplicationError && error[applicationErrorBrand] === resourceNotFoundErrorBrand
	);
}
