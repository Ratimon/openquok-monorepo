import type { LaunchShowcaseSubmitGateViewModel } from '$lib/launch-showcase/LaunchShowcaseSubmit.presenter.svelte';

function baseGate(
	overrides: Partial<LaunchShowcaseSubmitGateViewModel> = {}
): LaunchShowcaseSubmitGateViewModel {
	return {
		followSatisfied: true,
		noteSatisfied: false,
		ratingSatisfied: false,
		waived: false,
		canQueue: false,
		noteRequiredAfter: null,
		gateCreditedForResubmit: false,
		...overrides
	};
}

/** Submitter still needs a qualifying note and rating. */
export function GetClosedLaunchShowcaseSubmitGateVmStub(
	overrides: Partial<LaunchShowcaseSubmitGateViewModel> = {}
): LaunchShowcaseSubmitGateViewModel {
	return baseGate(overrides);
}

/** Submitter completed note + rating (or waiver path not used). */
export function GetOpenLaunchShowcaseSubmitGateVmStub(
	overrides: Partial<LaunchShowcaseSubmitGateViewModel> = {}
): LaunchShowcaseSubmitGateViewModel {
	return baseGate({
		noteSatisfied: true,
		ratingSatisfied: true,
		canQueue: true,
		...overrides
	});
}

export function GetNoteOnlyLaunchShowcaseSubmitGateVmStub(): LaunchShowcaseSubmitGateViewModel {
	return baseGate({ noteSatisfied: true });
}

export function GetRatingOnlyLaunchShowcaseSubmitGateVmStub(): LaunchShowcaseSubmitGateViewModel {
	return baseGate({ ratingSatisfied: true });
}