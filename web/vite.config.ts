import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';

import { isAllowedShikiLanguageId } from './src/lib/shiki/limitedLanguages';

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const limitedShikiBundle = path.join(webRoot, 'src/lib/shiki/limitedBundle.ts');

const devHttpsCertPath = path.join(webRoot, '.cert/localhost.pem');
const devHttpsKeyPath = path.join(webRoot, '.cert/localhost-key.pem');
const devHttpsEnabled =
	fs.existsSync(devHttpsKeyPath) && fs.existsSync(devHttpsCertPath);

/**
 * Split only large, eagerly loaded vendor graphs. Do not assign one Rollup chunk per npm
 * package — that balloons the client manifest (~1000+ chunks), slows `vite build`, and
 * makes SvelteKit's post-client prerender phase look hung (minimal log output).
 */
function resolveClientManualChunks(id: string): string | undefined {
	if (!id.includes('node_modules')) return;

	if (id.includes('konva')) return 'vendor-konva';
	if (id.includes('@tiptap') || id.includes('prosemirror-')) return 'vendor-tiptap';
	// Do not force a shared shiki manual chunk: it merges with Vite's modulepreload helper and
	// every lazy route then downloads the full highlighter (~10MB) on first dynamic import().
	if (id.includes('@floating-ui')) return 'vendor-floating-ui';
	if (id.includes('bits-ui')) return 'vendor-bits-ui';
	if (id.includes('svelte-motion')) return 'vendor-svelte-motion';
	if (id.includes('@tanstack/svelte-form') || id.includes('@tanstack/form-core'))
		return 'vendor-tanstack-form';
	if (id.includes('parse5')) return 'vendor-parse5';
	if (id.includes('@internationalized')) return 'vendor-intl';
}

/** Log build phases on stderr so progress is visible when stdout is piped or blocked. */
function buildProgressLogging(): Plugin {
	let bundlePasses = 0;
	return {
		name: 'openquok-build-progress',
		apply: 'build',
		buildStart() {
			process.stderr.write(
				'[openquok-build] Vite started (SSR + client). After client "✓ built", SvelteKit prerender and the adapter still run.\n'
			);
		},
		closeBundle: {
			order: 'post',
			handler() {
				bundlePasses += 1;
				process.stderr.write(
					`[openquok-build] Rollup bundle ${bundlePasses} closed — Kit may prerender docs next (often 15–30+ min, one URL per log line).\n`
				);
			}
		}
	};
}

/** Client-only vendor splits; SSR would emit empty manual chunks for lazy-loaded deps. */
function clientVendorChunks(): Plugin {
	return {
		name: 'client-vendor-chunks',
		configEnvironment(name, config) {
			if (name !== 'client') return;

			config.build ??= {};
			config.build.rollupOptions ??= {};
			const output = config.build.rollupOptions.output;
			const manualChunks = resolveClientManualChunks;

			if (Array.isArray(output)) {
				config.build.rollupOptions.output = output.map((entry) => ({ ...entry, manualChunks }));
			} else {
				config.build.rollupOptions.output = { ...output, manualChunks };
			}
		}
	};
}

/**
 * streamdown-svelte (and docs Mermaid) dynamically import mermaid / katex / Shiki langs.
 * Vite still emits those as SSR chunks (~MB each) even though they never run on the server.
 * Stub them during the SSR build so Docker/CI builds stay lean; the client build is unchanged.
 */
function stubHeavyClientDepsForSsr(): Plugin {
	const exact = new Set(['mermaid', 'katex', 'rehype-katex', 'remark-math']);

	function stubKey(id: string): string | undefined {
		if (id.endsWith('.css') && (exact.has(id.split('/')[0] ?? '') || id.startsWith('katex/'))) {
			return 'css:katex';
		}
		if (exact.has(id)) return id;
		// CSS / deep imports from Math.svelte and similar.
		if (id.startsWith('katex/')) return 'katex';
		if (id.startsWith('mermaid/')) return 'mermaid';
		// streamdown's default createCodePlugin() registers every Shiki language —
		// coalesce to one virtual module so SSR does not emit hundreds of empty chunks.
		if (id.startsWith('@shikijs/langs')) return '@shikijs/langs';
		return undefined;
	}

	return {
		name: 'stub-heavy-client-deps-for-ssr',
		apply: 'build',
		enforce: 'pre',
		resolveId(id, _importer, options) {
			if (!options?.ssr) return;
			const bare = id.split('?')[0] ?? id;
			const key = stubKey(bare);
			if (!key) return;
			return `\0ssr-stub:${key}`;
		},
		load(id) {
			if (!id.startsWith('\0ssr-stub:')) return;
			if (id.startsWith('\0ssr-stub:css:')) return '';
			// Enough surface for type-erased / dynamic imports that never execute on SSR.
			return 'export default {};\nexport const renderToString = () => "";\n';
		}
	};
}

