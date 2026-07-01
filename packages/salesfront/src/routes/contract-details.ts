import type { ContractDetails } from 'contract-approval-flow/domain';

const allowedDetailTypes = new Set(['title', 'section', 'clause']);

type StructuredContractDetail = {
	type: 'title' | 'section' | 'clause';
	name?: string;
	text: string;
};

export function parseStructuredContractDetails(detailsJson: string): ContractDetails | undefined {
	let parsed: unknown;

	try {
		parsed = JSON.parse(detailsJson);
	} catch {
		return undefined;
	}

	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
		return undefined;
	}

	const details = parsed as Record<string, unknown>;
	const normalizedDetails: Record<string, StructuredContractDetail> = {};
	const keys = Object.keys(details);

	if (keys[0] !== 'title') {
		return undefined;
	}

	for (const [key, value] of Object.entries(details)) {
		if (!value || typeof value !== 'object' || Array.isArray(value)) {
			return undefined;
		}

		const detail = value as Record<string, unknown>;
		if (typeof detail.type !== 'string' || !allowedDetailTypes.has(detail.type)) {
			return undefined;
		}

		if (key === 'title' && detail.type !== 'title') {
			return undefined;
		}

		if (key !== 'title' && detail.type === 'title') {
			return undefined;
		}

		if (typeof detail.text !== 'string') {
			return undefined;
		}

		if (key === 'title' && !detail.text.trim()) {
			return undefined;
		}

		if (
			(detail.type === 'section' || detail.type === 'clause') &&
			typeof detail.name !== 'string'
		) {
			return undefined;
		}

		const normalizedDetail: StructuredContractDetail = {
			type: detail.type as StructuredContractDetail['type'],
			text: detail.text
		};

		if (detail.type === 'section' || detail.type === 'clause') {
			normalizedDetail.name = detail.name as string;
		}

		normalizedDetails[key] = normalizedDetail;
	}

	return normalizedDetails;
}

export function replaceContractTitle(details: ContractDetails, title: string): ContractDetails {
	return {
		title: { type: 'title', text: title },
		...Object.fromEntries(Object.entries(details).filter(([key]) => key !== 'title'))
	};
}
