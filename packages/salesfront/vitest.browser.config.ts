import { svelte } from '@sveltejs/vite-plugin-svelte';
import { playwright } from '@vitest/browser-playwright';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		svelte({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
				experimental: { async: true }
			}
		})
	],
	resolve: {
		alias: {
			'./salesfront.remote': resolve('src/routes/salesfront.remote.browser-mock.ts')
		}
	},
	optimizeDeps: {
		include: [
			'@lucide/svelte/icons/pencil',
			'@lucide/svelte/icons/plus',
			'@lucide/svelte/icons/rotate-ccw',
			'@lucide/svelte/icons/send',
			'@lucide/svelte/icons/trash-2',
			'@lucide/svelte/icons/undo-2'
		]
	},
	test: {
		include: ['src/**/*.browser.test.ts'],
		browser: {
			enabled: true,
			provider: playwright(),
			headless: true,
			instances: [{ browser: 'chromium' }]
		}
	}
});
