import { describe, expect, it, vi } from 'vitest';

import type {
	ConnectedIntegrationProgrammerModel,
	IntegrationCatalogItemProgrammerModel
} from '$lib/integrations/Integrations.repository.svelte';

import {
	createLaunchShowcaseChannelContextFlight,
	DEFAULT_LAUNCH_SHOWCASE_CHANNEL_LOAD_TIMEOUT_MS,
	loadLaunchShowcaseChannelContext,
	runLaunchShowcaseChannelContextLoad
} from '$lib/launch-showcase/utils/submit/loadLaunchShowcaseChannelContext';

const catalogStub: IntegrationCatalogItemProgrammerModel[] = [
	{
		identifier: 'instagram',
		name: 'Instagram',
		customFields: []
	} as IntegrationCatalogItemProgrammerModel
];

const connectedStub: ConnectedIntegrationProgrammerModel[] = [
	{
		id: 'ig-1',
		internalId: '1',
		name: 'IG',
		identifier: 'instagram',
		picture: null,
		disabled: false,
		editor: 'normal',
		type: 'social',
		inBetweenSteps: false,
		refreshNeeded: false,
		isCustomFields: false,
		display: null,
		time: [],
		changeProfilePicture: false,
		changeNickName: false,
		group: null,
		additionalSettings: '[]'
	}
];

describe('loadLaunchShowcaseChannelContext', () => {
	it('returns empty lists when organizationId is missing', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		const loadId = flight.bump();
		const result = await loadLaunchShowcaseChannelContext({
			organizationId: '',
			integrationsRepository: {
				getCatalog: vi.fn(),
				listConnectedIntegrations: vi.fn()
			},
			loadId,
			flight
		});
		expect(result).toEqual({ ok: true, socialProviders: [], connectedChannels: [] });
	});

	it('returns success with filtered connected channels', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		const loadId = flight.bump();
		const disabled: ConnectedIntegrationProgrammerModel = {
			...connectedStub[0],
			id: 'disabled',
			disabled: true
		};
		const result = await loadLaunchShowcaseChannelContext({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog: vi.fn().mockResolvedValue(catalogStub),
				listConnectedIntegrations: vi.fn().mockResolvedValue([...connectedStub, disabled])
			},
			loadId,
			flight
		});
		expect(result).toEqual({
			ok: true,
			socialProviders: catalogStub,
			connectedChannels: connectedStub
		});
	});

	it('maps repository failures to ok: false', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		const loadId = flight.bump();
		const result = await loadLaunchShowcaseChannelContext({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog: vi.fn().mockRejectedValue(new DOMException('Timed out', 'TimeoutError')),
				listConnectedIntegrations: vi.fn().mockResolvedValue([])
			},
			loadId,
			flight
		});
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error).toContain('timed out');
		}
	});

	it('discards stale loads when a newer load started', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		const firstLoadId = flight.bump();
		flight.bump();
		const result = await loadLaunchShowcaseChannelContext({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog: vi.fn().mockResolvedValue(catalogStub),
				listConnectedIntegrations: vi.fn().mockResolvedValue(connectedStub)
			},
			loadId: firstLoadId,
			flight
		});
		expect(result).toEqual({ ok: false, error: '', stale: true });
	});

	it('discards stale loads when an older in-flight load fails after a newer load started', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		const firstLoadId = flight.bump();
		const resolvers: Array<(value: IntegrationCatalogItemProgrammerModel[]) => void> = [];
		const getCatalog = vi.fn(
			() =>
				new Promise<IntegrationCatalogItemProgrammerModel[]>((resolve) => {
					resolvers.push(resolve);
				})
		);

		const firstPromise = loadLaunchShowcaseChannelContext({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog,
				listConnectedIntegrations: vi.fn().mockResolvedValue(connectedStub)
			},
			loadId: firstLoadId,
			flight
		});

		flight.bump();
		resolvers[0](catalogStub);
		const result = await firstPromise;
		expect(result).toEqual({ ok: false, error: '', stale: true });
	});

	it('passes timeoutMs and throwOnError to both repository reads', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		const loadId = flight.bump();
		const customTimeoutMs = 12_345;
		const getCatalog = vi.fn().mockResolvedValue(catalogStub);
		const listConnectedIntegrations = vi.fn().mockResolvedValue(connectedStub);
		const readOptions = { timeoutMs: customTimeoutMs, throwOnError: true };

		await loadLaunchShowcaseChannelContext({
			organizationId: 'org-1',
			integrationsRepository: { getCatalog, listConnectedIntegrations },
			loadId,
			flight,
			options: { timeoutMs: customTimeoutMs }
		});

		expect(getCatalog).toHaveBeenCalledWith(readOptions);
		expect(listConnectedIntegrations).toHaveBeenCalledWith('org-1', readOptions);
	});

	it('uses default channel load timeout when options omitted', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		const loadId = flight.bump();
		const getCatalog = vi.fn().mockResolvedValue(catalogStub);
		const listConnectedIntegrations = vi.fn().mockResolvedValue([]);
		const expectedOptions = {
			timeoutMs: DEFAULT_LAUNCH_SHOWCASE_CHANNEL_LOAD_TIMEOUT_MS,
			throwOnError: true
		};

		await loadLaunchShowcaseChannelContext({
			organizationId: 'org-1',
			integrationsRepository: { getCatalog, listConnectedIntegrations },
			loadId,
			flight
		});

		expect(getCatalog).toHaveBeenCalledWith(expectedOptions);
		expect(listConnectedIntegrations).toHaveBeenCalledWith('org-1', expectedOptions);
	});

	it('surfaces repository hang as timeout when reads reject with TimeoutError', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		const loadId = flight.bump();
		let rejectList!: (error: DOMException) => void;
		const hangThenTimeout = new Promise<ConnectedIntegrationProgrammerModel[]>((_, reject) => {
			rejectList = reject;
		});

		const loadPromise = loadLaunchShowcaseChannelContext({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog: vi.fn().mockResolvedValue(catalogStub),
				listConnectedIntegrations: vi.fn(() => hangThenTimeout)
			},
			loadId,
			flight,
			options: { timeoutMs: 50 }
		});

		rejectList(new DOMException('Timed out', 'TimeoutError'));
		const result = await loadPromise;
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error).toContain('timed out');
			expect(result.stale).toBeUndefined();
		}
	});
});

