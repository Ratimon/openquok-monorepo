import { describe, expect, it } from 'vitest';

import {
	getRootPathPublicSkillBuilder,
	getRootPathPublicSkillBuilderChannel
} from '$lib/area-public/constants/getRootPathPublicTools';
import { resolveSkillBuilderPreviewPath } from '$lib/opportunities/utils/resolveSkillBuilderPreviewPath';
import { route } from '$lib/utils/path';

describe('resolveSkillBuilderPreviewPath', () => {
	it('uses the hub for directory launch slugs without Skill Builder recipes', () => {
		expect(resolveSkillBuilderPreviewPath('tinylaunch')).toBe(route(getRootPathPublicSkillBuilder()));
		expect(resolveSkillBuilderPreviewPath('alternativeto')).toBe(route(getRootPathPublicSkillBuilder()));
	});

	it('uses the channel path when Skill Builder has recipes', () => {
		expect(resolveSkillBuilderPreviewPath('threads')).toBe(
			route(getRootPathPublicSkillBuilderChannel('threads'))
		);
	});

	it('uses the hub when channel slug is empty', () => {
		expect(resolveSkillBuilderPreviewPath(null)).toBe(route(getRootPathPublicSkillBuilder()));
		expect(resolveSkillBuilderPreviewPath('   ')).toBe(route(getRootPathPublicSkillBuilder()));
	});
});