import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-auto';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '');
	return {
		base: 'https://github.com/sumukund/liberating-spaces', // Replace with your exact GitHub repository name
		define: {
			'process.env.MAPBOX_API_KEY': JSON.stringify(env.MAPBOX_API_KEY),
			// Google Form responses sheet and the form itself; see README.md.
			'process.env.GOOGLE_SHEET_URL': JSON.stringify(env.GOOGLE_SHEET_URL ?? ''),
			'process.env.GOOGLE_FORM_URL': JSON.stringify(env.GOOGLE_FORM_URL ?? ''),
			'import.meta.env.FIREBASE_DB_URL': JSON.stringify(env.FIREBASE_DB_URL ?? ''),
			'import.meta.env.DATABASE_SECRET': JSON.stringify(env.DATABASE_SECRET ?? '')
		},
		plugins: [
			tailwindcss(),
			sveltekit({
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},

				// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
				// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
				// See https://svelte.dev/docs/kit/adapters for more information about adapters.
				adapter: adapter()
			})
		]
	};
});
