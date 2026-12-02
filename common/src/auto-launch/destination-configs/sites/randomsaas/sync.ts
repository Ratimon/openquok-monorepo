import type { ExtensionConfigDerivationBySlug } from '../../extensionConfigDerivation.js';

export const RANDOMSAAS_SITE_KEY = 'randomsaas' as const;

export const RANDOMSAAS_EXTENSION_CONFIG_DERIVATIONS = {
	'randomsaas-free-listing': {
		kind: 'pricing-queue',
		baseProviderSlug: 'randomsaas-premium-listing',
	},
} satisfies ExtensionConfigDerivationBySlug;