import { describe, expect, it } from 'vitest';

import {
	LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL,
	LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_INTRO,
	LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_NOTE,
	LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_RATING
} from '$lib/launch-showcase/constants/launchShowcaseSubmitCommunityGateCopy';

describe('launch showcase submit community gate copy', () => {
	it('mentions preset or custom questions and minimum answer length', () => {
		for (const copy of [
			LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_INTRO,
			LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_NOTE
		]) {
			expect(copy).toMatch(/preset|choose a question|your own/i);
			expect(copy).toMatch(/20/);
		}
	});

	it('describes per-launch gate and showcased post context', () => {
		for (const copy of [
			LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_INTRO,
			LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_NOTE
		]) {
			expect(copy).toMatch(/each time you submit|since your last submission/i);
			expect(copy).toMatch(/showcased post|your own showcased post/i);
		}
		expect(LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_INTRO).toMatch(/your own showcased post/i);
		expect(LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_RATING).toMatch(/someone else/i);
		expect(LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL).toMatch(/showcased social post/i);
		expect(LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_CHART_POST_SUBLABEL).toMatch(/not the business profile/i);
	});

	it('mentions rating notes as an alternate gate path', () => {
		expect(LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_INTRO).toMatch(/rate someone else/i);
		expect(LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_RATING).toMatch(/Helpful/i);
		expect(LAUNCH_SHOWCASE_SUBMIT_GATE_CHECKLIST_RATING).toMatch(/since your last submission/i);
	});
});