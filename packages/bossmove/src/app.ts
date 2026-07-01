import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import { asc, eq, inArray } from 'drizzle-orm';
import {
	isInvalidContractDraftStateError,
	isResourceNotFoundError,
	isUnauthorizedAccessError
} from 'contract-approval-flow/errors';
import { contractDrafts, contracts } from 'database/schema';
import type { BossMoveContainer, BossMoveCradle } from './composition-root';

const demoDrafts = {
	submitted: 'bossmove-demo-submitted',
	conflict: 'bossmove-demo-conflict',
	missing: 'bossmove-demo-missing'
};

const demoDraftIds = [demoDrafts.submitted, demoDrafts.conflict];

export function createBossMoveApp(container: BossMoveContainer) {
	const app = express();
	app.use(express.json());
	app.get('/', (_req, res) => {
		res.type('html').send(renderDashboard());
	});

	app.post('/demo/reset', (_req, res) => {
		const db = container.resolve('db');
		db.delete(contracts).run();
		db.delete(contractDrafts).where(inArray(contractDrafts.id, demoDraftIds)).run();
		db.insert(contractDrafts)
			.values([
				{
					id: demoDrafts.conflict,
					authorId: 'maya-seller',
					customerId: 'customer-1',
					details: { title: 'Enterprise Platform Agreement' },
					status: 'draft'
				},
				{
					id: demoDrafts.submitted,
					authorId: 'maya-seller',
					customerId: 'customer-1',
					details: { title: 'Enterprise Platform Agreement' },
					status: 'submitted'
				}
			])
			.run();

		res.json({ drafts: demoDrafts, contracts: [] });
	});

	app.get('/demo/state', (_req, res) => {
		const db = container.resolve('db');
		res.json({ contracts: db.select().from(contracts).all() });
	});

	/* This is a helper to make working with the demo console easier */
	app.get('/contract-drafts/pending-approval', (_req, res) => {
		const db = container.resolve('db');
		res.json({
			drafts: db
				.select()
				.from(contractDrafts)
				.where(eq(contractDrafts.status, 'submitted'))
				.orderBy(asc(contractDrafts.id))
				.all()
		});
	});

	app.post(
		'/contract-drafts/:id/approval',
		withSupervisor(container, async (req, res, supervisor) => {
			const approveContractDraft = container.resolve('approveContractDraft');
			await approveContractDraft({
				approver: supervisor,
				contractDraftId: req.params.id
			});
			res.sendStatus(204);
		})
	);

	app.post(
		'/contracts/:id/delivery',
		withSupervisor(container, async (req, res, supervisor) => {
			const sendContractToCustomer = container.resolve('sendContractToCustomer');
			await sendContractToCustomer({
				sender: supervisor,
				contractId: req.params.id
			});
			res.sendStatus(204);
		})
	);

	app.use(errorHandler);

	return app;
}

