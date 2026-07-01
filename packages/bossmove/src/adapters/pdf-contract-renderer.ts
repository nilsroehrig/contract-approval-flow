import type { Contract } from 'contract-approval-flow/domain';

export function renderContractPdf(contract: Contract): Buffer {
	const lines = [
		'Signed Contract',
		`Contract ID: ${contract.id}`,
		`Customer: ${contract.customer.name}`,
		`Segment: ${contract.customer.segment.name}`,
		`Author: ${contract.author.name}`,
		`Approver: ${contract.approver.name}`,
		`Details: ${JSON.stringify(contract.details)}`
	];
	const text = escapePdfText(lines.join('\n'));
	const content = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
	const objects = [
		'1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
		'2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
		'3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj',
		'4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
		`5 0 obj << /Length ${Buffer.byteLength(content)} >> stream\n${content}\nendstream endobj`
	];

	let pdf = '%PDF-1.4\n';
	const offsets = [0];
	for (const object of objects) {
		offsets.push(Buffer.byteLength(pdf));
		pdf += `${object}\n`;
	}
	const xrefOffset = Buffer.byteLength(pdf);
	pdf += `xref\n0 ${objects.length + 1}\n`;
	pdf += '0000000000 65535 f \n';
	for (const offset of offsets.slice(1)) {
		pdf += `${offset.toString().padStart(10, '0')} 00000 n \n`;
	}
	pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

	return Buffer.from(pdf, 'utf8');
}

function escapePdfText(value: string): string {
	return value.replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)');
}
