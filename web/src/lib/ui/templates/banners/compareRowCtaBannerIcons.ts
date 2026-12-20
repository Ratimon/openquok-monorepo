import type { IconName } from '$data/icons';

import { listPublicDirectoryChannelsForHub } from '$lib/content/constants/channels';
import {
	publicPricingCompareRowLabelIcons,
	type PublicPricingCompareRowLabelIconsOptions
} from '$lib/billing/constants/publicPricingCompareRowLabelIcons';

import type { CompareRowCtaBannerRowId } from '$lib/ui/templates/banners/compareRowCtaBanner.types';

const DEFAULT_DIRECTORY_CHANNELS_BANNER_ICON_LIMIT = 10;

function iconsForDirectoryChannelsBanner(limit: number): IconName[] {
	return listPublicDirectoryChannelsForHub()
		.map((channel) => channel.icon)
		.slice(0, limit);
}

export function compareRowCtaBannerIcons(
	rowId: CompareRowCtaBannerRowId,
	options?: PublicPricingCompareRowLabelIconsOptions
): readonly IconName[] | undefined {
	if (rowId === 'directory_channels') {
		const limit = options?.limit ?? DEFAULT_DIRECTORY_CHANNELS_BANNER_ICON_LIMIT;
		const iconsForRow = iconsForDirectoryChannelsBanner(limit);
		return iconsForRow.length ? iconsForRow : undefined;
	}

	return publicPricingCompareRowLabelIcons(rowId, options);
}