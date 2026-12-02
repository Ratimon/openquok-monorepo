import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { isRandomsaasLoggedIn, RANDOMSAAS_LOGIN_URL } from './randomsaas.js';

describe('isRandomsaasLoggedIn', () => {
	beforeEach(() => {
		document.body.innerHTML = '';
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('returns false when the header Sign in control is present', () => {
		document.body.innerHTML = `<header><nav><a href="/submit">Sign in</a></nav></header>`;
		expect(isRandomsaasLoggedIn()).toBe(false);
	});

	it('returns false on the magic-link auth gate', () => {
		document.body.innerHTML = `
			<main>
				<h3>Sign in</h3>
				<p>Get access to the dashboard and manage your submitted tools.</p>
				<input type="email" />
				<button>Send me a magic link</button>
				<p>Continue with Google</p>
			</main>
		`;
		expect(isRandomsaasLoggedIn()).toBe(false);
	});

	it('returns true when the submit form is present without auth chrome', () => {
		document.body.innerHTML = `
			<main>
				<input name="name" placeholder="Product name" />
				<input name="website" placeholder="Website URL" />
				<textarea name="description"></textarea>
			</main>
		`;
		expect(isRandomsaasLoggedIn()).toBe(true);
	});

	it('returns true on the submit wizard even when i18n bundles mention magic-link copy', () => {
		document.body.innerHTML = `
			<script type="application/json">{"auth":{"login":{"description":"Send me a magic link","google":"Continue with Google"}}}</script>
			<main>
				<h1>Get your tool listed</h1>
				<input name="name" placeholder="Name" />
				<input type="url" placeholder="Website URL" />
				<input name="founder" placeholder="Founder" />
			</main>
			<header><button type="button">B</button></header>
		`;
		expect(isRandomsaasLoggedIn()).toBe(true);
	});

	it('returns true when Logout is visible in the header', () => {
		document.body.innerHTML = `
			<header><nav><button type="button">Logout</button></nav></header>
			<main><a href="/pricing">Pricing</a></main>
		`;
		expect(isRandomsaasLoggedIn()).toBe(true);
	});

	it('uses the reference login URL', () => {
		expect(RANDOMSAAS_LOGIN_URL).toBe('https://randomsaas.com/submit');
	});
});