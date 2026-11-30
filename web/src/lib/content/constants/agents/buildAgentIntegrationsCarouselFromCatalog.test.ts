import { describe, expect, it } from 'vitest';

import {
	DEFAULT_AGENT_INTEGRATIONS,
	DEFAULT_DIRECTORY_AGENT_INTEGRATIONS
} from '$lib/content/constants/agents/buildAgentIntegrationsCarouselFromCatalog';
import { getRootPathPublicCreatorBuildingBlock } from '$lib/area-public/constants/getRootPathPublicCreators';
import { route } from '$lib/utils/path';

describe('buildAgentIntegrationsCarouselFromCatalog', () => {
	it('social integrate carousel lists catalog studio skills with creator URLs', () => {
		expect(DEFAULT_AGENT_INTEGRATIONS).toHaveLength(3);

		const documentaryHref = route(
			getRootPathPublicCreatorBuildingBlock(
				'openquok',
				'openquok-documentary-animation-documentary-studio'
			)
		);
		const explainerHref = route(
			getRootPathPublicCreatorBuildingBlock('openquok', 'openquok-explainer-map-channel-studio')
		);
		const capcutHref = route(
			getRootPathPublicCreatorBuildingBlock('openquok', 'capcut-edit')
		);

		expect(DEFAULT_AGENT_INTEGRATIONS[0]?.href).toBe(documentaryHref);
		expect(DEFAULT_AGENT_INTEGRATIONS[1]?.href).toBe(explainerHref);
		expect(DEFAULT_AGENT_INTEGRATIONS[2]?.href).toBe(capcutHref);
		expect(DEFAULT_AGENT_INTEGRATIONS[0]?.provider).toBe('Official skill');
	});

	it('directory integrate carousel keeps directory-launch copy on openquok-core', () => {
		expect(DEFAULT_DIRECTORY_AGENT_INTEGRATIONS[2]?.description).toContain(
			'openquok-directory-launch'
		);
		expect(DEFAULT_DIRECTORY_AGENT_INTEGRATIONS[0]?.description).toMatch(
			/directory launches|My Products/i
		);
	});
});