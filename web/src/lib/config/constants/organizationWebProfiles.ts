/** Third-party review and software listing profiles for OpenQuok (schema.org `sameAs` and About page). */
export type OrganizationWebProfileId = 'g2' | 'peerpush' | 'capterra' | 'trustpilot';

export type OrganizationWebProfile = {
	id: OrganizationWebProfileId;
	label: string;
	defaultUrl: string;
};

/**
 * Git-only defaults for organization listing/review URLs.
 * Not wired to `CONFIG_SCHEMA_MARKETING` in this pass — use {@link getOrganizationWebProfileUrl}.
 */
export const ORGANIZATION_WEB_PROFILES: readonly OrganizationWebProfile[] = [
	{
		id: 'g2',
		label: 'G2',
		defaultUrl: 'https://www.g2.com/sellers/openquok'
	},
	{
		id: 'peerpush',
		label: 'PeerPush',
		defaultUrl: 'https://peerpush.com/p/openquok'
	},
	{
		id: 'capterra',
		label: 'Capterra',
		defaultUrl: 'https://www.capterra.co.uk/software/1107698/openquok'
	},
	{
		id: 'trustpilot',
		label: 'Trustpilot',
		defaultUrl: 'https://www.trustpilot.com/review/openquok.com'
	}
] as const;

/** Trimmed listing URL for a profile; empty string when `defaultUrl` is missing or blank. */
export function getOrganizationWebProfileUrl(profile: OrganizationWebProfile): string {
	const raw = profile.defaultUrl;
	return typeof raw === 'string' ? raw.trim() : '';
}

/** OpenQuok product listing on PeerPush — shared by Organization `sameAs` and Review `publisher.sameAs`. */
export const PEERPUSH_OPENQUOK_LISTING_URL = getOrganizationWebProfileUrl(
	ORGANIZATION_WEB_PROFILES.find((profile) => profile.id === 'peerpush')!
);