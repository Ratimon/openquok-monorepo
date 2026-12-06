import { Image } from '@tiptap/extension-image';

import { validateComposerInlineImageSrc } from '$lib/ui/components/posts/composer-editor/validateComposerInlineImageSrc';

/** Inline `<img>` blocks for X long-form articles in the social composer. */
export const ComposerInlineImage = Image.extend({
	addAttributes() {
		return {
			...this.parent?.(),
			src: {
				default: null,
				parseHTML: (element) => element.getAttribute('src'),
				renderHTML: (attributes) =>
					attributes.src ? { src: attributes.src } : {}
			}
		};
	},

	parseHTML() {
		return [
			{
				tag: 'img[src]',
				getAttrs: (node) => {
					if (!(node instanceof HTMLImageElement)) return false;
					const href = validateComposerInlineImageSrc(node.getAttribute('src') ?? '');
					return href ? { src: href } : false;
				}
			}
		];
	}
}).configure({
	allowBase64: false,
	inline: false,
	HTMLAttributes: {
		class: 'composer-inline-image'
	}
});