describe('runLaunchShowcaseChannelContextLoad', () => {
	it('clears loading and surfaces timeout errors for the UI', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		let loading = false;
		let loadError: string | null = null;
		let providers: IntegrationCatalogItemProgrammerModel[] = [
			{ identifier: 'x' } as IntegrationCatalogItemProgrammerModel
		];
		let connected: ConnectedIntegrationProgrammerModel[] = connectedStub;

		await runLaunchShowcaseChannelContextLoad({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog: vi.fn().mockRejectedValue(new DOMException('Timed out', 'TimeoutError')),
				listConnectedIntegrations: vi.fn().mockResolvedValue(connectedStub)
			},
			flight,
			setLoading: (value) => {
				loading = value;
			},
			setLoadError: (value) => {
				loadError = value;
			},
			applySuccess: (payload) => {
				providers = payload.socialProviders;
				connected = payload.connectedChannels;
			}
		});

		expect(loading).toBe(false);
		expect(loadError).toContain('timed out');
		expect(providers).toEqual([]);
		expect(connected).toEqual([]);
	});

	it('does not clear loading early when an older load finishes after a newer one', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		let loading = false;
		const resolvers: Array<(value: IntegrationCatalogItemProgrammerModel[]) => void> = [];

		const getCatalog = vi.fn(
			() =>
				new Promise<IntegrationCatalogItemProgrammerModel[]>((resolve) => {
					resolvers.push(resolve);
				})
		);

		const firstRun = runLaunchShowcaseChannelContextLoad({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog,
				listConnectedIntegrations: vi.fn().mockResolvedValue([])
			},
			flight,
			setLoading: (value) => {
				loading = value;
			},
			setLoadError: () => {},
			applySuccess: () => {}
		});

		const secondRun = runLaunchShowcaseChannelContextLoad({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog,
				listConnectedIntegrations: vi.fn().mockResolvedValue([])
			},
			flight,
			setLoading: (value) => {
				loading = value;
			},
			setLoadError: () => {},
			applySuccess: () => {}
		});

		expect(loading).toBe(true);
		resolvers[0](catalogStub);
		await firstRun;
		expect(loading).toBe(true);
		resolvers[1](catalogStub);
		await secondRun;
		expect(loading).toBe(false);
	});

	it('does not apply channel data when an older load succeeds after a newer load started', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		const staleCatalog = [
			{ identifier: 'stale' } as IntegrationCatalogItemProgrammerModel
		];
		const freshCatalog = [
			{ identifier: 'fresh' } as IntegrationCatalogItemProgrammerModel
		];
		const resolvers: Array<(value: IntegrationCatalogItemProgrammerModel[]) => void> = [];
		const getCatalog = vi.fn(
			() =>
				new Promise<IntegrationCatalogItemProgrammerModel[]>((resolve) => {
					resolvers.push(resolve);
				})
		);
		let appliedProviders: IntegrationCatalogItemProgrammerModel[] | null = null;

		const firstRun = runLaunchShowcaseChannelContextLoad({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog,
				listConnectedIntegrations: vi.fn().mockResolvedValue([])
			},
			flight,
			setLoading: () => {},
			setLoadError: () => {},
			applySuccess: (payload) => {
				appliedProviders = payload.socialProviders;
			}
		});

		const secondRun = runLaunchShowcaseChannelContextLoad({
			organizationId: 'org-1',
			integrationsRepository: {
				getCatalog,
				listConnectedIntegrations: vi.fn().mockResolvedValue([])
			},
			flight,
			setLoading: () => {},
			setLoadError: () => {},
			applySuccess: (payload) => {
				appliedProviders = payload.socialProviders;
			}
		});

		resolvers[1](freshCatalog);
		await secondRun;
		expect(appliedProviders).toEqual(freshCatalog);

		resolvers[0](staleCatalog);
		await firstRun;
		expect(appliedProviders).toEqual(freshCatalog);
	});

	it('ignores stale load errors without clearing loading for the in-flight newer load', async () => {
		const flight = createLaunchShowcaseChannelContextFlight();
		let loading = false;
		let loadError: string | null = 'prior';
		const catalogResolvers: Array<(value: IntegrationCatalogItemProgrammerModel[]) => void> = [];
		const listRejectors: Array<(error: DOMException) => void> = [];
		const listResolvers: Array<(value: ConnectedIntegrationProgrammerModel[]) => void> = [];

		const getCatalog = vi.fn(
			() =>
				new Promise<IntegrationCatalogItemProgrammerModel[]>((resolve) => {
					catalogResolvers.push(resolve);
				})
		);
		const listConnectedIntegrations = vi.fn(() => {
			const callIndex = listConnectedIntegrations.mock.calls.length;
			if (callIndex === 1) {
				return new Promise<ConnectedIntegrationProgrammerModel[]>((_, reject) => {
					listRejectors.push(reject);
				});
			}
			return new Promise<ConnectedIntegrationProgrammerModel[]>((resolve) => {
				listResolvers.push(resolve);
			});
		});

		const firstRun = runLaunchShowcaseChannelContextLoad({
			organizationId: 'org-1',
			integrationsRepository: { getCatalog, listConnectedIntegrations },
			flight,
			setLoading: (value) => {
				loading = value;
			},
			setLoadError: (value) => {
				loadError = value;
			},
			applySuccess: () => {}
		});

		const secondRun = runLaunchShowcaseChannelContextLoad({
			organizationId: 'org-1',
			integrationsRepository: { getCatalog, listConnectedIntegrations },
			flight,
			setLoading: (value) => {
				loading = value;
			},
			setLoadError: (value) => {
				loadError = value;
			},
			applySuccess: () => {}
		});

		expect(loading).toBe(true);
		expect(loadError).toBeNull();

		catalogResolvers[0](catalogStub);
		listRejectors[0](new DOMException('Timed out', 'TimeoutError'));
		await firstRun;
		expect(loading).toBe(true);
		expect(loadError).toBeNull();

		catalogResolvers[1](catalogStub);
		listResolvers[0]([]);
		await secondRun;
		expect(loading).toBe(false);
	});
});