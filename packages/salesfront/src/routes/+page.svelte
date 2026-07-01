<script lang="ts">
	import {
		Badge,
		Button,
		Input,
		Label,
		Modal,
		Navbar,
		NavBrand,
		NavHamburger,
		NavLi,
		NavUl,
		Radio,
		Table,
		TableBody,
		TableBodyCell,
		TableBodyRow,
		TableHead,
		TableHeadCell,
		Textarea
	} from 'flowbite-svelte';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Send from '@lucide/svelte/icons/send';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import {
		createContractDraft,
		deleteContractDraft,
		editContractDraft,
		getCurrentEmployee,
		getCustomers,
		getLoginOptions,
		getSalespersonDrafts,
		login,
		logout,
		reworkContractDraft,
		submitContractDraftForApproval,
		withdrawContractDraft
	} from './salesfront.remote';
	import { replaceContractTitle } from './contract-details';

	const currentEmployee = getCurrentEmployee();
	const customers = getCustomers();
	const loginOptions = getLoginOptions();
	let createDraftModalOpen = $state(false);
	let draftModalMode = $state<'create' | 'edit'>('create');
	let editingDraftId = $state<string | undefined>();
	let selectedCustomerId = $state('customer-1');
	let titleText = $state('');
	let titleValidationMessage = $state('');
	let reworkTitles = $state<Record<string, string>>({});
	let nextToastId = 1;
	let toasts = $state<ToastMessage[]>([]);
	let nextSectionNumber = $state(2);
	let nextClauseIndex = $state(0);
	let sections = $state<SectionFieldset[]>([
		{ id: 'section-1', name: 'Section 1', text: '', clauses: [] }
	]);

	type ClauseField = {
		id: string;
		name: string;
		text: string;
	};

	type SectionFieldset = {
		id: string;
		name: string;
		text: string;
		clauses: ClauseField[];
	};

	type ContractDetail = {
		type: 'title' | 'section' | 'clause';
		name?: string;
		text: string;
	};

	type ToastMessage = {
		id: number;
		type: 'success' | 'error' | 'info';
		text: string;
	};

	const draftDetails = $derived.by(() => {
		const details: Record<string, ContractDetail> = {
			title: { type: 'title', text: titleText }
		};

		for (const section of sections) {
			details[section.id] = { type: 'section', name: section.name, text: section.text };

			for (const clause of section.clauses) {
				details[clause.id] = { type: 'clause', name: clause.name, text: clause.text };
			}
		}

		return details;
	});
	const draftDetailsJson = $derived(JSON.stringify(draftDetails));

	function statusColor(status: string) {
		if (status === 'draft') return 'gray';
		if (status === 'submitted') return 'yellow';
		if (status === 'reviewed') return 'purple';
		if (status === 'reworked') return 'blue';
		return 'green';
	}

	function draftTitle(details: Record<string, unknown>) {
		const titleDetail = details.title;
		if (
			titleDetail &&
			typeof titleDetail === 'object' &&
			'text' in titleDetail &&
			typeof titleDetail.text === 'string' &&
			titleDetail.text.trim()
		) {
			return titleDetail.text;
		}

		return typeof details.title === 'string' ? details.title : 'Untitled contract draft';
	}

	function customerName(customerId: string, availableCustomers: { id: string; name: string }[]) {
		return availableCustomers.find((customer) => customer.id === customerId)?.name ?? customerId;
	}

	function loginHint(user: Awaited<ReturnType<typeof getLoginOptions>>[number]) {
		if (user.role === 'salesperson') {
			return `${user.servedSegment.name} customers`;
		}

		return 'Approvals in BossMove';
	}

	function reworkTitle(draftId: string, details: Record<string, unknown>) {
		return reworkTitles[draftId] ?? draftTitle(details);
	}

	function reworkDetailsJson(draftId: string, details: Record<string, unknown>) {
		return JSON.stringify(replaceContractTitle(details, reworkTitle(draftId, details)));
	}

	function updateReworkTitle(draftId: string, event: Event) {
		reworkTitles[draftId] = (event.currentTarget as HTMLInputElement).value;
	}

	function addToast(type: ToastMessage['type'], text: string) {
		const toast = { id: nextToastId++, type, text };
		toasts = [...toasts, toast];

		setTimeout(() => dismissToast(toast.id), 5000);
	}

	function dismissToast(toastId: number) {
		toasts = toasts.filter((toast) => toast.id !== toastId);
	}

	function toastClasses(type: ToastMessage['type']) {
		if (type === 'success') {
			return 'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-200';
		}

		if (type === 'error') {
			return 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200';
		}

		return 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200';
	}

	function handleLoginSubmit(event: SubmitEvent) {
		const form = event.currentTarget as HTMLFormElement;
		const userId = new FormData(form).get('userId');

		if (userId === 'robin-manager') {
			event.preventDefault();
			addToast(
				'info',
				'Sales supervisors use BossMove for approvals. Please open BossMove instead.'
			);
		}
	}

	function showActionToast(message: string) {
		addToast('success', message);
	}

	function validateDraftTitle(event: SubmitEvent) {
		if (titleText.trim()) {
			titleValidationMessage = '';
			showActionToast(
				draftModalMode === 'edit' ? 'Contract draft saved.' : 'Contract draft created.'
			);
			closeDraftModal();
			return;
		}

		event.preventDefault();
		titleValidationMessage = 'Enter a contract title before saving the draft.';
	}

	function updateTitleText(event: Event) {
		titleText = (event.currentTarget as HTMLInputElement).value;

		if (titleText.trim()) {
			titleValidationMessage = '';
		}
	}

	function openCreateDraftModal(firstCustomerId = '') {
		draftModalMode = 'create';
		editingDraftId = undefined;
		selectedCustomerId = firstCustomerId;
		titleText = '';
		titleValidationMessage = '';
		nextSectionNumber = 2;
		nextClauseIndex = 0;
		sections = [{ id: 'section-1', name: 'Section 1', text: '', clauses: [] }];
		createDraftModalOpen = true;
	}

	function openEditDraftModal(draft: {
		id: string;
		customer: { id: string };
		details: Record<string, unknown>;
	}) {
		draftModalMode = 'edit';
		editingDraftId = draft.id;
		selectedCustomerId = draft.customer.id;
		titleText = draftTitle(draft.details);
		titleValidationMessage = '';
		sections = detailsToFieldsets(draft.details);
		nextSectionNumber = sections.length + 1;
		nextClauseIndex = sections.reduce((count, section) => count + section.clauses.length, 0);
		createDraftModalOpen = true;
	}

	function closeDraftModal() {
		createDraftModalOpen = false;
	}

	function detailsToFieldsets(details: Record<string, unknown>) {
		const fieldsets: SectionFieldset[] = [];
		let currentSection: SectionFieldset | undefined;

		for (const [key, value] of Object.entries(details)) {
			if (key === 'title' || !value || typeof value !== 'object' || Array.isArray(value)) {
				continue;
			}

			const detail = value as Record<string, unknown>;
			if (detail.type === 'section') {
				currentSection = {
					id: key,
					name: typeof detail.name === 'string' ? detail.name : key,
					text: typeof detail.text === 'string' ? detail.text : '',
					clauses: []
				};
				fieldsets.push(currentSection);
			}

			if (detail.type === 'clause') {
				if (!currentSection) {
					currentSection = { id: 'section-1', name: 'Section 1', text: '', clauses: [] };
					fieldsets.push(currentSection);
				}

				currentSection.clauses.push({
					id: key,
					name: typeof detail.name === 'string' ? detail.name : key,
					text: typeof detail.text === 'string' ? detail.text : ''
				});
			}
		}

		return fieldsets.length > 0
			? fieldsets
			: [{ id: 'section-1', name: 'Section 1', text: '', clauses: [] }];
	}

	function addSection() {
		const sectionNumber = nextSectionNumber++;
		sections.push({
			id: `section-${sectionNumber}`,
			name: `Section ${sectionNumber}`,
			text: '',
			clauses: []
		});
	}

	function removeSection(sectionId: string) {
		if (sections.length === 1) {
			return;
		}

		sections = sections.filter((section) => section.id !== sectionId);
	}

	function addClause(section: SectionFieldset) {
		const clauseLetter = String.fromCharCode(97 + nextClauseIndex++);
		section.clauses.push({
			id: `clause-${clauseLetter}`,
			name: `Clause ${clauseLetter}`,
			text: ''
		});
	}

	function removeClause(section: SectionFieldset, clauseId: string) {
		section.clauses = section.clauses.filter((clause) => clause.id !== clauseId);
	}
