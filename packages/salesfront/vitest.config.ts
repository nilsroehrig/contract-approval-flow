import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	resolve: {
		alias: {
			$lib: resolve('src/lib'),
			'$lib/*': resolve('src/lib/*')
		}
	},
	test: {
		exclude: ['src/**/*.browser.test.ts', 'vitest-example/**', 'node_modules/**']
	}
});
