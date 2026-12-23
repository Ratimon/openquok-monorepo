import { getRootPathPublicCharts } from '$lib/area-public/constants/getRootPathPublicCharts';
import { getRootPathPublicClaimSegment } from '$lib/area-public/constants/getRootPathPublicClaim';
import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
import { route } from '$lib/utils/path';

const PUBLIC_LAUNCH_DIRECTORY_ROOTS = [
	route(getRootPathPublicProducts()),
	route(getRootPathPublicCharts()),
	route(getRootPathPublicSubmit()),
	route(getRootPathPublicClaimSegment())
] as const;

/** Public routes that use the launch directory (lemonade) theme instead of forest. */
export function isLaunchDirectoryPublicPathname(pathname: string): boolean {
	const path = pathname.replace(/\/$/, '') || '/';
	if (path === '/') return true;
	return PUBLIC_LAUNCH_DIRECTORY_ROOTS.some(
		(root) => path === root || path.startsWith(`${root}/`)
	);
}