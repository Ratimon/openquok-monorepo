import type { ProductProfileComposerFormState } from '$lib/auto-launch/utils/productProfileComposerForm';
import { hydrateComposerFormFromProfile } from '$lib/auto-launch/utils/productProfileComposerForm';

import { GetSuccessfulProductProfileForComposerStub } from '$tests/utils/GetSuccessfulProductProfileForComposerStub';

/** Hydrated composer form state from the Banoffee launch profile fixture. */
export function GetSuccessfulProductProfileComposerFormStateStub(
	overrides: Partial<ProductProfileComposerFormState> = {}
): ProductProfileComposerFormState {
	const base = hydrateComposerFormFromProfile(GetSuccessfulProductProfileForComposerStub());
	return { ...base, ...overrides };
}