/**
 * Verified public reviews for home and marketing landings (LinkedIn Services + PeerPush).
 *
 * New platforms (Trustpilot, G2, Capterra, etc.): add a visible row here and in
 * PublicTestimonialsSection before extending createPublicTestimonialsSEOSchema
 * (PublicTestimonialSourcePlatform and PLATFORM_PUBLISHER).
 */

import { PEERPUSH_OPENQUOK_LISTING_URL } from '$lib/config/constants/organizationWebProfiles';

export type PublicTestimonialItemId =
	| 'pichaya-puttekulangkura'
	| 'nadthapon-sukeewadthana'
	| 'tea-tonight-app';

export type PublicTestimonialSourcePlatform = 'linkedin' | 'peerpush';

export type PublicTestimonialSource = {
	platform: PublicTestimonialSourcePlatform;
	/** Short label for UI badges (e.g. LinkedIn Services, PeerPush). */
	label: string;
	/** Canonical public URL for the review or listing. */
	reviewUrl: string;
	/** LinkedIn Services category when the platform exposes one. */
	serviceCategory?: string;
};

export type PublicTestimonialItem = {
	id: PublicTestimonialItemId;
	name: string;
	/** Reviewer headline or product handle context. */
	role: string;
	/** Full review body as shown on the source page. */
	quote: string;
	rating: number;
	/** ISO date `YYYY-MM-DD` from the source. */
	datePublished: string;
	/** Path under `web/static` once avatar files ship; omit only for letter fallbacks. */
	avatarSrc?: string;
	/** Verified public profile URL for the reviewer; maps to Review `author` (`Person.url`) in JSON-LD. */
	authorProfileUrl?: string;
	source: PublicTestimonialSource;
};

const LINKEDIN_OPENQUOK_SERVICES_REVIEW_URL =
	'https://www.linkedin.com/services/page/368ab4348a4875b2b3';

export const PUBLIC_OPENQUOK_TESTIMONIALS: readonly PublicTestimonialItem[] = [
	{
		id: 'pichaya-puttekulangkura',
		name: 'Pichaya Puttekulangkura',
		role: 'Senior Software Engineer at Zentry | Co-founder, Drawdy | Claude Code Instructor',
		quote:
			'What makes OpenQuok stand out is how easy it makes managing multiple social media channels with AI. Instead of juggling different platforms and repetitive tasks, users can streamline content creation, scheduling, and publishing through a single workflow, allowing them to focus more on content strategy.',
		rating: 5,
		datePublished: '2026-12-02',
		avatarSrc: '/testimonials/pichaya.webp',
		source: {
			platform: 'linkedin',
			label: 'LinkedIn Services',
			reviewUrl: LINKEDIN_OPENQUOK_SERVICES_REVIEW_URL,
			serviceCategory: 'Social Media Marketing'
		}
	},
	{
		id: 'nadthapon-sukeewadthana',
		name: 'Nadthapon Sukeewadthana',
		role: 'Senior Software Engineer at SCB - Siam Commercial Bank',
		quote:
			'What makes OpenQuok innovative is its ability to connect AI agents with social media workflows, automating content creation, scheduling, and publishing. Its MCP and API integrations make automation flexible, save time, and reduce manual effort while keeping users in control.',
		rating: 5,
		datePublished: '2026-12-01',
		avatarSrc: '/testimonials/nadthapon.webp',
		source: {
			platform: 'linkedin',
			label: 'LinkedIn Services',
			reviewUrl: LINKEDIN_OPENQUOK_SERVICES_REVIEW_URL,
			serviceCategory: 'Social Media Marketing'
		}
	},
	{
		id: 'tea-tonight-app',
		name: '@TeaTonightApp',
		role: 'Product listing on PeerPush',
		quote: 'great idea, amazing design, thanks! good luck!',
		rating: 5,
		datePublished: '2026-09-12',
		avatarSrc: '/testimonials/tea-tonight.webp',
		source: {
			platform: 'peerpush',
			label: 'PeerPush',
			reviewUrl: PEERPUSH_OPENQUOK_LISTING_URL,
			serviceCategory: 'Product listing review'
		}
	}
] as const;