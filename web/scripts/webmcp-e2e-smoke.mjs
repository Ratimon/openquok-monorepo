/**
 * Optional WebMCP / HTTP MCP smoke (requires a running web origin).
 *
 *   WEBMCP_E2E=1 PLAYWRIGHT_BASE_URL=http://localhost:4173 node ./scripts/webmcp-e2e-smoke.mjs
 *
 * Skips with exit 0 when WEBMCP_E2E is unset. Skips when playwright is not installed.
 */
const baseUrl = (process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:4173').replace(/\/$/, '');

async function main() {
	if (!process.env.WEBMCP_E2E) {
		console.log('WEBMCP_E2E unset — skipping WebMCP smoke.');
		return;
	}

	let chromium;
	try {
		({ chromium } = await import('playwright'));
	} catch {
		console.log('playwright not installed — skipping WebMCP smoke (add devDependency to run).');
		return;
	}

	const browser = await chromium.launch({
		headless: true,
		args: ['--enable-features=WebMCPTesting']
	});

	try {
		const page = await browser.newPage();
		const docsUrl = `${baseUrl}/docs/getting-started-for-mcp`;
		const response = await page.goto(docsUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
		if (!response?.ok()) {
			throw new Error(`Failed to load ${docsUrl} (${response?.status()})`);
		}

		const mcpProbe = await page.evaluate(async (origin) => {
			const modelContext = globalThis.document?.modelContext;
			const hasWebMcp = typeof modelContext?.registerTool === 'function';
			let mcpPostOk = false;
			try {
				const res = await fetch(`${origin}/mcp`, {
					method: 'POST',
					headers: {
						accept: 'application/json, text/event-stream',
						'content-type': 'application/json'
					},
					body: JSON.stringify({
						jsonrpc: '2.0',
						id: 1,
						method: 'initialize',
						params: {
							protocolVersion: '2025-03-26',
							capabilities: {},
							clientInfo: { name: 'webmcp-smoke', version: '1.0.0' }
						}
					})
				});
				mcpPostOk = res.ok;
			} catch {
				mcpPostOk = false;
			}
			return { hasWebMcp, mcpPostOk };
		}, baseUrl);

		if (!mcpProbe.mcpPostOk) {
			throw new Error(`HTTP /mcp initialize failed on ${baseUrl}`);
		}

		if (!mcpProbe.hasWebMcp) {
			console.log(
				'HTTP /mcp OK; document.modelContext unavailable in headless Chromium (expected without preview flag).'
			);
		} else {
			console.log('HTTP /mcp OK; document.modelContext detected.');
		}
	} finally {
		await browser.close();
	}
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});