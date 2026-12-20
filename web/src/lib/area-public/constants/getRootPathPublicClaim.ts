export function getRootPathPublicClaimSegment(): string {
	return 'claim';
}

export function getRootPathPublicClaim(claimId: string): string {
	return `${getRootPathPublicClaimSegment()}/${claimId}`;
}