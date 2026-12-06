import type { Editor as TiptapEditor } from '@tiptap/core';
import type { PostMediaProgrammerModel } from '$lib/posts/Post.repository.svelte';

import { postMediaPreviewUrl } from '$lib/posts/utils/composer/mediaDrop';
import { validateComposerInlineImageSrc } from '$lib/ui/components/posts/composer-editor/validateComposerInlineImageSrc';

/** Public http(s) URL for an uploaded attachment suitable for X article HTML. */
export function composerInlineImageUrlFromMedia(
	item: PostMediaProgrammerModel
): string | null {
	const candidate = postMediaPreviewUrl(item);
	return validateComposerInlineImageSrc(candidate);
}

export function insertComposerInlineImage(editor: TiptapEditor, imageUrl: string): boolean {
	const src = validateComposerInlineImageSrc(imageUrl);
	if (!src) return false;
	return editor.chain().focus().setImage({ src }).run();
}