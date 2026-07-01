import { describe, expect, it } from 'vitest';
import { parseStructuredContractDetails, replaceContractTitle } from './contract-details';

describe('parseStructuredContractDetails', () => {
	it('accepts title first followed by contract structure entries', () => {
		expect(
			parseStructuredContractDetails(
				JSON.stringify({
					title: { type: 'title', text: 'Framework agreement 2026', extra: true },
					'section-1': { type: 'section', name: 'General terms', text: 'Shared rules' },
					'clause-a': {
						type: 'clause',
						name: 'Invoices',
						text: 'Invoices are sent electronically.'
					}
				})
			)
		).toEqual({
			title: { type: 'title', text: 'Framework agreement 2026' },
			'section-1': { type: 'section', name: 'General terms', text: 'Shared rules' },
			'clause-a': { type: 'clause', name: 'Invoices', text: 'Invoices are sent electronically.' }
		});
	});

	it('rejects malformed or incorrectly ordered details', () => {
		expect(parseStructuredContractDetails('not json')).toBeUndefined();
		expect(parseStructuredContractDetails('null')).toBeUndefined();
		expect(parseStructuredContractDetails('[]')).toBeUndefined();
		expect(
			parseStructuredContractDetails(
				JSON.stringify({
					'section-1': { type: 'section', text: 'General terms' },
					title: { type: 'title', text: 'Framework agreement 2026' }
				})
			)
		).toBeUndefined();
		expect(
			parseStructuredContractDetails(
				JSON.stringify({ title: { type: 'section', text: 'Framework agreement 2026' } })
			)
		).toBeUndefined();
		expect(
			parseStructuredContractDetails(
				JSON.stringify({ title: { type: 'title', text: 'Framework agreement 2026' }, x: 'bad' })
			)
		).toBeUndefined();
		expect(
			parseStructuredContractDetails(JSON.stringify({ title: { type: 'title', text: '   ' } }))
		).toBeUndefined();
		expect(
			parseStructuredContractDetails(
				JSON.stringify({
					title: { type: 'title', text: 'Framework agreement 2026' },
					'subsection-1': { type: 'subsection', name: 'Payment', text: 'Payment is due.' }
				})
			)
		).toBeUndefined();
	});

	it('replaces only the title in structured details', () => {
		expect(
			replaceContractTitle(
				{
					title: { type: 'title', text: 'Old title' },
					'section-1': { type: 'section', name: 'General terms', text: 'Shared rules' },
					'clause-a': {
						type: 'clause',
						name: 'Invoices',
						text: 'Invoices are sent electronically.'
					}
				},
				'Updated framework agreement'
			)
		).toEqual({
			title: { type: 'title', text: 'Updated framework agreement' },
			'section-1': { type: 'section', name: 'General terms', text: 'Shared rules' },
			'clause-a': { type: 'clause', name: 'Invoices', text: 'Invoices are sent electronically.' }
		});
	});

	it('converts legacy title-only details when replacing the title', () => {
		expect(replaceContractTitle({ title: 'Old title' }, 'Updated framework agreement')).toEqual({
			title: { type: 'title', text: 'Updated framework agreement' }
		});
	});

	it('preserves legacy section, subsection, and clause details when replacing the title', () => {
		expect(
			replaceContractTitle(
				{
					title: { type: 'title', text: 'Old title' },
					'section-1': { type: 'section', text: 'Shared rules' },
					'subsection-1': { type: 'subsection', text: 'Payment is due in 30 days.' },
					'clause-a': { type: 'clause', text: 'Invoices are sent electronically.' }
				},
				'Updated framework agreement'
			)
		).toEqual({
			title: { type: 'title', text: 'Updated framework agreement' },
			'section-1': { type: 'section', text: 'Shared rules' },
			'subsection-1': { type: 'subsection', text: 'Payment is due in 30 days.' },
			'clause-a': { type: 'clause', text: 'Invoices are sent electronically.' }
		});
	});
});
