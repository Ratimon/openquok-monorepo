import { describe, expect, it } from 'vitest';

import { FEATURES_GRID_HOME_ROWS } from '$data/landing-home-features-grid';
import { HERO_DIRECTORY_PLATFORMS } from '$data/landing-directory-platforms';
import {
	FEATURES_GRID_SOCIAL_ROWS,
	HERO_BROWSER_EXTENSION_PLATFORMS,
	HERO_DRAFT_HANDOFF_PLATFORMS,
	HERO_SOCIAL_PLATFORMS,
	featuresGridPlatformsForRow,
	resolveLandingSocialPlatformChannelSlug
} from '$data/landing-social-platforms';

describe('FEATURES_GRID_SOCIAL_ROWS', () => {
	it('splits home hero icon rows into scheduled social and extended (draft + directory)', () => {
		expect(HERO_SOCIAL_PLATFORMS.map((platform) => platform.id)).not.toContain('reddit');
		expect(HERO_DRAFT_HANDOFF_PLATFORMS.map((platform) => platform.id)).toEqual(['reddit']);
		expect(HERO_DIRECTORY_PLATFORMS.map((platform) => platform.id)).toEqual([
			'peerpush',
			'uneed',
			'open-launch',
			'tinylaunch',
			'fazier',
			'devhunt',
			'nick-launches',
			'indiehub',
			'alternativeto',
			'startupinspire',
			'trustpilot',
			'randomsaas'
		]);
		expect([...HERO_DRAFT_HANDOFF_PLATFORMS, ...HERO_DIRECTORY_PLATFORMS].map((p) => p.id)).toEqual(
			[
				'reddit',
				'peerpush',
				'uneed',
				'open-launch',
				'tinylaunch',
				'fazier',
				'devhunt',
				'nick-launches',
				'indiehub',
				'alternativeto',
				'startupinspire',
				'trustpilot',
				'randomsaas'
			]
		);
		expect(HERO_BROWSER_EXTENSION_PLATFORMS.map((platform) => platform.id)).toEqual([
			'skool',
			'reddit',
			'peerpush',
			'uneed',
			'open-launch',
			'tinylaunch',
			'fazier',
			'devhunt',
			'nick-launches',
			'indiehub',
			'alternativeto',
			'startupinspire',
			'trustpilot',
			'randomsaas'
		]);
	});

	it('uses balanced row counts (4 + 4 + 4)', () => {
		const counts = FEATURES_GRID_SOCIAL_ROWS.map((row) => row.platformIds.length);
		expect(counts).toEqual([4, 4, 4]);
	});

	it('maps instagram tile ids to the instagram channel slug', () => {
		const standalone = featuresGridPlatformsForRow(['instagram-standalone'])[0];
		expect(standalone).toBeDefined();
		expect(resolveLandingSocialPlatformChannelSlug(standalone!)).toBe('instagram');
	});

	it('balances home grid as 4 + 5 + 14 with directory tiles in the stack', () => {
		const counts = FEATURES_GRID_HOME_ROWS.map((row) => row.platformIds.length);
		expect(counts).toEqual([4, 5, 14]);
		const ids = FEATURES_GRID_HOME_ROWS.flatMap((row) => row.platformIds);
		expect(ids).toContain('peerpush');
		expect(ids).toContain('uneed');
		expect(ids).toContain('open-launch');
		expect(ids).toContain('tinylaunch');
		expect(ids).toContain('fazier');
		expect(ids).toContain('devhunt');
		expect(ids).toContain('nick-launches');
		expect(ids).toContain('indiehub');
		expect(ids).toContain('alternativeto');
		expect(ids).toContain('startupinspire');
		expect(ids).toContain('trustpilot');
		expect(ids).toContain('randomsaas');
		expect(ids.filter((id) => id === 'peerpush').length).toBe(1);
		expect(new Set(ids).size).toBe(23);
	});
});
