import { applicationErrorBrand, ApplicationError } from './application-error';

const unauthorizedAccessErrorBrand = Symbol('unauthorizedAccessErrorBrand');

const unauthorizedAccessMessages = {
	only_salespeople_can_draft_contracts: 'Only salespeople can create contract drafts.',
	salesperson_does_not_serve_customer_segment:
		'Salespeople can only draft contracts for customers in their served segment.',
	only_salespeople_can_view_contract_drafts: 'Only salespeople can view contract drafts.',
	only_draft_authors_can_edit_contract_drafts: 'Only draft authors can edit contract drafts.',
	only_draft_authors_can_delete_contract_drafts: 'Only draft authors can delete contract drafts.',
	only_draft_authors_can_withdraw_contract_drafts:
		'Only draft authors can withdraw contract drafts.',
	only_draft_authors_can_submit_contract_drafts: 'Only draft authors can submit contract drafts.',
	only_sales_supervisors_can_provide_feedback:
		'Only sales supervisors can provide contract feedback.',
	only_draft_authors_can_rework_contract_drafts: 'Only draft authors can rework contract drafts.',
	only_sales_supervisors_can_approve_contract_drafts:
		'Only sales supervisors can approve contract drafts.',
	only_sales_supervisors_can_send_contracts:
		'Only sales supervisors can send contracts to customers.'
} as const;

export type UnauthorizedAccessErrorCode = keyof typeof unauthorizedAccessMessages;

export class UnauthorizedAccessError extends ApplicationError {
	constructor(code: UnauthorizedAccessErrorCode) {
		super(unauthorizedAccessMessages[code], code, unauthorizedAccessErrorBrand);
		this.name = 'UnauthorizedAccessError';
	}
}

export function isUnauthorizedAccessError(error: unknown): error is UnauthorizedAccessError {
	return (
		error instanceof ApplicationError &&
		error[applicationErrorBrand] === unauthorizedAccessErrorBrand
	);
}
