import { getRootPathPublicChannel } from '$lib/area-public/constants/getRootPathPublicChannels';
import { BENCHMARK_SLOTS_LAST_REVIEWED } from '$lib/best-time-to-post/constants/benchmarkSlots';
import { BENCHMARK_SLOTS_SOURCE_HREF } from '$lib/best-time-to-post/constants/benchmarkSlotsPublicSource';
import type { ToolSurfaceChannelMeta } from '$lib/content/constants/channels/tool-surfaces/shared/channelToolSurfaceMeta.types';
import { faqLink } from '$lib/content/utils/publicFaqLinks';
import { route } from '$lib/utils/path';

const benchmarkSourceLink = faqLink(
	BENCHMARK_SLOTS_SOURCE_HREF,
	'benchmarkSlots.ts on GitHub'
);

const xChannelLandingLink = faqLink(route(getRootPathPublicChannel('x')), 'X in OpenQuok');

export const xToolSurfaceMeta: ToolSurfaceChannelMeta = {
	slug: 'x',
	platformLabel: 'X',
	docsPath: '/docs/social-integration/x',
	bestTime: {
		metaDescription:
			'X timing starting points for 2026: Tuesday through Thursday, morning and afternoon conversation bands in audience local time. Build a free timing test plan — not a personal peak from X Analytics.',
		hubDescription:
			'Tue–Thu morning, lunch, and afternoon bands plus optional weekend test slots.',
		seoIntroHeading: 'Starter windows to test on X in 2026',
		seoIntroParagraph:
			'Public timing summaries often agree on Tuesday through Thursday for X. They disagree on whether mid-morning or early afternoon wins.',
		seoIntroParagraphs: [
			'Public timing summaries often agree on Tuesday through Thursday for X. They disagree on whether mid-morning or early afternoon wins.',
			'The grid below is a shortlist in your audience’s local clock — not your account’s peak hour. Run each window as a controlled test for one to two weeks, then keep what your analytics show works.'
		],
		highlights: [
			{ title: 'Strongest days', subline: 'Tue–Thu' },
			{ title: 'Morning band', subline: '9–10 AM' },
			{ title: 'Afternoon band', subline: '12–5 PM' }
		],
		officialInsightsHref: 'https://help.x.com/en/using-x/analytics',
		officialInsightsLabel: 'X Help — analytics'
	},
	extraBestTimeFaqItems: [
		{
			title: 'What is the best day to post on X?',
			description:
				'Many public timing summaries put Tuesday through Thursday ahead of other weekdays for X, with Wednesday or Tuesday often leading. Friday is usually weaker for posts you care about. Use the calculator’s three-posts-per-week cadence to lock Tuesday, Wednesday, and Thursday first. Then compare results in X analytics or your OpenQuok workspace.'
		},
		{
			title: 'Why do some X timing guides say morning and others say afternoon?',
			description:
				'Guides measure different signals. A rate-based ranking favors hours when a smaller audience engages deeply. A volume-based ranking favors hours when more people are scrolling. Both can be true at once. Your followers are not the average in any summary — treat morning and afternoon rows in the table as paired tests, not a single answer.'
		},
		{
			title: 'Is Friday or the weekend a good time to post on X?',
			description:
				'Friday is often weaker than Tuesday through Thursday in aggregate timing research. Saturday is commonly the lowest day. Save weekends for casual posts unless your own analytics show otherwise. Weekend rows on this page are optional comparisons when you run daily cadence — not the default for launches or campaigns.'
		},
		{
			title: 'What time zone should I use for X?',
			description:
				'Use your audience’s local clock in the calculator, not your wall clock, when followers concentrate in another region. If your audience spans zones, pick the zone where your best customers or readers live — not simply the largest follower count. For a high-stakes post, block the two hours after publish in that zone so you can reply while the thread is fresh.'
		},
		{
			title: 'Does being online right after I post on X matter?',
			description:
				`Early replies and conversation often help a post more than shifting publish time by thirty minutes. Schedule the tweet in OpenQuok, but plan to answer non-spam replies soon after it goes out. Use follow-up replies in the composer or x.replies in the CLI when you want a reply chain without hand-copying each time. See ${xChannelLandingLink} for scheduling and thread tools.`
		},
		{
			title: 'How did OpenQuok choose these X times?',
			description:
				`We do not download data from X and we do not read your account on this page. Our team reviewed public social-timing reports (about 2025–2026) and picked common X patterns: weekday morning, lunch, and afternoon bands in the audience’s local time. We entered those hours into a fixed timetable in our product (last reviewed ${BENCHMARK_SLOTS_LAST_REVIEWED}). The calculator and the table above read that file. See ${benchmarkSourceLink} for the exact hours.`
		}
	],
	photoEditor: {
		metaDescription:
			'Free X photo editor. Post images at 16:9, 1:1, and header banner presets — export PNG for posts and profile assets.',
		hubDescription: 'Post 16:9, square, and header banner presets.',
		heroLead:
			'Presets include 1600×900 and 1200×675 post images, 1080×1080 square, and 1500×500 header exports.',
		faqTitle: 'What image sizes work on X?',
		faqBodyLead:
			'X displays multiple aspect ratios in the timeline. Use the X preset tab for common post and header export sizes.'
	},
	skillBuilder: {
		metaDescription:
			'Free X skill builder. Tweets, publish-as-article HTML workflows, reply chains, cross-account reposts, and global plugs — export SKILL.md for agents.',
		hubDescription: 'Articles, x.replies, cross-account reposts, and plugs:upsert recipes.',
		heroLead:
			'Pre-loaded X posts:create payloads for tweets and articles, x.replies chains, and plugs:upsert for auto-repost and auto-reply rules.',
		faqTitle: 'How do I build an X agent skill?',
		faqBodyLead:
			'Review recipes on this page, connect X OAuth in OpenQuok, and export SKILL.md matching CLI examples. Article recipes need X Premium on the connected profile.'
	}
};