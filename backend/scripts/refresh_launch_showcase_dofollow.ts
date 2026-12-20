#!/usr/bin/env node
/**
 * Recompute launch showcase product-page dofollow overrides from chart and note rules.
 *
 * Usage (from repo root):
 *   pnpm --filter ./backend db:refresh-launch-showcase-dofollow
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

const { launchShowcaseDofollowService } = await import("../services/index.js");

const result = await launchShowcaseDofollowService.runDailyDofollowRefresh();
console.log(JSON.stringify({ ok: true, ...result }, null, 2));