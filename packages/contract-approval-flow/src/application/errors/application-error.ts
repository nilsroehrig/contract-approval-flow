export const applicationErrorBrand = Symbol('applicationErrorBrand');

export abstract class ApplicationError extends Error {
	readonly [applicationErrorBrand]: symbol;

	protected constructor(
		message: string,
		public readonly code: string,
		brand: symbol
	) {
		super(message);
		this[applicationErrorBrand] = brand;
	}
}