/**
 * Drop non-curated `@shikijs/langs/*` from the client graph.
 * `@streamdown-svelte/plugin-core` still lists cpp/java/… in bundledLanguagesInfo; without this
 * stub those grammars become multi‑hundred‑KB async chunks even when unused at runtime.
 */
function stubDisallowedShikiLangsForClient(): Plugin {
	function langIdFromSpecifier(id: string): string | undefined {
		const bare = id.split('?')[0] ?? id;
		const scoped = bare.match(/^@shikijs\/langs\/([^/]+?)(?:\.mjs)?$/);
		if (scoped?.[1]) return scoped[1];
		const shikiLang = bare.match(/^shiki\/langs\/([^/]+?)(?:\.mjs)?$/);
		if (shikiLang?.[1]) return shikiLang[1];
		const normalized = bare.replace(/\\/g, '/');
		const fromPackage = normalized.match(
			/\/(?:@shikijs\/langs|shiki\/dist\/langs)\/(?:dist\/)?([^/]+?)(?:\.mjs)?$/
		);
		return fromPackage?.[1];
	}

	return {
		name: 'stub-disallowed-shiki-langs-for-client',
		enforce: 'pre',
		resolveId(id, _importer, options) {
			if (options?.ssr) return;
			const lang = langIdFromSpecifier(id);
			if (!lang || isAllowedShikiLanguageId(lang)) return;
			return `\0shiki-lang-stub:${lang}`;
		},
		load(id) {
			if (!id.startsWith('\0shiki-lang-stub:')) return;
			const lang = id.slice('\0shiki-lang-stub:'.length);
			// Minimal TextMate grammar so accidental loads do not throw.
			return `export default { name: ${JSON.stringify(lang)}, patterns: [] };\n`;
		}
	};
}

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit(),
		buildProgressLogging(),
		clientVendorChunks(),
		stubHeavyClientDepsForSsr(),
		stubDisallowedShikiLangsForClient()
	],
	resolve: {
		// carta-md + plugin-core import bare `shiki` (full catalog). Keep subpaths
		// (`shiki/core`, `shiki/engine/*`, `shiki/wasm`) on the real package.
		alias: [
			{
				find: /^shiki$/,
				replacement: limitedShikiBundle
			}
		]
	},
	build: {
		// Docs Mermaid (`@friendofsvelte/mermaid`) already loads via `import()`; individual
		// diagram chunks (flowchart-ELK ~1.4MB, cynefin, cytoscape, mermaid.core) still exceed
		// Vite’s default 500 kB warning. Raise the limit so the build log only flags unexpected
		// eager regressions — do not treat this as permission to ship huge sync bundles.
		chunkSizeWarningLimit: 1500,
		rollupOptions: {
			onwarn(warning, defaultHandler) {
				// layerchart@2.8.x: unused `curveLinear` import in linkUtils.js (upstream).
				const message = warning.message ?? '';
				if (message.includes('curveLinear') && message.includes('layerchart')) {
					return;
				}
				defaultHandler(warning);
			}
		}
	},
	server: {
		// mkcert certs are local-dev-only (gitignored) and absent during `vite build`
		// (Docker/self-host image build has no dev server to serve). Skip https there instead of crashing.
		...(devHttpsEnabled
			? {
					https: {
						key: fs.readFileSync(devHttpsKeyPath),
						cert: fs.readFileSync(devHttpsCertPath)
					},
					// Align HMR WebSocket with the HTTPS dev origin (avoids failed wss:// then fallback).
					hmr: {
						protocol: 'wss',
						host: 'localhost',
						port: 5173,
						clientPort: 5173
					}
				}
			: {}),
		host: 'localhost',
		port: 5173,
		// Same-origin `/api` in dev so auth cookies set during OAuth match the page origin (HTTPS + port 5173).
		// Without this, `https://localhost:5173` → `http://localhost:3000` is cross-site and refresh cookies are not sent.
		proxy: {
			'/api': {
				target: 'http://localhost:3000',
				changeOrigin: true
			},
			// Local uploads (STORAGE_PROVIDER=local) are served by the backend at /uploads/*
			'/uploads': {
				target: 'http://localhost:3000',
				changeOrigin: true
			}
		}
	},
	css: {
		transformer: 'postcss',
	},
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}', 'src/**/*.export.test.ts']
				}
			}
		]
	}
});
