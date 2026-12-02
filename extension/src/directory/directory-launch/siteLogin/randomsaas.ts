/** Submit wizard doubles as sign-in (`magic link` or Google). */
export const RANDOMSAAS_LOGIN_URL = 'https://randomsaas.com/submit';

function normalizeLabel(text: string): string {
	return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

function randomsaasMainRoot(doc: Document): ParentNode {
	return doc.querySelector('main') ?? doc.body ?? doc;
}

/** Signed-out nav CTA in the site header (not footer / i18n bundles). */
function hasRandomsaasHeaderSignIn(doc: Document): boolean {
	for (const el of doc.querySelectorAll('header a, nav a, header button, nav button')) {
		if (el.closest('footer, [class*="footer" i]')) continue;
		const label = normalizeLabel(el.textContent ?? '');
		if (label === 'sign in') return true;
	}
	return false;
}

function hasRandomsaasHeaderLogout(doc: Document): boolean {
	for (const el of doc.querySelectorAll('header a, nav a, header button, nav button')) {
		if (el.closest('footer, [class*="footer" i]')) continue;
		const label = normalizeLabel(el.textContent ?? '');
		if (label === 'logout' || label === 'log out') return true;
	}
	return false;
}

/** Product submit wizard on `/submit` when the member session is active. */
function hasRandomsaasSubmitEditor(doc: Document): boolean {
	const main = randomsaasMainRoot(doc);
	if (
		main.querySelector(
			"input[placeholder*='website' i], input[name*='website' i], input[aria-label*='website' i], input[type='url']"
		) &&
		main.querySelector(
			"input[placeholder*='name' i], input[name*='name' i], input[aria-label*='name' i]"
		)
	) {
		return true;
	}
	if (main.querySelector("input[placeholder*='founder' i], input[name*='founder' i]")) {
		return true;
	}
	const text = main.textContent ?? '';
	if (
		/get your tool listed/i.test(text) &&
		main.querySelector("input[type='url'], input[name*='website' i], input[placeholder*='website' i]")
	) {
		return true;
	}
	return false;
}

/**
 * Visible magic-link login card in main content — not translation JSON embedded in the document.
 */
function isRandomsaasAuthGateVisible(doc: Document): boolean {
	const main = randomsaasMainRoot(doc);
	const email = main.querySelector('input[type="email"]');
	if (!email) return false;

	if (hasRandomsaasSubmitEditor(doc)) return false;

	for (const heading of main.querySelectorAll('h1, h2, h3')) {
		if (/^sign in$/i.test((heading.textContent ?? '').trim())) return true;
	}

	for (const btn of main.querySelectorAll('button')) {
		if (/send me a magic link/i.test(btn.textContent ?? '')) return true;
	}

	const description = main.querySelector('p, h2');
	if (description && /get access to the dashboard/i.test(description.textContent ?? '')) {
		return true;
	}

	return false;
}

export function isRandomsaasLoggedIn(doc: Document = document): boolean {
	if (hasRandomsaasSubmitEditor(doc)) return true;
	if (hasRandomsaasHeaderLogout(doc)) return true;

	if (isRandomsaasAuthGateVisible(doc)) return false;
	if (hasRandomsaasHeaderSignIn(doc)) return false;

	return true;
}