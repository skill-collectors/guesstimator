import adapter from '@sveltejs/adapter-static';
import { resolve } from 'path';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';

export default defineConfig({
	plugins: [
		sveltekit({
			// Consult https://github.com/sveltejs/svelte-preprocess
			// for more information about preprocessors
			preprocess: vitePreprocess(),
			adapter: adapter({ fallback: 'index.html' }),
			alias: { $routes: resolve('./src/routes') },
		}),
		svelteTesting(),
	],
	preview: {
		host: 'localhost',
		port: 3001 /* Don't conflict with dev server, if running */,
	},
	test: {
		globals: true,
		environment: 'jsdom',
		include: ['tests/unit/**/*.test.ts'],
		setupFiles: ['./tests/vitest-setup.ts'],
	},
});
