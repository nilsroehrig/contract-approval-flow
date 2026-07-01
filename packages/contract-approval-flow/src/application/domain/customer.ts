export type CustomerSegment = {
	id: string;
	name: string;
};

export type Customer = {
	id: string;
	name: string;
	segment: CustomerSegment;
};