function renderDashboard(): string {
	return String.raw`<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title>BossMove Supervisor Console</title>
	<style>
		:root { color-scheme: dark; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
		body { margin: 0; min-height: 100vh; color: #ecfeff; background: radial-gradient(circle at top left, #164e63, #111827 45%, #030712); }
		main { width: min(1120px, calc(100% - 32px)); margin: 0 auto; padding: 48px 0; }
		.hero { display: grid; gap: 16px; margin-bottom: 28px; }
		.eyebrow { color: #67e8f9; font-size: 0.78rem; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase; }
		h1 { max-width: 760px; margin: 0; font-size: clamp(2.5rem, 7vw, 5.5rem); line-height: 0.9; letter-spacing: -0.08em; }
		.lede { max-width: 720px; margin: 0; color: #bae6fd; font-size: 1.05rem; line-height: 1.7; }
		.toolbar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin: 26px 0; padding: 16px; border: 1px solid rgba(103, 232, 249, 0.2); border-radius: 24px; background: rgba(15, 23, 42, 0.72); box-shadow: 0 24px 80px rgba(0, 0, 0, 0.25); }
		button { border: 0; border-radius: 999px; padding: 11px 16px; color: #042f2e; background: #67e8f9; font-weight: 800; cursor: pointer; transition: transform 120ms ease, box-shadow 120ms ease, background 120ms ease; }
		button:hover { transform: translateY(-1px); box-shadow: 0 10px 30px rgba(103, 232, 249, 0.2); }
		button.secondary { color: #cffafe; background: rgba(8, 47, 73, 0.9); box-shadow: inset 0 0 0 1px rgba(103, 232, 249, 0.25); }
		input { min-width: min(100%, 360px); border: 1px solid rgba(103, 232, 249, 0.25); border-radius: 999px; padding: 11px 16px; color: #ecfeff; background: rgba(2, 6, 23, 0.7); font: 0.88rem ui-monospace, SFMono-Regular, Menlo, monospace; }
		input::placeholder { color: #64748b; }
		.status { color: #a7f3d0; font-weight: 700; }
		.notice { margin: -8px 0 22px; padding: 14px 18px; border: 1px solid rgba(52, 211, 153, 0.25); border-radius: 20px; color: #d1fae5; background: rgba(6, 78, 59, 0.35); font: 0.86rem/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap; }
		.notice:empty { display: none; }
		.grid { display: grid; gap: 14px; }
		.card { position: relative; overflow: hidden; padding: 0; border: 1px solid rgba(148, 163, 184, 0.18); border-radius: 26px; background: linear-gradient(145deg, rgba(15, 23, 42, 0.86), rgba(8, 47, 73, 0.58)); }
		.card:before { content: ""; position: absolute; inset: 0 auto auto 0; width: 5px; height: 100%; background: var(--stripe, #67e8f9); }
		.card summary { display: grid; grid-template-columns: 1fr auto; gap: 14px; align-items: center; padding: 20px 22px 18px 26px; cursor: pointer; list-style: none; }
		.card summary::-webkit-details-marker { display: none; }
		.card summary:after { content: "+"; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 999px; color: #042f2e; background: #67e8f9; font-size: 1.2rem; font-weight: 900; }
		.card[open] summary:after { content: "-"; }
		.card h2 { margin: 0 0 8px; font-size: 1.05rem; }
		.card p { margin: 0; color: #cbd5e1; line-height: 1.5; }
		.card .panel { display: grid; gap: 14px; padding: 0 22px 22px 26px; }
		.card code { color: #bae6fd; font-size: 0.82rem; word-break: break-all; }
		.card.success { --stripe: #34d399; }
		.card.warning { --stripe: #f59e0b; }
		.card.failure { --stripe: #fb7185; }
		.log { margin: 0; padding: 14px; border-radius: 18px; color: #d1fae5; background: rgba(2, 6, 23, 0.78); min-height: 112px; white-space: pre-wrap; font: 0.82rem/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; }
		.pending-list { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
		.pending-list li { display: grid; gap: 4px; padding: 12px 14px; border-radius: 16px; background: rgba(2, 6, 23, 0.45); }
		.pending-list strong { color: #ecfeff; }
		.pending-list code { color: #67e8f9; }
	</style>
</head>
<body>
	<main>
		<section class="hero">
			<div class="eyebrow">BossMove Express API</div>
			<h1>Supervisor Console</h1>
			<p class="lede">A tiny demo surface for exercising the real BossMove approval and delivery routes. Reset the scenario, then run the success and error paths from the browser.</p>
		</section>
		<section class="toolbar">
			<button type="button" data-action="reset">Reset demo data</button>
			<button type="button" class="secondary" data-action="state">Refresh /demo/state</button>
			<span class="status" id="status">Ready</span>
		</section>
		<div class="notice" id="notice" role="alert"></div>
		<section class="grid">
			<details class="card success" open><summary><span><h2>Pending approvals</h2><p>Refresh drafts submitted from Salesfront, then approve a selected or custom draft ID.</p></span></summary><div class="panel"><code>GET /contract-drafts/pending-approval</code><div class="toolbar"><button type="button" data-action="refresh-pending">Refresh pending drafts</button><input id="custom-draft-id" type="text" placeholder="contract draft ID"><button type="button" data-action="approve-custom">Approve draft ID</button></div><ul class="pending-list" id="pending-drafts"><li>Refresh to load submitted drafts.</li></ul><pre class="log" data-result-for="pending-approval">Pending approvals will appear here.</pre></div></details>
			<details class="card success" open><summary><span><h2>Successful approval</h2><p>Supervisor signs off the submitted demo draft.</p></span></summary><div class="panel"><code>POST /contract-drafts/:id/approval</code><button type="button" data-action="approve-success">Run</button><pre class="log" data-result-for="approve-success">Run this request to see its result here.</pre></div></details>
			<details class="card warning"><summary><span><h2>Unauthorized approval</h2><p>Salesperson attempts supervisor-only approval and should receive 403.</p></span></summary><div class="panel"><code>POST /contract-drafts/:id/approval</code><button type="button" data-action="approve-unauthorized">Run</button><pre class="log" data-result-for="approve-unauthorized">Run this request to see its result here.</pre></div></details>
			<details class="card warning"><summary><span><h2>Missing user</h2><p>Approval without the BossMove user header should receive 401.</p></span></summary><div class="panel"><code>POST /contract-drafts/:id/approval</code><button type="button" data-action="approve-missing-user">Run</button><pre class="log" data-result-for="approve-missing-user">Run this request to see its result here.</pre></div></details>
			<details class="card failure"><summary><span><h2>Missing draft</h2><p>Supervisor approves a missing draft and should receive 404.</p></span></summary><div class="panel"><code>POST /contract-drafts/:id/approval</code><button type="button" data-action="approve-missing-draft">Run</button><pre class="log" data-result-for="approve-missing-draft">Run this request to see its result here.</pre></div></details>
			<details class="card failure"><summary><span><h2>Invalid draft state</h2><p>Supervisor approves a draft-state contract draft and should receive 409.</p></span></summary><div class="panel"><code>POST /contract-drafts/:id/approval</code><button type="button" data-action="approve-conflict">Run</button><pre class="log" data-result-for="approve-conflict">Run this request to see its result here.</pre></div></details>
			<details class="card success"><summary><span><h2>Successful delivery</h2><p>Approves the submitted draft, discovers the signed contract, then sends it.</p></span></summary><div class="panel"><code>POST /contracts/:id/delivery</code><button type="button" data-action="deliver-success">Run</button><pre class="log" data-result-for="deliver-success">Run this request to see its result here.</pre></div></details>
			<details class="card failure"><summary><span><h2>Missing contract delivery</h2><p>Supervisor sends a missing signed contract and should receive 404.</p></span></summary><div class="panel"><code>POST /contracts/:id/delivery</code><button type="button" data-action="deliver-missing">Run</button><pre class="log" data-result-for="deliver-missing">Run this request to see its result here.</pre></div></details>
		</section>
	</main>
	<script>
		const demo = { drafts: ${JSON.stringify(demoDrafts)}, contracts: [] };
		const status = document.querySelector('#status');
		const notice = document.querySelector('#notice');
		const pendingDrafts = document.querySelector('#pending-drafts');
		const customDraftId = document.querySelector('#custom-draft-id');
		const supervisor = { 'x-bossmove-user-id': 'robin-manager' };
		const salesperson = { 'x-bossmove-user-id': 'maya-seller' };

		function writeResult(action, entry) {
			const output = document.querySelector('[data-result-for="' + action + '"]');
			if (output) {
				output.closest('details').open = true;
				output.textContent = entry;
			}
		}

		async function call(action, label, path, options = {}) {
			status.textContent = label + '...';
			const response = await fetch(path, { method: 'POST', ...options });
			const body = await response.text();
			const entry = label + '\n' + (options.method || 'POST') + ' ' + path + '\nHTTP ' + response.status + '\n' + (body || '<empty body>');
			writeResult(action, entry);
			status.textContent = 'Ready';
			return response;
		}

		async function reset() {
			status.textContent = 'Reset demo data...';
			const response = await fetch('/demo/reset', { method: 'POST' });
			const json = await response.json();
			Object.assign(demo, json);
			const entry = 'Reset demo data\nPOST /demo/reset\nHTTP ' + response.status + '\n' + JSON.stringify(json, null, 2);
			notice.textContent = entry;
			status.textContent = 'Ready';
		}

		async function state() {
			const response = await fetch('/demo/state');
			const json = await response.json();
			demo.contracts = json.contracts;
			writeResult('deliver-success', 'GET /demo/state\nHTTP ' + response.status + '\n' + JSON.stringify(json, null, 2));
		}

		function titleFor(details) {
			if (details && typeof details === 'object') {
				const title = details.title;
				if (typeof title === 'string') return title;
				if (title && typeof title === 'object' && typeof title.text === 'string') return title.text;
			}
			return 'Untitled contract draft';
		}

		function renderPendingDrafts(drafts) {
			if (!drafts.length) {
				pendingDrafts.innerHTML = '<li>No submitted drafts are pending approval.</li>';
				return;
			}

			pendingDrafts.replaceChildren(...drafts.map((draft) => {
				const item = document.createElement('li');
				const title = document.createElement('strong');
				const id = document.createElement('code');
				const meta = document.createElement('span');

				title.textContent = titleFor(draft.details);
				id.textContent = draft.id;
				meta.textContent = 'Author ' + draft.authorId + ' · Customer ' + draft.customerId;
				item.append(title, id, meta);
				item.addEventListener('click', () => { customDraftId.value = draft.id; });
				return item;
			}));
		}

		async function refreshPending() {
			status.textContent = 'Refresh pending drafts...';
			const response = await fetch('/contract-drafts/pending-approval');
			const json = await response.json();
			renderPendingDrafts(json.drafts);
			writeResult('pending-approval', 'GET /contract-drafts/pending-approval\nHTTP ' + response.status + '\n' + JSON.stringify(json, null, 2));
			status.textContent = 'Ready';
			return json;
		}

		async function approveCustomDraft() {
			const draftId = customDraftId.value.trim();
			if (!draftId) {
				notice.textContent = 'Enter a contract draft ID before approving.';
				return;
			}

			await call('pending-approval', 'Approve custom draft', '/contract-drafts/' + encodeURIComponent(draftId) + '/approval', { headers: supervisor });
			await refreshPending();
		}

		document.addEventListener('click', async (event) => {
			const action = event.target.dataset.action;
			if (!action) return;
			try {
				if (action === 'refresh-pending') return await refreshPending();
				if (action === 'approve-custom') return await approveCustomDraft();
				if (action === 'reset') return await reset();
				if (action === 'state') return await state();
				if (action === 'approve-success') return await call(action, 'Successful approval', '/contract-drafts/' + demo.drafts.submitted + '/approval', { headers: supervisor });
				if (action === 'approve-unauthorized') return await call(action, 'Unauthorized approval', '/contract-drafts/' + demo.drafts.missing + '/approval', { headers: salesperson });
				if (action === 'approve-missing-user') return await call(action, 'Missing user', '/contract-drafts/' + demo.drafts.missing + '/approval');
				if (action === 'approve-missing-draft') return await call(action, 'Missing draft', '/contract-drafts/' + demo.drafts.missing + '/approval', { headers: supervisor });
				if (action === 'approve-conflict') return await call(action, 'Invalid draft state', '/contract-drafts/' + demo.drafts.conflict + '/approval', { headers: supervisor });
				if (action === 'deliver-missing') return await call(action, 'Missing contract delivery', '/contracts/bossmove-demo-missing-contract/delivery', { headers: supervisor });
				if (action === 'deliver-success') {
					await reset();
					await call(action, 'Successful approval for delivery', '/contract-drafts/' + demo.drafts.submitted + '/approval', { headers: supervisor });
					await state();
					const contract = demo.contracts[0];
					if (!contract) throw new Error('No signed contract found after approval');
					return await call(action, 'Successful delivery', '/contracts/' + contract.id + '/delivery', { headers: supervisor });
				}
			} catch (error) {
				status.textContent = 'Error';
				writeResult(action, String(error && error.message ? error.message : error));
			}
		});
	</script>
</body>
</html>`;
}

