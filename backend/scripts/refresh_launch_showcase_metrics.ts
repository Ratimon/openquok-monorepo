#!/usr/bin/env node
/**
 * Refresh daily metric snapshots for listed launch showcase posts (X + YouTube).
 *
 * Usage (from repo root):
 *   pnpm --filter ./backend db:refresh-launch-showcase-metrics
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");

function loadEnvFile(relativePath: string): void {
    const fullPath = path.join(backendRoot, relativePath);
    if (!fs.existsSync(fullPath)) return;
    const text = fs.readFileSync(fullPath, "utf8");
    for (const line of text.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eq = trimmed.indexOf("=");
        if (eq <= 0) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }
        if (process.env[key] === undefined) {
            process.env[key] = value;
        }
    }
}

loadEnvFile(".env.development.local");
loadEnvFile(".env");

const { launchShowcaseIngestService } = await import("../services/index.js");

const result = await launchShowcaseIngestService.runDailyMetricRefresh();
console.log(
    JSON.stringify({ ok: true, attempted: result.attempted, refreshed: result.refreshed }, null, 2)
);