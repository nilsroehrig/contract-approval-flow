import { describe, expect, it } from 'vitest';

import { isSalesperson, isSalesSupervisor, type Employee } from './employee';

const salesperson: Employee = {
	id: 'salesperson-1',
	name: 'Salesperson One',
	role: 'salesperson',
	servedSegment: { id: 'enterprise', name: 'Enterprise' }
};

const supervisor: Employee = {
	id: 'supervisor-1',
	name: 'Supervisor One',
	role: 'sales supervisor'
};

describe('employee role predicates', () => {
	it('identifies salespeople', () => {
		expect(isSalesperson(salesperson)).toBe(true);
		expect(isSalesperson(supervisor)).toBe(false);
	});

	it('identifies sales supervisors', () => {
		expect(isSalesSupervisor(supervisor)).toBe(true);
		expect(isSalesSupervisor(salesperson)).toBe(false);
	});
});