function withSupervisor(
	container: BossMoveContainer,
	handler: Parameters<typeof createSupervisorHandler>[1]
): RequestHandler {
	return createSupervisorHandler(container, handler);
}

function createSupervisorHandler(
	container: BossMoveContainer,
	handler: (
		req: Parameters<RequestHandler>[0],
		res: Parameters<RequestHandler>[1],
		supervisor: NonNullable<Awaited<ReturnType<BossMoveCradle['employees']['findById']>>>
	) => Promise<void>
): RequestHandler {
	return async (req, res, next) => {
		try {
			const userId = req.header('x-bossmove-user-id');
			if (!userId) {
				res.status(401).json({ error: 'missing_bossmove_user' });
				return;
			}

			const employees = container.resolve('employees');
			const employee = await employees.findById(userId);
			if (!employee) {
				res.status(401).json({ error: 'unknown_bossmove_user' });
				return;
			}

			await handler(req, res, employee);
		} catch (error) {
			next(error);
		}
	};
}

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
	if (isResourceNotFoundError(error)) {
		res.status(404).json({ error: error.code, message: error.message });
		return;
	}

	if (isUnauthorizedAccessError(error)) {
		res.status(403).json({ error: error.code, message: error.message });
		return;
	}

	if (isInvalidContractDraftStateError(error)) {
		res.status(409).json({ error: error.code, message: error.message });
		return;
	}

	res.status(500).json({ error: 'internal_server_error' });
};
