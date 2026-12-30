export type LaunchShowcaseConfig = {
	endpoints: {
		getChart: string;
		listProducts: string;
		listProductTags: string;
		getProductBySlug: (slug: string) => string;
		getProductByPreviewToken: (token: string) => string;
		slugAvailability: string;
		entries: string;
		submitGate: string;
		queueEntry: (entryId: string) => string;
		deleteWorkspaceEntry: (entryId: string) => string;
		importPostToEntry: (entryId: string) => string;
		deleteListedShowcasePost: (entryId: string, showcasePostId: string) => string;
		previewOwnedPost: string;
		adminEntries: string;
		adminReviewEntry: (entryId: string) => string;
		followEntry: (entryId: string) => string;
		postGroupNotes: (postGroupId: string) => string;
		rateNote: (noteId: string) => string;
		workspaceSettings: string;
		ownerOverview: (slug: string) => string;
		creatorTopPosts: (username: string) => string;
		creatorHelpfulNotes: (username: string) => string;
		getPublicClaim: (claimId: string) => string;
		adminClaims: string;
		adminMarkClaimSent: (claimId: string) => string;
		entryPreviewShare: (entryId: string) => string;
		listProductReviews: (slug: string) => string;
		upsertProductReview: (slug: string) => string;
		replyProductReview: (reviewId: string) => string;
		reportProductReview: (reviewId: string) => string;
		listProductUpdates: (slug: string) => string;
		createProductUpdate: (entryId: string) => string;
		patchProductUpdate: (updateId: string) => string;
		deleteProductUpdate: (updateId: string) => string;
		likeProductUpdate: (updateId: string) => string;
		createProductUpdateComment: (updateId: string) => string;
		createProductUpdateCommentReply: (commentId: string) => string;
		likeProductUpdateComment: (commentId: string) => string;
		postEmbed: string;
	};
};

export const launchShowcaseConfig: LaunchShowcaseConfig = {
	endpoints: {
		getChart: '/api/v1/launch-showcase/chart',
		listProducts: '/api/v1/launch-showcase/products',
		listProductTags: '/api/v1/launch-showcase/products/tags',
		getProductBySlug: (slug) => `/api/v1/launch-showcase/products/${encodeURIComponent(slug)}`,
		getProductByPreviewToken: (token) =>
			`/api/v1/launch-showcase/products/preview/${encodeURIComponent(token)}`,
		slugAvailability: '/api/v1/launch-showcase/entries/slug-availability',
		entries: '/api/v1/launch-showcase/entries',
		submitGate: '/api/v1/launch-showcase/entries/submit-gate',
		queueEntry: (entryId) => `/api/v1/launch-showcase/entries/${encodeURIComponent(entryId)}/queue`,
		deleteWorkspaceEntry: (entryId) =>
			`/api/v1/launch-showcase/entries/${encodeURIComponent(entryId)}`,
		importPostToEntry: (entryId) =>
			`/api/v1/launch-showcase/entries/${encodeURIComponent(entryId)}/import-post`,
		deleteListedShowcasePost: (entryId, showcasePostId) =>
			`/api/v1/launch-showcase/entries/${encodeURIComponent(entryId)}/showcase-posts/${encodeURIComponent(showcasePostId)}`,
		previewOwnedPost: '/api/v1/launch-showcase/entries/preview-owned-post',
		adminEntries: '/api/v1/launch-showcase/admin/entries',
		adminReviewEntry: (entryId) =>
			`/api/v1/launch-showcase/admin/entries/${encodeURIComponent(entryId)}/review`,
		followEntry: (entryId) =>
			`/api/v1/launch-showcase/entries/${encodeURIComponent(entryId)}/follow`,
		postGroupNotes: (postGroupId) =>
			`/api/v1/launch-showcase/post-groups/${encodeURIComponent(postGroupId)}/notes`,
		rateNote: (noteId) => `/api/v1/launch-showcase/notes/${encodeURIComponent(noteId)}/ratings`,
		workspaceSettings: '/api/v1/launch-showcase/workspace-settings',
		ownerOverview: (slug) =>
			`/api/v1/launch-showcase/owner/${encodeURIComponent(slug)}/overview`,
		creatorTopPosts: (username) =>
			`/api/v1/launch-showcase/creators/${encodeURIComponent(username)}/top-posts`,
		creatorHelpfulNotes: (username) =>
			`/api/v1/launch-showcase/creators/${encodeURIComponent(username)}/helpful-notes`,
		getPublicClaim: (claimId) =>
			`/api/v1/launch-showcase/claims/${encodeURIComponent(claimId)}`,
		adminClaims: '/api/v1/launch-showcase/admin/claims',
		adminMarkClaimSent: (claimId) =>
			`/api/v1/launch-showcase/admin/claims/${encodeURIComponent(claimId)}/sent`,
		entryPreviewShare: (entryId) =>
			`/api/v1/launch-showcase/entries/${encodeURIComponent(entryId)}/preview-share`,
		listProductReviews: (slug) =>
			`/api/v1/launch-showcase/products/${encodeURIComponent(slug)}/reviews`,
		upsertProductReview: (slug) =>
			`/api/v1/launch-showcase/products/${encodeURIComponent(slug)}/reviews`,
		replyProductReview: (reviewId) =>
			`/api/v1/launch-showcase/product-reviews/${encodeURIComponent(reviewId)}/reply`,
		reportProductReview: (reviewId) =>
			`/api/v1/launch-showcase/product-reviews/${encodeURIComponent(reviewId)}/report`,
		listProductUpdates: (slug) =>
			`/api/v1/launch-showcase/products/${encodeURIComponent(slug)}/updates`,
		createProductUpdate: (entryId) =>
			`/api/v1/launch-showcase/entries/${encodeURIComponent(entryId)}/updates`,
		patchProductUpdate: (updateId) =>
			`/api/v1/launch-showcase/product-updates/${encodeURIComponent(updateId)}`,
		deleteProductUpdate: (updateId) =>
			`/api/v1/launch-showcase/product-updates/${encodeURIComponent(updateId)}`,
		likeProductUpdate: (updateId) =>
			`/api/v1/launch-showcase/product-updates/${encodeURIComponent(updateId)}/like`,
		createProductUpdateComment: (updateId) =>
			`/api/v1/launch-showcase/product-updates/${encodeURIComponent(updateId)}/comments`,
		createProductUpdateCommentReply: (commentId) =>
			`/api/v1/launch-showcase/product-update-comments/${encodeURIComponent(commentId)}/replies`,
		likeProductUpdateComment: (commentId) =>
			`/api/v1/launch-showcase/product-update-comments/${encodeURIComponent(commentId)}/like`,
		postEmbed: '/api/v1/launch-showcase/embed'
	}
};