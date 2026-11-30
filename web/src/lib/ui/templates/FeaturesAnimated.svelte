<script lang="ts">
	import type { FeaturesAnimatedModel } from '$lib/content/constants/agents';

	import { onMount } from 'svelte';
	import { Motion } from 'svelte-motion';

	import { DEFAULT_LLM_MODELS } from '$lib/content/constants/agents';
	import { icons } from '$data/icons';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';

	type Props = {
		models?: FeaturesAnimatedModel[];
		autoplay?: boolean;
		autoplayIntervalMs?: number;
		ariaLabel?: string;
	};

	let {
		models = DEFAULT_LLM_MODELS,
		autoplay = true,
		autoplayIntervalMs = 4500,
		ariaLabel = 'LLM model selection preview'
	}: Props = $props();

	let active = $state(0);

	const activeModel = $derived(models[active] ?? models[0]);

	function handleNext() {
		if (models.length === 0) return;
		active = (active + 1) % models.length;
	}

	function handlePrev() {
		if (models.length === 0) return;
		active = (active - 1 + models.length) % models.length;
	}

	onMount(() => {
		if (!autoplay || models.length <= 1) return;

		const interval = setInterval(handleNext, autoplayIntervalMs);
		return () => clearInterval(interval);
	});
</script>

<div
	class="flex h-auto min-h-full w-full flex-col rounded-xl border border-base-content/10 bg-base-100 p-4 shadow-lg sm:p-5"
	role="region"
	aria-label={ariaLabel}
>
	<div class="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 sm:gap-6">
		<div class="flex flex-col items-center gap-3 sm:gap-4">
			{#key active}
				<Motion
					initial={{ y: -8, opacity: 0 }}
					animate={{ y: 0, opacity: 1 }}
					exit={{ y: 8, opacity: 0 }}
					transition={{ duration: 0.2, ease: 'easeInOut' }}
					let:motion
				>
					<h3 use:motion class="text-center text-lg font-bold text-base-content sm:text-xl">
						{#if activeModel.href}
							<a
								href={activeModel.href}
								class="text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
							>
								{activeModel.name}
							</a>
						{:else}
							{activeModel.name}
						{/if}
					</h3>
				</Motion>
			{/key}

			<div class="relative mx-auto h-36 w-full max-w-[200px] sm:mx-0 sm:max-w-[220px]">
				{#key active}
					<Motion
						initial={{ opacity: 0, scale: 0.92 }}
						animate={{ opacity: 1, scale: 1, y: [0, -24, 0] }}
						exit={{ opacity: 0, scale: 0.92 }}
						transition={{ duration: 0.35, ease: 'easeInOut' }}
						let:motion
					>
						<div use:motion class="absolute inset-0 origin-bottom">
							<div
								class="flex size-full items-center justify-center rounded-2xl border border-base-content/10 shadow-md {activeModel.containerClass ??
									'bg-base-200'}"
							>
								{#if activeModel.logoSrc}
									<img
										src={activeModel.logoSrc}
										alt=""
										class="size-14 rounded-xl object-contain"
										width="56"
										height="56"
										loading="lazy"
										decoding="async"
									/>
								{:else}
									<AbstractIcon
										name={activeModel.iconName}
										class={activeModel.iconClass ?? 'size-12 text-base-content'}
										width="56"
										height="56"
									/>
								{/if}
							</div>
						</div>
					</Motion>
				{/key}
			</div>

			{#key active}
				<Motion
					initial={{ y: 8, opacity: 0 }}
					animate={{ y: 0, opacity: 1 }}
					exit={{ y: -8, opacity: 0 }}
					transition={{ duration: 0.2, ease: 'easeInOut' }}
					let:motion
				>
					<p use:motion class="text-center text-sm text-base-content/60">
						{activeModel.provider}
					</p>
				</Motion>
			{/key}
		</div>

		<div class="flex flex-col gap-4">
			<Motion
				initial={{ y: 20, opacity: 0 }}
				animate={{ y: 0, opacity: 1 }}
				exit={{ y: -20, opacity: 0 }}
				transition={{ duration: 0.2, ease: 'easeInOut' }}
				let:motion
			>
				<div use:motion>
					{#key active}
						<p class="text-sm leading-relaxed text-base-content/80 sm:text-base">
							{#each activeModel.description.split(' ') as word, wordIndex (wordIndex)}
								<Motion
									initial={{ filter: 'blur(10px)', opacity: 0, y: 5 }}
									animate={{ filter: 'blur(0px)', opacity: 1, y: 0 }}
									transition={{
										duration: 0.2,
										ease: 'easeInOut',
										delay: 0.02 * wordIndex
									}}
									let:motion
								>
									<span use:motion class="inline-block">
										{word}&nbsp;
									</span>
								</Motion>
							{/each}
						</p>
					{/key}
				</div>
			</Motion>

			<div class="flex gap-3">
				<button
					type="button"
					class="flex size-8 items-center justify-center rounded-full bg-base-200 text-base-content/70 transition-colors hover:bg-base-300 hover:text-base-content"
					aria-label="Previous model"
					onclick={handlePrev}
				>
					<AbstractIcon
						name={icons.ArrowLeft.name}
						class="size-4"
						width="16"
						height="16"
					/>
				</button>
				<button
					type="button"
					class="flex size-8 items-center justify-center rounded-full bg-base-200 text-base-content/70 transition-colors hover:bg-base-300 hover:text-base-content"
					aria-label="Next model"
					onclick={handleNext}
				>
					<AbstractIcon
						name={icons.ArrowRight.name}
						class="size-4"
						width="16"
						height="16"
					/>
				</button>
			</div>
		</div>
	</div>
</div>
