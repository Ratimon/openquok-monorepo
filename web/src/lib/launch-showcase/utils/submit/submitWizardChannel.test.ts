import { describe, expect, it } from 'vitest';

import type { ConnectedIntegrationProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';

import { pickSubmitWizardIntegrationForPostUrl } from '$lib/launch-showcase/utils/submit/submitWizardChannel';

function fbChannel(id: string, internalId: string, name: string): ConnectedIntegrationProgrammerModel {
	return {
		id,
		internalId,
		name,
		identifier: 'facebook',
		picture: null,
		disabled: false,
		editor: 'normal',
		type: 'social',
		inBetweenSteps: false,
		refreshNeeded: false,
		isCustomFields: false,
		display: null,
		time: [],
		changeProfilePicture: false,
		changeNickName: false,
		group: null,
		additionalSettings: '[]'
	};
}

describe('pickSubmitWizardIntegrationForPostUrl', () => {
	const postUrl =
		'https://www.facebook.com/permalink.php?story_fbid=pfbid0abc&id=61591368794883';

	it('prefers the Facebook Page whose internalId matches the permalink id', () => {
		const personal = fbChannel('personal', '123456789', 'Rati Montreewat');
		const page = fbChannel('page', '61591368794883', 'Openquok');
		expect(
			pickSubmitWizardIntegrationForPostUrl([personal, page], postUrl, 'personal')
		).toBe('page');
	});

	it('keeps a valid manual selection when no page id is in the URL', () => {
		const a = fbChannel('a', '111', 'A');
		const b = fbChannel('b', '222', 'B');
		expect(pickSubmitWizardIntegrationForPostUrl([a, b], '', 'b')).toBe('b');
	});
});