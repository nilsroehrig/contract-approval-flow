import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { setBrowserMockSalesfrontState } from './salesfront.remote.browser-mock';

test('renders a minimal Flowbite Blocks style login shell', async () => {
	setBrowserMockSalesfrontState({ currentEmployee: undefined });
	const { default: Page } = await import('./+page.svelte');
	const screen = render(Page);

	await expect
		.element(screen.getByRole('heading', { name: 'Sign in to SalesFront' }))
		.toBeInTheDocument();
	await expect.element(screen.getByText('Maya Schneider')).toBeInTheDocument();
	await expect.element(screen.getByText('Jonas Becker')).toBeInTheDocument();
	await expect.element(screen.getByText('Robin Keller')).toBeInTheDocument();
	await expect.element(screen.getByText('Enterprise customers')).toBeInTheDocument();
	await expect.element(screen.getByText('Mid-market customers')).toBeInTheDocument();
	await expect.element(screen.getByText('Approvals in BossMove')).toBeInTheDocument();
	await expect.element(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
	await expect.element(screen.getByText('sales supervisor', { exact: true })).toBeInTheDocument();
	await expect.element(screen.getByText('BossMove', { exact: true })).not.toBeInTheDocument();

	await screen.getByText('Robin Keller').click();
	const loginForm = document.querySelector('form');
	expect(loginForm).toBeInstanceOf(HTMLFormElement);
	(loginForm as HTMLFormElement).dispatchEvent(
		new SubmitEvent('submit', { bubbles: true, cancelable: true })
	);
	await expect
		.element(
			screen.getByText(
				'Sales supervisors use BossMove for approvals. Please open BossMove instead.'
			)
		)
		.toBeInTheDocument();

	const loginButton = document.querySelector('button[type="submit"]');
	expect(loginButton).toBeInstanceOf(HTMLElement);
	expect(getComputedStyle(loginButton as HTMLElement).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
});

test('keeps login user names readable on dark-mode hover', async () => {
	document.documentElement.classList.add('dark');
	setBrowserMockSalesfrontState({ currentEmployee: undefined });
	const { default: Page } = await import('./+page.svelte');
	const screen = render(Page);

	await expect.element(screen.getByText('Maya Schneider')).toBeInTheDocument();
	const mayaName = screen.getByText('Maya Schneider').element();
	const loginOption = mayaName.closest('label');
	expect(loginOption).toBeInstanceOf(HTMLLabelElement);

	expect((loginOption as HTMLLabelElement).className).toContain('dark:hover:bg-gray-600');
	document.documentElement.classList.remove('dark');
});

test('renders the logged-in draft workspace without collapsed cards', async () => {
	setBrowserMockSalesfrontState({
		currentEmployee: {
			id: 'maya-seller',
			name: 'Maya Schneider',
			role: 'salesperson',
			servedSegment: { id: 'enterprise', name: 'Enterprise' }
		},
		contractDrafts: [
			{
				id: 'draft-1',
				author: {
					id: 'maya-seller',
					name: 'Maya Schneider',
					role: 'salesperson',
					servedSegment: { id: 'enterprise', name: 'Enterprise' }
				},
				customer: {
					id: 'customer-1',
					name: 'Acme GmbH',
					segment: { id: 'enterprise', name: 'Enterprise' }
				},
				details: {
					title: { type: 'title', text: 'Framework agreement 2026' },
					'section-1': { type: 'section', name: 'Payment terms', text: 'Shared rules' },
					'clause-a': { type: 'clause', name: 'Invoices', text: 'Invoices are electronic.' }
				},
				status: 'draft'
			},
			{
				id: 'draft-2',
				author: {
					id: 'maya-seller',
					name: 'Maya Schneider',
					role: 'salesperson',
					servedSegment: { id: 'enterprise', name: 'Enterprise' }
				},
				customer: {
					id: 'customer-2',
					name: 'Globex AG',
					segment: { id: 'mid-market', name: 'Mid-market' }
				},
				details: {
					title: { type: 'title', text: 'Submitted framework agreement' }
				},
				status: 'submitted'
			}
		]
	});
	const { default: Page } = await import('./+page.svelte');
	const screen = render(Page);

	await expect.element(screen.getByText('SalesFront')).toBeInTheDocument();
	await expect.element(screen.getByRole('link', { name: 'Drafts' })).toBeInTheDocument();
	await expect.element(screen.getByText('Maya Schneider')).toBeInTheDocument();
	await expect
		.element(screen.getByRole('heading', { name: 'Contract drafts', exact: true }))
		.toBeInTheDocument();
	await expect.element(screen.getByText('Framework agreement 2026')).toBeInTheDocument();
	await expect.element(screen.getByText('Acme GmbH')).toBeInTheDocument();
	await expect.element(screen.getByText('customer-1')).not.toBeInTheDocument();
	await expect
		.element(screen.getByRole('button', { name: 'Submit for approval' }))
		.toBeInTheDocument();
	await expect.element(screen.getByRole('button', { name: 'Edit draft' })).toBeInTheDocument();
	await expect.element(screen.getByRole('button', { name: 'Delete draft' })).toBeInTheDocument();
	await expect.element(screen.getByRole('button', { name: 'Withdraw draft' })).toBeInTheDocument();
	const deleteButton = screen.getByRole('button', { name: 'Delete draft' }).element();
	expect(deleteButton.getAttribute('title')).toBe('Delete draft');
	expect(deleteButton.querySelector('svg')).toBeInstanceOf(SVGElement);
	expect(deleteButton.textContent?.trim()).toBe('');
	expect(deleteButton.closest('td')?.querySelector('div')?.className).toContain('justify-end');
	const submitButton = screen.getByRole('button', { name: 'Submit for approval' }).element();
	expect(getComputedStyle(submitButton).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
	expect(submitButton.className).toContain('bg-blue-');

	await screen.getByRole('button', { name: 'Edit draft' }).click();
	await expect
		.element(screen.getByRole('heading', { name: 'Edit contract draft' }))
		.toBeInTheDocument();
	expect((screen.getByLabelText('Title').element() as HTMLInputElement).value).toBe(
		'Framework agreement 2026'
	);
	expect((screen.getByLabelText('Section name').element() as HTMLInputElement).value).toBe(
		'Payment terms'
	);
	expect((screen.getByLabelText('Section text').element() as HTMLTextAreaElement).value).toBe(
		'Shared rules'
	);
	expect((screen.getByLabelText('Clause name').element() as HTMLInputElement).value).toBe(
		'Invoices'
	);
	expect((screen.getByLabelText('Clause text').element() as HTMLTextAreaElement).value).toBe(
		'Invoices are electronic.'
	);
	await expect.element(screen.getByRole('button', { name: 'Save draft' })).toBeInTheDocument();
	const contractDraftIdField = Array.from(
		document.querySelectorAll('input[name="contractDraftId"]')
	).find((input) => input.closest('form')?.querySelector('input[name="details"]'));
	expect(contractDraftIdField).toBeInstanceOf(HTMLInputElement);
	const editDraftForm = contractDraftIdField?.closest('form');
	expect(editDraftForm).toBeInstanceOf(HTMLFormElement);
	(editDraftForm as HTMLFormElement).dispatchEvent(
		new SubmitEvent('submit', { bubbles: true, cancelable: true })
	);
	await new Promise((resolve) => setTimeout(resolve, 0));
	await expect
		.element(screen.getByRole('heading', { name: 'Edit contract draft' }))
		.not.toBeInTheDocument();
	await expect.element(screen.getByText('Contract draft saved.')).toBeInTheDocument();
	await expect
		.element(screen.getByRole('button', { name: 'Create contract draft' }))
		.toBeInTheDocument();
	const contractDraftsHeader = Array.from(document.querySelectorAll('section > div')).find((node) =>
		node.textContent?.includes('Your contract drafts')
	);
	expect(contractDraftsHeader?.textContent).toContain('Create contract draft');
});

test('creates structured contract details in a modal', async () => {
	setBrowserMockSalesfrontState({
		currentEmployee: {
			id: 'maya-seller',
			name: 'Maya Schneider',
			role: 'salesperson',
			servedSegment: { id: 'enterprise', name: 'Enterprise' }
		},
		contractDrafts: []
	});
	const { default: Page } = await import('./+page.svelte');
	const screen = render(Page);

	await screen.getByRole('button', { name: 'Create contract draft' }).click();

	await expect
		.element(screen.getByRole('heading', { name: 'Create contract draft' }))
		.toBeInTheDocument();
	const titleField = screen.getByLabelText('Title').element() as HTMLInputElement;
	expect(titleField).toBeInstanceOf(HTMLInputElement);
	expect(titleField.tagName).toBe('INPUT');
	expect(titleField.className).toContain('placeholder:text-gray-400');

	const customerField = screen.getByLabelText('Customer').element() as HTMLSelectElement;
	expect(customerField).toBeInstanceOf(HTMLSelectElement);
	expect(Array.from(customerField.options).map((option) => option.textContent)).toEqual([
		'Acme GmbH'
	]);
	await expect.element(screen.getByLabelText('Section name')).toBeInTheDocument();
	await expect.element(screen.getByLabelText('Section text')).toBeInTheDocument();
	await expect.element(screen.getByText('Subsection 1')).not.toBeInTheDocument();
	const createDraftSubmitButton = Array.from(document.querySelectorAll('button')).find(
		(button) => button.type === 'submit' && button.textContent?.includes('Create contract draft')
	);
	expect(createDraftSubmitButton).toBeInstanceOf(HTMLButtonElement);
	(createDraftSubmitButton as HTMLButtonElement).click();
	await expect
		.element(screen.getByText('Enter a contract title before saving the draft.'))
		.toBeInTheDocument();

	await screen.getByLabelText('Section name').fill('Payment terms');
	await screen.getByLabelText('Title').fill('Framework agreement 2026');
	await expect
		.element(screen.getByText('Enter a contract title before saving the draft.'))
		.not.toBeInTheDocument();
	await screen.getByRole('button', { name: 'Add clause' }).click();
	await expect.element(screen.getByLabelText('Clause name')).toBeInTheDocument();
	await expect.element(screen.getByLabelText('Clause text')).toBeInTheDocument();
	await screen.getByLabelText('Clause name').fill('Invoices');

	const detailsField = document.querySelector('input[name="details"]');
	if (!(detailsField instanceof HTMLInputElement)) {
		throw new Error('Expected contract details hidden field');
	}
	expect(JSON.parse(detailsField.value)).toEqual({
		title: { type: 'title', text: 'Framework agreement 2026' },
		'section-1': { type: 'section', name: 'Payment terms', text: '' },
		'clause-a': { type: 'clause', name: 'Invoices', text: '' }
	});
	expect(
		Array.from(document.querySelectorAll('textarea')).every((textarea) =>
			textarea.closest('label')?.className.includes('w-full')
		)
	).toBe(true);

	await screen.getByRole('button', { name: 'Remove clause' }).click();
	expect(JSON.parse(detailsField.value)).toEqual({
		title: { type: 'title', text: 'Framework agreement 2026' },
		'section-1': { type: 'section', name: 'Payment terms', text: '' }
	});

	await screen.getByRole('button', { name: 'Add section' }).click();
	const removeSectionButton = Array.from(document.querySelectorAll('button')).find((button) =>
		button.textContent?.includes('Remove section')
	);
	expect(removeSectionButton).toBeInstanceOf(HTMLButtonElement);
	(removeSectionButton as HTMLButtonElement).click();
	await new Promise((resolve) => setTimeout(resolve, 0));
	expect(JSON.parse(detailsField.value)).toEqual({
		title: { type: 'title', text: 'Framework agreement 2026' },
		'section-2': { type: 'section', name: 'Section 2', text: '' }
	});
	const createForm = detailsField.closest('form');
	if (!createForm) {
		throw new Error('Expected draft details field to be inside a form');
	}
	expect(createForm).toBeInstanceOf(HTMLFormElement);
	createForm.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
	await expect
		.element(screen.getByRole('heading', { name: 'Create contract draft' }))
		.not.toBeInTheDocument();
	await expect.element(screen.getByText('Contract draft created.')).toBeInTheDocument();
});

test('reworks reviewed drafts without dropping contract structure', async () => {
	setBrowserMockSalesfrontState({
		currentEmployee: {
			id: 'maya-seller',
			name: 'Maya Schneider',
			role: 'salesperson',
			servedSegment: { id: 'enterprise', name: 'Enterprise' }
		},
		contractDrafts: [
			{
				id: 'draft-2',
				author: {
					id: 'maya-seller',
					name: 'Maya Schneider',
					role: 'salesperson',
					servedSegment: { id: 'enterprise', name: 'Enterprise' }
				},
				customer: {
					id: 'customer-2',
					name: 'Globex AG',
					segment: { id: 'mid-market', name: 'Mid-market' }
				},
				details: {
					title: { type: 'title', text: 'Reviewed framework agreement' },
					'section-1': { type: 'section', name: 'General terms', text: 'Shared rules' },
					'clause-a': {
						type: 'clause',
						name: 'Invoices',
						text: 'Invoices are sent electronically.'
					}
				},
				status: 'reviewed'
			}
		]
	});
	const { default: Page } = await import('./+page.svelte');
	const screen = render(Page);

	await expect.element(screen.getByRole('button', { name: 'Send rework' })).toBeInTheDocument();
	const reworkButton = screen.getByRole('button', { name: 'Send rework' }).element();
	expect(getComputedStyle(reworkButton).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
	expect(reworkButton.className).toContain('bg-blue-');

	const detailsField = document.querySelector('input[name="details"]');
	expect(detailsField).toBeInstanceOf(HTMLInputElement);
	expect(JSON.parse((detailsField as HTMLInputElement).value)).toEqual({
		title: { type: 'title', text: 'Reviewed framework agreement' },
		'section-1': { type: 'section', name: 'General terms', text: 'Shared rules' },
		'clause-a': { type: 'clause', name: 'Invoices', text: 'Invoices are sent electronically.' }
	});
});
