import { describe, expect, it } from 'vitest';

import {
	isPublicWebMcpNavigablePath,
	normalizePublicWebMcpNavigateTarget
} from '$lib/webmcp/utils/isPublicWebMcpNavigablePath';

describe('isPublicWebMcpNavigablePath', () => {
	it('allows marketing hubs and home', () => {
		expect(isPublicWebMcpNavigablePath('/')).toBe(true);
		expect(isPublicWebMcpNavigablePath('/channels/x')).toBe(true);
		expect(isPublicWebMcpNavigablePath('/pricing')).toBe(true);
		expect(isPublicWebMcpNavigablePath('/docs/getting-started-for-mcp')).toBe(true);
	});

	it('denies auth and workspace routes', () => {
		expect(isPublicWebMcpNavigablePath('/sign-in')).toBe(false);
		expect(isPublicWebMcpNavigablePath('/account')).toBe(false);
		expect(isPublicWebMcpNavigablePath('/account/settings')).toBe(false);
		expect(isPublicWebMcpNavigablePath('/secret-admin')).toBe(false);
	});

	it('normalizes navigable targets', () => {
		expect(normalizePublicWebMcpNavigateTarget('/channels/linkedin/')).toBe('/channels/linkedin');
		expect(normalizePublicWebMcpNavigateTarget('/account')).toBeNull();
	});
});