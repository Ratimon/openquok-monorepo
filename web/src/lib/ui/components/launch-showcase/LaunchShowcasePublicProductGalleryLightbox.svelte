<script lang="ts">
	import { icons } from '$data/icons';

	import * as Carousel from '$lib/ui/carousel';
	import type { CarouselAPI } from '$lib/ui/carousel';
	import * as Dialog from '$lib/ui/dialog';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		open?: boolean;
		urls: string[];
		initialIndex?: number;
		productName: string;
	};

	let { open = $bindable(false), urls, initialIndex = 0, productName }: Props = $props();

	let carouselApi = $state<CarouselAPI | undefined>(undefined);
	let selectedIndex = $state(0);
	let galleryWasOpen = false;

	const slideCount = $derived(urls.length);
	const carouselOpts = $derived({
		align: 'center' as const,
		loop: slideCount > 1
	});

	function clampIndex(index: number): number {
		if (slideCount <= 0) return 0;
		return Math.min(Math.max(0, index), slideCount - 1);
	}

	function scrollCarouselTo(index: number): void {
		if (!carouselApi || slideCount === 0) return;
		const clamped = clampIndex(index);
		carouselApi.scrollTo(clamped, true);
		selectedIndex = clamped;
	}

	function onCarouselInit(api: CarouselAPI): void {
		carouselApi = api;
		queueMicrotask(() => scrollCarouselTo(selectedIndex));
	}

	$effect(() => {
		if (!open) {
			galleryWasOpen = false;
			carouselApi = undefined;
			return;
		}

		const justOpened = !galleryWasOpen;
		galleryWasOpen = true;
		if (justOpened) {
			selectedIndex = clampIndex(initialIndex);
			if (carouselApi) {
				queueMicrotask(() => scrollCarouselTo(selectedIndex));
			}
		}
	});

	$effect(() => {
		if (!open || !carouselApi) return;
		const onSelect = (): void => {
			selectedIndex = carouselApi!.selectedScrollSnap();
		};
		onSelect();
		carouselApi.on('select', onSelect);
		return () => {
			carouselApi?.off('select', onSelect);
		};
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		showCloseButton={false}
		class={cn(
			'!fixed !inset-0 !top-0 !left-0 !h-dvh !w-dvw !max-w-none !translate-x-0 !translate-y-0',
			'flex flex-col items-center justify-center gap-0 border-0 bg-transparent p-4 pt-14 shadow-none sm:p-8 sm:pt-16',
			'z-[100] duration-200'
		)}
		onOpenAutoFocus={(event) => event.preventDefault()}
	>
		<button
			type="button"
			class="absolute top-4 right-4 z-[110] flex h-10 w-10 items-center justify-center rounded-full border border-base-100/25 bg-base-content/50 text-base-100 backdrop-blur-sm transition hover:bg-base-content/65 sm:top-6 sm:right-6"
			aria-label="Close gallery"
			onclick={() => {
				open = false;
			}}
		>
			<AbstractIcon name={icons.X2.name} width="20" height="20" aria-hidden="true" />
		</button>

		{#if open && slideCount > 0}
			{#if slideCount === 1}
				<div class="z-[105] w-full max-w-5xl px-2">
					<div
						class="overflow-hidden rounded-2xl border border-base-100/20 bg-base-100 shadow-2xl"
					>
						<img
							src={urls[0]}
							alt="{productName} screenshot"
							class="mx-auto max-h-[min(78vh,52rem)] w-full object-contain"
						/>
					</div>
				</div>
			{:else}
			<div class="z-[105] w-full max-w-5xl px-2 sm:px-14">
				<Carousel.Root class="w-full" opts={carouselOpts} setApi={onCarouselInit}>
					<Carousel.Content class="-ms-0">
						{#each urls as url, index (url + index)}
							<Carousel.Item class="w-full basis-full ps-0">
								<div
									class="overflow-hidden rounded-2xl border border-base-100/20 bg-base-100 shadow-2xl"
								>
									<img
										src={url}
										alt="{productName} screenshot {index + 1} of {slideCount}"
										class="mx-auto max-h-[min(78vh,52rem)] w-full object-contain"
									/>
								</div>
							</Carousel.Item>
						{/each}
					</Carousel.Content>
					{#if slideCount > 1}
						<Carousel.Previous
							class="!-left-2 z-[110] border-base-100/30 bg-base-100/95 text-base-content shadow-lg hover:bg-base-100 disabled:opacity-40 sm:!-left-4"
						/>
						<Carousel.Next
							class="!-right-2 z-[110] border-base-100/30 bg-base-100/95 text-base-content shadow-lg hover:bg-base-100 disabled:opacity-40 sm:!-right-4"
						/>
					{/if}
				</Carousel.Root>
			</div>

				<div class="z-[105] mt-4 flex justify-center gap-2">
					{#each urls as _, dotIndex (dotIndex)}
						<button
							type="button"
							class={cn(
								'h-2.5 w-2.5 rounded-full transition',
								dotIndex === selectedIndex
									? 'bg-base-100'
									: 'bg-base-100/35 hover:bg-base-100/60'
							)}
							aria-label="Go to screenshot {dotIndex + 1}"
							aria-current={dotIndex === selectedIndex ? 'true' : undefined}
							onclick={() => scrollCarouselTo(dotIndex)}
						></button>
					{/each}
				</div>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>