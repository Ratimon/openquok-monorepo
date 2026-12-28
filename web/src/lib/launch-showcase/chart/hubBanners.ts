import type { CompareRowCtaBannerRow } from '$lib/ui/templates/banners/compareRowCtaBanner.types';

import { getRootPathPublicDirectorySubmissionTool } from '$lib/area-public/constants/getRootPathPublicDirectorySubmissionTool';
import { getRootPathPublicSocialAutopilotLanding } from '$lib/area-public/constants/getRootPathPublicSocialAutopilotLanding';
import { route } from '$lib/utils/path';

export const SOCIAL_CHART_BANNER_COMPARE_ROW_ICON_LIMIT = 10;

const SOCIAL_CHART_SCHEDULER_BANNER_COMPARE_ROW = {
	label: 'Social channels',
	rowId: 'channels'
} as const satisfies CompareRowCtaBannerRow;

const SOCIAL_CHART_AUTO_SUBMIT_BANNER_COMPARE_ROW = {
	label: 'Directory channels',
	rowId: 'directory_channels'
} as const satisfies CompareRowCtaBannerRow;

export const SOCIAL_CHART_SCHEDULER_BANNER = {
	title: 'Social scheduling for teams',
	description:
		'Want SaaS or a full enterprise solution?.',
	ctaText: 'Run your social media on autopilot',
	ctaHref: route(getRootPathPublicSocialAutopilotLanding()),
	compareRow: SOCIAL_CHART_SCHEDULER_BANNER_COMPARE_ROW
};

const directorySubmissionToolPath = route(getRootPathPublicDirectorySubmissionTool());

export const SOCIAL_CHART_AUTO_SUBMIT_BANNER = {
	title: 'Directory submission tool',
	description:
		'Backlinks from launch directories add up when you spread submits like a human. One profile, extension autofill, DR tracking—you approve every form.',
	ctaText: 'How it works',
	ctaHref: `${directorySubmissionToolPath}#directory-submission-process`,
	compareRow: SOCIAL_CHART_AUTO_SUBMIT_BANNER_COMPARE_ROW
};