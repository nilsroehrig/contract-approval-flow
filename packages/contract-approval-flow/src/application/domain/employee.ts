import type { CustomerSegment } from './customer';

export type Salesperson = {
	id: string;
	name: string;
	role: 'salesperson';
	servedSegment: CustomerSegment;
};

export type SalesSupervisor = {
	id: string;
	name: string;
	role: 'sales supervisor';
};

export type Employee = Salesperson | SalesSupervisor;

export function isSalesperson(employee: Employee): employee is Salesperson {
	return employee.role === 'salesperson';
}

export function isSalesSupervisor(employee: Employee): employee is SalesSupervisor {
	return employee.role === 'sales supervisor';
}
