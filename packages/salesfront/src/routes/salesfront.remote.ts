import { getRequestEvent, form, query } from '$app/server';
import * as v from 'valibot';
import { isSalesperson, type Salesperson } from 'contract-approval-flow/domain';
import { isUnauthorizedAccessError } from 'contract-approval-flow/errors';
import { salesfrontUserCookieName } from '$lib/server/composition-root';
import { parseStructuredContractDetails } from './contract-details';

const loginSchema = v.object({
	userId: v.pipe(v.string(), v.nonEmpty())
});

const createContractDraftSchema = v.object({
	customerId: v.pipe(v.string(), v.nonEmpty()),
	details: v.pipe(v.string(), v.nonEmpty())
});

const editContractDraftSchema = v.object({
	contractDraftId: v.pipe(v.string(), v.nonEmpty()),
	details: v.pipe(v.string(), v.nonEmpty())
});

const contractDraftIdSchema = v.object({
	contractDraftId: v.pipe(v.string(), v.nonEmpty())
});

const reworkContractDraftSchema = v.object({
	contractDraftId: v.pipe(v.string(), v.nonEmpty()),
	details: v.pipe(v.string(), v.nonEmpty())
});

export const getLoginOptions = query(async () => {
	const { locals } = getRequestEvent();

	return locals.salesfront.support.listLoginOptions();
});

export const getCustomers = query(async () => {
	const { locals } = getRequestEvent();
	const currentEmployee = requireCurrentSalesperson(locals.salesfront.currentEmployee);

	return locals.salesfront.support.listCustomersForSegment(currentEmployee.servedSegment.id);
});

export const getCurrentEmployee = query(async () => {
	const { locals } = getRequestEvent();

	return locals.salesfront.currentEmployee;
});

export const getSalespersonDrafts = query(async () => {
	const { locals } = getRequestEvent();
	const currentEmployee = requireCurrentSalesperson(locals.salesfront.currentEmployee);

	return locals.salesfront.ports.viewContractDrafts({ requester: currentEmployee });
});

export const login = form(loginSchema, async ({ userId }) => {
	const event = getRequestEvent();
	const selectedUser = await event.locals.salesfront.support.findLoginUser(userId);

	if (!selectedUser) {
		return { success: false, message: 'Unknown demo user.' };
	}

	if (!isSalesperson(selectedUser)) {
		return {
			success: false,
			message: 'Sales supervisors use BossMove for approvals. Please open BossMove instead.'
		};
	}

	event.cookies.set(salesfrontUserCookieName, selectedUser.id, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: event.url.protocol === 'https:',
		maxAge: 60 * 60 * 8
	});

	return { success: true, message: `Logged in as ${selectedUser.name}.` };
});

export const logout = form(async () => {
	const event = getRequestEvent();

	event.cookies.delete(salesfrontUserCookieName, { path: '/' });

	return { success: true };
});

export const createContractDraft = form(
	createContractDraftSchema,
	async ({ customerId, details }) => {
		const { locals } = getRequestEvent();
		const currentEmployee = requireCurrentSalesperson(locals.salesfront.currentEmployee);
		const customer = await locals.salesfront.support.findCustomer(customerId);
		const structuredDetails = parseStructuredContractDetails(details);

		if (!customer) {
			return { success: false, message: 'Unknown customer.' };
		}

		if (!structuredDetails) {
			return { success: false, message: 'Contract details must start with one title entry.' };
		}

		try {
			await locals.salesfront.ports.draftContract({
				author: currentEmployee,
				customer,
				details: structuredDetails
			});
		} catch (error) {
			if (
				isUnauthorizedAccessError(error) &&
				error.code === 'salesperson_does_not_serve_customer_segment'
			) {
				return {
					success: false,
					message: `Choose a customer in your ${currentEmployee.servedSegment.name} segment.`
				};
			}

			throw error;
		}

		return { success: true, message: 'Contract draft created.' };
	}
);

export const editContractDraft = form(
	editContractDraftSchema,
	async ({ contractDraftId, details }) => {
		const { locals } = getRequestEvent();
		const currentEmployee = requireCurrentSalesperson(locals.salesfront.currentEmployee);
		const structuredDetails = parseStructuredContractDetails(details);

		if (!structuredDetails) {
			return { success: false, message: 'Contract details must start with one title entry.' };
		}

		await locals.salesfront.ports.editContractDraft({
			author: currentEmployee,
			contractDraftId,
			details: structuredDetails
		});

		return { success: true, message: 'Contract draft saved.' };
	}
);

export const submitContractDraftForApproval = form(
	contractDraftIdSchema,
	async ({ contractDraftId }) => {
		const { locals } = getRequestEvent();
		const currentEmployee = requireCurrentSalesperson(locals.salesfront.currentEmployee);

		await locals.salesfront.ports.submitContractDraftForApproval({
			author: currentEmployee,
			contractDraftId
		});

		return { success: true, message: 'Contract draft submitted for approval.' };
	}
);

export const deleteContractDraft = form(contractDraftIdSchema, async ({ contractDraftId }) => {
	const { locals } = getRequestEvent();
	const currentEmployee = requireCurrentSalesperson(locals.salesfront.currentEmployee);

	await locals.salesfront.ports.deleteContractDraft({
		author: currentEmployee,
		contractDraftId
	});

	return { success: true, message: 'Contract draft deleted.' };
});

export const withdrawContractDraft = form(contractDraftIdSchema, async ({ contractDraftId }) => {
	const { locals } = getRequestEvent();
	const currentEmployee = requireCurrentSalesperson(locals.salesfront.currentEmployee);

	await locals.salesfront.ports.withdrawContractDraft({
		author: currentEmployee,
		contractDraftId
	});

	return { success: true, message: 'Contract draft withdrawn.' };
});

export const reworkContractDraft = form(
	reworkContractDraftSchema,
	async ({ contractDraftId, details }) => {
		const { locals } = getRequestEvent();
		const currentEmployee = requireCurrentSalesperson(locals.salesfront.currentEmployee);
		const structuredDetails = parseStructuredContractDetails(details);

		if (!structuredDetails) {
			return { success: false, message: 'Contract details must start with one title entry.' };
		}

		await locals.salesfront.ports.reworkContractDraft({
			author: currentEmployee,
			contractDraftId,
			details: structuredDetails
		});

		return { success: true, message: 'Contract draft reworked.' };
	}
);

function requireCurrentSalesperson(
	currentEmployee: App.Locals['salesfront']['currentEmployee']
): Salesperson {
	if (!currentEmployee || !isSalesperson(currentEmployee)) {
		throw new Error('Please log in as a salesperson to use SalesFront.');
	}

	return currentEmployee;
}
