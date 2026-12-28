import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
import type {
	AutoLaunchProductProfileDto,
	BusinessProfileDataFormValues
} from '$lib/auto-launch/auto-launch.types';

export function savePayloadFromBusinessProfile(
	profile: AutoLaunchProductProfileDto
): AutoLaunchProfileSavePayload {
	return {
		name: profile.name,
		tagline: profile.tagline,
		description: profile.description,
		websiteUrl: profile.websiteUrl,
		logoUrl: profile.logoUrl,
		profileData: profile.profileData as BusinessProfileDataFormValues,
		integrationCustomerId: profile.integrationCustomerId
	};
}