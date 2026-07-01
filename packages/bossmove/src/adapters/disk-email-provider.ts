import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export type EmailAttachment = {
	filename: string;
	contentType: string;
	content: Buffer;
};

export type EmailMessage = {
	to: string;
	from: string;
	subject: string;
	text: string;
	attachments: EmailAttachment[];
};

export type DiskEmailProvider = {
	send(message: EmailMessage): Promise<string>;
};

type Dependencies = {
	outboxDirectory: string;
};

export function createDiskEmailProvider(dependencies: Dependencies): DiskEmailProvider {
	return {
		async send(message) {
			await mkdir(dependencies.outboxDirectory, { recursive: true });
			const fileName = `${Date.now()}-${slugify(message.subject)}.eml`;
			const filePath = join(dependencies.outboxDirectory, fileName);
			await writeFile(filePath, buildEml(message), 'utf8');
			return filePath;
		}
	};
}

function buildEml(message: EmailMessage): string {
	const boundary = `bossmove-${Date.now()}`;
	const attachmentParts = message.attachments.map((attachment) => {
		return [
			`--${boundary}`,
			`Content-Type: ${attachment.contentType}; name="${attachment.filename}"`,
			`Content-Disposition: attachment; filename="${attachment.filename}"`,
			'Content-Transfer-Encoding: base64',
			'',
			attachment.content.toString('base64')
		].join('\r\n');
	});

	return [
		`To: ${message.to}`,
		`From: ${message.from}`,
		`Subject: ${message.subject}`,
		'MIME-Version: 1.0',
		`Content-Type: multipart/mixed; boundary="${boundary}"`,
		'',
		`--${boundary}`,
		'Content-Type: text/plain; charset="utf-8"',
		'',
		message.text,
		...attachmentParts,
		`--${boundary}--`,
		''
	].join('\r\n');
}

function slugify(value: string): string {
	return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
