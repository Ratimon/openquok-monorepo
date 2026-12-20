const STORAGE_KEY = 'integrationConnectReturnTo';

export type IntegrationOAuthReturnPayload = {
	path: string;
};

export function normalizeIntegrationOAuthReturnPath(path: string, fallback: string): string {
	const trimmed = path.trim();
	if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//')) {
		return fallback;
	}
	return trimmed.split('#')[0] ?? fallback;
}

export function isIntegrationOAuthAccountHomeReturn(path: string, accountPath: string): boolean {
	const base = path.split('?')[0]?.replace(/\/$/, '') || '';
	const accountBase = accountPath.replace(/\/$/, '');
	return base === accountBase;
}

export function persistIntegrationOAuthReturnTo(path: string): void {
	if (typeof sessionStorage === 'undefined') return;
	const trimmed = path.trim();
	if (!trimmed) return;
	sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ path: trimmed } satisfies IntegrationOAuthReturnPayload));
}

export function consumeIntegrationOAuthReturnTo(): string | null {
	if (typeof sessionStorage === 'undefined') return null;
	const raw = sessionStorage.getItem(STORAGE_KEY);
	if (!raw) return null;
	sessionStorage.removeItem(STORAGE_KEY);
	try {
		const parsed = JSON.parse(raw) as IntegrationOAuthReturnPayload;
		return parsed?.path?.trim() || null;
	} catch {
		return null;
	}
}

/** Prefer query param when present; otherwise use value saved before provider redirect. */
export function resolveIntegrationOAuthReturnTo(
	queryReturnTo: string | null | undefined,
	accountFallback: string
): string {
	if (queryReturnTo?.trim()) {
		return normalizeIntegrationOAuthReturnPath(queryReturnTo, accountFallback);
	}
	const stored = consumeIntegrationOAuthReturnTo();
	if (stored) {
		return normalizeIntegrationOAuthReturnPath(stored, accountFallback);
	}
	return accountFallback;
}