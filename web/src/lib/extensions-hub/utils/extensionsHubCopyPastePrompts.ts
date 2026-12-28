import { z } from 'zod';

const listingCopyPastePromptSchema = z.object({
	label: z.string().min(1),
	text: z.string().min(1),
	description: z.string().optional()
});

export type ListingCopyPastePrompt = z.infer<typeof listingCopyPastePromptSchema>;

const copyPastePromptsSchema = z.array(listingCopyPastePromptSchema);

/** Hub detail + backfill: `listing.skill_metadata.copy_paste_prompts` in catalog JSON. */
export function parseListingCopyPastePrompts(
	skillMetadata: Record<string, unknown> | null | undefined
): ListingCopyPastePrompt[] {
	const raw = skillMetadata?.copy_paste_prompts;
	const parsed = copyPastePromptsSchema.safeParse(raw);
	return parsed.success ? parsed.data : [];
}