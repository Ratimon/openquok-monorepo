import type { ClientIncidentRecord } from '$lib/observability/lastClientIncident';

export interface FeedbackClientContextRequestDto {
	occurred_at: string;
	status: number;
	method: string;
	url: string;
	request_id?: string;
	message: string;
}

export function mapClientIncidentToFeedbackContext(
	incident: ClientIncidentRecord
): FeedbackClientContextRequestDto {
	const requestId = incident.requestId?.trim();
	return {
		occurred_at: incident.occurredAt,
		status: incident.status,
		method: incident.method,
		url: incident.url,
		message: incident.message,
		...(requestId ? { request_id: requestId } : {})
	};
}