import { applicationErrorBrand, ApplicationError } from './application-error';
import type { ContractDraftStatus } from '../domain/contract-draft';

const invalidContractDraftStateErrorBrand = Symbol('invalidContractDraftStateErrorBrand');

const invalidContractDraftStateMessages = {
	contract_draft_cannot_be_submitted: 'Contract draft cannot be submitted in its current state.',
	contract_draft_cannot_receive_feedback:
		'Contract draft cannot receive feedback in its current state.',
	contract_draft_cannot_be_edited: 'Contract draft cannot be edited in its current state.',
	contract_draft_cannot_be_deleted: 'Contract draft cannot be deleted in its current state.',
	contract_draft_cannot_be_withdrawn: 'Contract draft cannot be withdrawn in its current state.',
	contract_draft_cannot_be_reworked: 'Contract draft cannot be reworked in its current state.',
	contract_draft_cannot_be_approved: 'Contract draft cannot be approved in its current state.'
} as const;

export type InvalidContractDraftStateErrorCode = keyof typeof invalidContractDraftStateMessages;

export class InvalidContractDraftStateError extends ApplicationError {
	constructor(
		code: InvalidContractDraftStateErrorCode,
		public readonly currentState: ContractDraftStatus
	) {
		super(invalidContractDraftStateMessages[code], code, invalidContractDraftStateErrorBrand);
		this.name = 'InvalidContractDraftStateError';
	}
}

export function isInvalidContractDraftStateError(
	error: unknown
): error is InvalidContractDraftStateError {
	return (
		error instanceof ApplicationError &&
		error[applicationErrorBrand] === invalidContractDraftStateErrorBrand
	);
}
