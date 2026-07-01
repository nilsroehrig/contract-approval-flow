import type { Handle } from '@sveltejs/kit';
import {
	createSalesfrontRequestContext,
	seedSalesfrontDemoData
} from '$lib/server/composition-root';

export const handle: Handle = async ({ event, resolve }) => {
	await seedSalesfrontDemoData();
	event.locals.salesfront = await createSalesfrontRequestContext(event.cookies);

	return resolve(event);
};
