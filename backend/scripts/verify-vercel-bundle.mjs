#!/usr/bin/env node
/**
 * Fail the Vercel build if the serverless CJS bundle still externalizes parse5 v8 (ESM-only).
 * parse5@8 breaks `require()` on Vercel; backend must bundle v7 or resolve v7's CJS entry at runtime.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const bundlePaths = [
	path.join(root, "..", "api", "index.js"),
	path.join(root, "..", "api", "[[...path]].js"),
];

const failures = [];

for (const bundlePath of bundlePaths) {
	let source;
	try {
		source = readFileSync(bundlePath, "utf8");
	} catch {
		failures.push(`missing bundle: ${path.relative(path.join(root, ".."), bundlePath)}`);
		continue;
	}

	if (/parse5@8(?:\.0\.0)?/i.test(source)) {
		failures.push(`${path.basename(bundlePath)}: references parse5@8 in the bundle`);
	}

	// Bare runtime require of the package (not fully inlined / wrong tsup graph).
	if (/(?:^|[^\w])require\(\s*['"]parse5['"]\s*\)/m.test(source)) {
		failures.push(
			`${path.basename(bundlePath)}: contains require("parse5") — bundle parse5 v7 or pin pnpm to 7.3.0`,
		);
	}
}

if (failures.length > 0) {
	console.error("[verify-vercel-bundle] Backend serverless bundle checks failed:\n");
	for (const line of failures) {
		console.error(`  - ${line}`);
	}
	process.exit(1);
}

console.log("[verify-vercel-bundle] OK — api bundles do not reference parse5@8 or bare require(parse5)");