</script>

<svelte:head>
	<title>SalesFront</title>
</svelte:head>

{#if toasts.length > 0}
	<div class="fixed inset-x-4 top-4 z-50 flex flex-col gap-3 sm:inset-x-auto sm:right-4 sm:w-96">
		{#each toasts as toast (toast.id)}
			<div
				role="status"
				class={`flex items-start justify-between gap-3 rounded-lg border p-4 text-sm shadow-lg ${toastClasses(toast.type)}`}
			>
				<span>{toast.text}</span>
				<button
					type="button"
					class="rounded text-current opacity-70 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-current"
					onclick={() => dismissToast(toast.id)}
				>
					<span class="sr-only">Dismiss notification</span>
					×
				</button>
			</div>
		{/each}
	</div>
{/if}

{#if await currentEmployee}
	{@const employee = await currentEmployee}
	{@const drafts = getSalespersonDrafts()}
	{@const customerList = await customers}
	<main class="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
		<Navbar fluid class="border-b border-gray-200 bg-white px-4 py-2.5 lg:px-6 dark:bg-gray-800">
			<NavBrand href="/">
				<span class="self-center text-xl font-semibold whitespace-nowrap dark:text-white"
					>SalesFront</span
				>
			</NavBrand>
			<div class="flex items-center gap-2 md:order-2">
				<span class="hidden text-sm text-gray-500 sm:inline dark:text-gray-400"
					>{employee?.name}</span
				>
				<form {...logout}>
					<Button color="alternative" size="sm" type="submit">Switch user</Button>
				</form>
				<NavHamburger />
			</div>
			<NavUl class="order-1">
				<NavLi href="/">Drafts</NavLi>
			</NavUl>
		</Navbar>

		<div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
			<div class="mb-6">
				<h1 class="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
					Contract drafts
				</h1>
				<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
					Create drafts, submit them for approval, and rework reviewed contracts.
				</p>
			</div>
			<section
				class="rounded-lg border border-gray-200 bg-white shadow dark:border-gray-700 dark:bg-gray-800"
			>
				<div
					class="flex flex-col gap-4 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700"
				>
					<div>
						<h2 class="text-base font-semibold text-gray-900 dark:text-white">
							Your contract drafts
						</h2>
						<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
							This is your salesperson work queue.
						</p>
					</div>
					<Button size="sm" color="blue" onclick={() => openCreateDraftModal(customerList[0]?.id)}>
						Create contract draft
					</Button>
				</div>

				{#if (await drafts).length === 0}
					<div class="px-5 py-12 text-center">
						<Badge color="blue">Empty work queue</Badge>
						<h3 class="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
							No contract drafts yet
						</h3>
						<p class="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
							Create a first draft from the table header action.
						</p>
					</div>
				{:else}
					<Table shadow={false}>
						<TableHead>
							<TableHeadCell>Draft</TableHeadCell>
							<TableHeadCell>Customer</TableHeadCell>
							<TableHeadCell>Status</TableHeadCell>
							<TableHeadCell class="text-right">Actions</TableHeadCell>
						</TableHead>
						<TableBody>
							{#each await drafts as draft (draft.id)}
								<TableBodyRow>
									<TableBodyCell class="font-medium">{draftTitle(draft.details)}</TableBodyCell>
									<TableBodyCell>
										<span class="text-sm text-gray-600 dark:text-gray-400">
											{customerName(draft.customer.id, customerList)}
										</span>
									</TableBodyCell>
									<TableBodyCell>
										<Badge color={statusColor(draft.status)}>{draft.status}</Badge>
									</TableBodyCell>
									<TableBodyCell class="text-right">
										<div class="flex justify-end gap-2">
											{#if draft.status === 'draft'}
												<Button
													size="xs"
													type="button"
													color="blue"
													aria-label="Edit draft"
													title="Edit draft"
													onclick={() => openEditDraftModal(draft)}
												>
													<Pencil size={14} aria-hidden="true" />
												</Button>
											{/if}

											{#if draft.status === 'draft' || draft.status === 'reworked'}
												<form
													{...submitContractDraftForApproval}
													class="inline-flex"
													onsubmit={() => showActionToast('Contract draft submitted for approval.')}
												>
													<input
														{...submitContractDraftForApproval.fields.contractDraftId.as(
															'hidden',
															draft.id
														)}
													/>
													<Button
														size="xs"
														type="submit"
														color="blue"
														aria-label="Submit for approval"
														title="Submit for approval"
													>
														<Send size={14} aria-hidden="true" />
													</Button>
												</form>
											{/if}

											{#if draft.status === 'draft' || draft.status === 'reworked'}
												<form
													{...deleteContractDraft}
													class="inline-flex"
													onsubmit={() => showActionToast('Contract draft deleted.')}
												>
													<input
														{...deleteContractDraft.fields.contractDraftId.as('hidden', draft.id)}
													/>
													<Button
														size="xs"
														type="submit"
														color="red"
														aria-label="Delete draft"
														title="Delete draft"
													>
														<Trash2 size={14} aria-hidden="true" />
													</Button>
												</form>
											{/if}

											{#if draft.status === 'submitted'}
												<form
													{...withdrawContractDraft}
													class="inline-flex"
													onsubmit={() => showActionToast('Contract draft withdrawn.')}
												>
													<input
														{...withdrawContractDraft.fields.contractDraftId.as('hidden', draft.id)}
													/>
													<Button
														size="xs"
														type="submit"
														color="blue"
														aria-label="Withdraw draft"
														title="Withdraw draft"
													>
														<Undo2 size={14} aria-hidden="true" />
													</Button>
												</form>
											{/if}

											{#if draft.status === 'reviewed'}
												<form
													{...reworkContractDraft}
													class="inline-flex items-center gap-2"
													onsubmit={() => showActionToast('Contract draft reworked.')}
												>
													<input
														{...reworkContractDraft.fields.contractDraftId.as('hidden', draft.id)}
													/>
													<input
														{...reworkContractDraft.fields.details.as(
															'hidden',
															reworkDetailsJson(draft.id, draft.details)
														)}
													/>
													<Label>
														<span class="sr-only">Updated title</span>
														<Input
															value={reworkTitle(draft.id, draft.details)}
															oninput={(event) => updateReworkTitle(draft.id, event)}
														/>
													</Label>
													<Button
														size="xs"
														type="submit"
														color="blue"
														aria-label="Send rework"
														title="Send rework"
													>
														<RotateCcw size={14} aria-hidden="true" />
													</Button>
												</form>
											{/if}
										</div>
									</TableBodyCell>
								</TableBodyRow>
							{/each}
						</TableBody>
					</Table>
				{/if}
			</section>
		</div>

		{#snippet editorFields()}
			<Label class="space-y-2">
				<span>Customer</span>
				<select
					bind:value={selectedCustomerId}
					disabled={draftModalMode === 'edit'}
					class="block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-blue-500 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 dark:focus:border-blue-500 dark:focus:ring-blue-500"
				>
					{#each customerList as customer (customer.id)}
						<option value={customer.id}>{customer.name}</option>
					{/each}
				</select>
			</Label>
			<Label class="space-y-2">
				<span>Title</span>
				<Input
					value={titleText}
					placeholder="Framework agreement 2026"
					class="placeholder:text-gray-400 dark:placeholder:text-gray-500"
					oninput={updateTitleText}
				/>
			</Label>
			{#if titleValidationMessage}
				<p class="text-sm text-red-600 dark:text-red-400">{titleValidationMessage}</p>
			{/if}

			<div class="space-y-4">
				{#each sections as section (section.id)}
					<fieldset class="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
						<legend class="px-2 text-sm font-semibold text-gray-900 dark:text-white">
							{section.name}
						</legend>
						<div class="space-y-3">
							<Label class="space-y-2">
								<span>Section name</span>
								<Input
									bind:value={section.name}
									class="w-full placeholder:text-gray-400 dark:placeholder:text-gray-500"
								/>
							</Label>
							<Label class="w-full space-y-2">
								<span>Section text</span>
								<Textarea
									bind:value={section.text}
									rows={3}
									class="w-full placeholder:text-gray-400 dark:placeholder:text-gray-500"
								/>
							</Label>
						</div>

						<div class="mt-4 space-y-3 border-l border-gray-200 pl-4 dark:border-gray-700">
							{#each section.clauses as clause (clause.id)}
								<fieldset class="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
									<legend class="px-2 text-sm font-medium text-gray-900 dark:text-white">
										{clause.name}
									</legend>
									<div class="space-y-3">
										<Label class="space-y-2">
											<span>Clause name</span>
											<Input
												bind:value={clause.name}
												class="w-full placeholder:text-gray-400 dark:placeholder:text-gray-500"
											/>
										</Label>
										<Label class="w-full space-y-2">
											<span>Clause text</span>
											<Textarea
												bind:value={clause.text}
												rows={2}
												class="w-full placeholder:text-gray-400 dark:placeholder:text-gray-500"
											/>
										</Label>
										<Button
											size="xs"
											color="alternative"
											type="button"
											onclick={() => removeClause(section, clause.id)}
										>
											<Trash2 class="me-1 h-3 w-3" />
											Remove clause
										</Button>
									</div>
								</fieldset>
							{/each}
							<div class="flex flex-wrap gap-2">
								<Button
									size="xs"
									color="alternative"
									type="button"
									onclick={() => addClause(section)}
								>
									<Plus class="me-1 h-3 w-3" />
									Add clause
								</Button>
								{#if sections.length > 1}
									<Button
										size="xs"
										color="alternative"
										type="button"
										onclick={() => removeSection(section.id)}
									>
										<Trash2 class="me-1 h-3 w-3" />
										Remove section
									</Button>
								{/if}
							</div>
						</div>
					</fieldset>
				{/each}
				<Button size="sm" color="alternative" type="button" onclick={addSection}>
					<Plus class="me-1 h-4 w-4" />
					Add section
				</Button>
			</div>
		{/snippet}

		<Modal
			bind:open={createDraftModalOpen}
			size="lg"
			title={draftModalMode === 'edit' ? 'Edit contract draft' : 'Create contract draft'}
		>
			{#if draftModalMode === 'edit' && editingDraftId}
				<form {...editContractDraft} class="space-y-5" onsubmit={validateDraftTitle}>
					<input {...editContractDraft.fields.contractDraftId.as('hidden', editingDraftId)} />
					<input {...editContractDraft.fields.details.as('hidden', draftDetailsJson)} />
					{@render editorFields()}

					<div class="flex justify-end gap-3 border-t border-gray-200 pt-5 dark:border-gray-700">
						<Button color="alternative" type="button" onclick={closeDraftModal}>Cancel</Button>
						<Button type="submit" color="blue">Save draft</Button>
					</div>
				</form>
			{:else}
				<form {...createContractDraft} class="space-y-5" onsubmit={validateDraftTitle}>
					<input {...createContractDraft.fields.customerId.as('hidden', selectedCustomerId)} />
					<input {...createContractDraft.fields.details.as('hidden', draftDetailsJson)} />
					{@render editorFields()}

					<div class="flex justify-end gap-3 border-t border-gray-200 pt-5 dark:border-gray-700">
						<Button color="alternative" type="button" onclick={closeDraftModal}>Cancel</Button>
						<Button type="submit" color="blue">Create contract draft</Button>
					</div>
				</form>
			{/if}
		</Modal>
	</main>
{:else}
	<section class="bg-gray-50 dark:bg-gray-900">
		<div class="mx-auto flex flex-col items-center justify-center px-6 py-8 md:h-screen lg:py-0">
			<div class="mb-6 text-2xl font-semibold text-gray-900 dark:text-white">SalesFront</div>
			<div
				class="w-full rounded-lg bg-white shadow dark:border dark:border-gray-700 dark:bg-gray-800 sm:max-w-md"
			>
				<div class="space-y-4 p-6 sm:p-8 md:space-y-6">
					<h1
						class="text-xl font-bold leading-tight tracking-tight text-gray-900 dark:text-white md:text-2xl"
					>
						Sign in to SalesFront
					</h1>
					<p class="text-sm text-gray-500 dark:text-gray-400">
						Choose one of the demo users. Supervisors are sent to BossMove.
					</p>
					<form {...login} class="space-y-4 md:space-y-6" onsubmit={handleLoginSubmit}>
						<fieldset class="space-y-3">
							<legend class="block text-sm font-medium text-gray-900 dark:text-white">
								Demo user
							</legend>
							{#each await loginOptions as user (user.id)}
								<Label
									class="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm hover:border-blue-500 hover:bg-blue-50 dark:border-gray-700 dark:bg-gray-700 dark:hover:border-blue-500 dark:hover:bg-gray-600"
								>
									<Radio {...login.fields.userId.as('radio', user.id)} class="mt-1" />
									<span class="flex flex-1 flex-col gap-1">
										<span class="font-medium text-gray-900 dark:text-white">{user.name}</span>
										<span class="text-xs text-gray-500 dark:text-gray-400">{loginHint(user)}</span>
									</span>
									<Badge color={user.role === 'sales supervisor' ? 'yellow' : 'green'}>
										{user.role}
									</Badge>
								</Label>
							{/each}
						</fieldset>
						<Button type="submit" color="blue" class="w-full">Login</Button>
					</form>
				</div>
			</div>
		</div>
	</section>
{/if}
