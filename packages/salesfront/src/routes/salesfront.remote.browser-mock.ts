function createRemoteForm(
	fields: Record<string, { as: (type: string, value?: string) => Record<string, string> }>
) {
	return {
		method: 'POST',
		action: '/?/remote',
		fields
	};
}

type BrowserMockEmployee =
	| { id: string; name: string; role: 'salesperson'; servedSegment: { id: string; name: string } }
	| { id: string; name: string; role: 'sales supervisor' }
	| undefined;

let currentEmployee: BrowserMockEmployee;
let contractDrafts: Array<{
	id: string;
	author: {
		id: string;
		name: string;
		role: 'salesperson';
		servedSegment: { id: string; name: string };
	};
	customer: { id: string; name: string; segment: { id: string; name: string } };
	details: Record<string, unknown>;
	status: 'draft' | 'submitted' | 'reviewed' | 'reworked' | 'signed-off';
}> = [];

export function setBrowserMockSalesfrontState(state: {
	currentEmployee?: BrowserMockEmployee;
	contractDrafts?: typeof contractDrafts;
}) {
	currentEmployee = state.currentEmployee;
	contractDrafts = state.contractDrafts ?? [];
}

export const getCurrentEmployee = () => Promise.resolve(currentEmployee);

export const getLoginOptions = () =>
	Promise.resolve([
		{
			id: 'maya-seller',
			name: 'Maya Schneider',
			role: 'salesperson',
			servedSegment: { id: 'enterprise', name: 'Enterprise' }
		},
		{
			id: 'jonas-seller',
			name: 'Jonas Becker',
			role: 'salesperson',
			servedSegment: { id: 'mid-market', name: 'Mid-market' }
		},
		{
			id: 'robin-manager',
			name: 'Robin Keller',
			role: 'sales supervisor'
		}
	]);

export const getCustomers = () =>
	Promise.resolve(
		[
			{ id: 'customer-1', name: 'Acme GmbH', segment: { id: 'enterprise', name: 'Enterprise' } },
			{ id: 'customer-2', name: 'Globex AG', segment: { id: 'mid-market', name: 'Mid-market' } },
			{
				id: 'customer-3',
				name: 'Initech GmbH',
				segment: { id: 'public-sector', name: 'Public sector' }
			}
		].filter(
			(customer) =>
				currentEmployee?.role === 'salesperson' &&
				customer.segment.id === currentEmployee.servedSegment.id
		)
	);

export const getSalespersonDrafts = () => Promise.resolve(contractDrafts);

export const login = createRemoteForm({
	userId: {
		as: (type: string, value = '') => ({ type, value, name: 'userId' })
	}
});

export const logout = createRemoteForm({});

export const createContractDraft = createRemoteForm({
	customerId: { as: (type: string) => ({ type, name: 'customerId' }) },
	details: { as: (type: string, value = '') => ({ type, value, name: 'details' }) }
});

export const editContractDraft = createRemoteForm({
	contractDraftId: { as: (type: string, value = '') => ({ type, value, name: 'contractDraftId' }) },
	details: { as: (type: string, value = '') => ({ type, value, name: 'details' }) }
});

export const submitContractDraftForApproval = createRemoteForm({
	contractDraftId: { as: (type: string, value = '') => ({ type, value, name: 'contractDraftId' }) }
});

export const deleteContractDraft = createRemoteForm({
	contractDraftId: { as: (type: string, value = '') => ({ type, value, name: 'contractDraftId' }) }
});

export const withdrawContractDraft = createRemoteForm({
	contractDraftId: { as: (type: string, value = '') => ({ type, value, name: 'contractDraftId' }) }
});

export const reworkContractDraft = createRemoteForm({
	contractDraftId: { as: (type: string, value = '') => ({ type, value, name: 'contractDraftId' }) },
	details: { as: (type: string, value = '') => ({ type, value, name: 'details' }) }
});
