<script lang="ts">
	import { ContentEditor } from '$lib/ui/editor';
	import { stripInlineImagesFromRichHtml } from '$lib/utils/stripInlineImagesFromRichHtml';
	import { stripLinksFromRichHtml } from '$lib/utils/stripLinksFromRichHtml';

	import Button from '$lib/ui/buttons/Button.svelte';
	import { Textarea } from '$lib/ui/textarea';

	type EditorMode = 'visual' | 'html';

	type Props = {
		value: string;
		onChange: (value: string) => void;
		placeholder?: string;
		textareaId?: string;
		class?: string;
		userId?: string;
		/** Reserved for non-blog inline image storage; not wired in ContentEditor yet. */
		inlineImageBucket?: string;
		beforeInlineImageAction?: () => boolean;
		/** When false, toolbar image actions are hidden and `<img>` is stripped from HTML. */
		enableInlineImages?: boolean;
		/** When false, the link control is hidden and `<a>` tags are stripped from HTML. */
		enableLinks?: boolean;
		linkPlaceholder?: string;
	};

	let {
		value,
		onChange,
		placeholder = 'Enter HTML or use Visual to insert links',
		textareaId,
		class: className = '',
		userId = '',
		inlineImageBucket: _inlineImageBucket,
		beforeInlineImageAction,
		enableInlineImages = true,
		enableLinks = true,
		linkPlaceholder = 'https://example.com'
	}: Props = $props();

	function sanitizeHtml(next: string): string {
		let sanitized = next;
		if (!enableInlineImages) {
			sanitized = stripInlineImagesFromRichHtml(sanitized);
		}
		if (!enableLinks) {
			sanitized = stripLinksFromRichHtml(sanitized);
		}
		return sanitized;
	}

	function emitChange(next: string) {
		onChange(sanitizeHtml(next));
	}

	let mode = $state<EditorMode>('visual');
	let htmlSource = $state('');
	let editorRef: ContentEditor | undefined = $state();

	function switchMode(next: EditorMode) {
		if (next === mode) return;
		if (next === 'html') {
			htmlSource = sanitizeHtml(editorRef?.getCurrentContent?.() ?? value ?? '');
		} else {
			const sanitized = sanitizeHtml(htmlSource);
			htmlSource = sanitized;
			emitChange(sanitized);
		}
		mode = next;
	}

	function commitHtmlSource() {
		const sanitized = sanitizeHtml(htmlSource);
		if (sanitized !== htmlSource) {
			htmlSource = sanitized;
		}
		emitChange(sanitized);
	}
</script>

<div class="flex flex-col gap-2 {className}">
	<div class="flex items-center gap-2">
		<Button
			type="button"
			variant={mode === 'visual' ? 'primary' : 'outline'}
			size="sm"
			onclick={() => switchMode('visual')}
		>
			Visual
		</Button>
		<Button
			type="button"
			variant={mode === 'html' ? 'primary' : 'outline'}
			size="sm"
			onclick={() => switchMode('html')}
		>
			HTML source
		</Button>
	</div>
	{#if mode === 'visual'}
		<ContentEditor
			bind:this={editorRef}
			content={value}
			onChange={emitChange}
			outputType="html"
			showMenu={true}
			{userId}
			{beforeInlineImageAction}
			{enableInlineImages}
			{enableLinks}
			{linkPlaceholder}
			{placeholder}
			class="prose-sm min-h-24 text-sm"
		/>
	{:else}
		<Textarea
			id={textareaId}
			class="min-h-32 font-mono text-sm"
			{placeholder}
			value={htmlSource}
			oninput={(e) => {
				htmlSource = e.currentTarget.value;
				emitChange(e.currentTarget.value);
			}}
			onblur={commitHtmlSource}
		/>
	{/if}
</div>
