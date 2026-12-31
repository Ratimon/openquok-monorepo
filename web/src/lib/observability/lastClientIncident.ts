const STORAGE_KEY = 'openquok:lastClientIncidents';
const MAX_INCIDENTS = 3;

export interface ClientIncidentRecord {
	occurredAt: string;
	status: number;
	method: string;
	url: string;
	requestId?: string;
	message: string;
}

function readIncidents(): ClientIncidentRecord[] {
	if (typeof sessionStorage === 'undefined') return [];
	try {
		const raw = sessionStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw) as unknown;
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(isClientIncidentRecord);
	} catch {
		return [];
	}
}

function writeIncidents(incidents: ClientIncidentRecord[]): void {
	if (typeof sessionStorage === 'undefined') return;
	try {
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify(incidents.slice(0, MAX_INCIDENTS)));
	} catch {
		// Best-effort diagnostics for this tab session.
	}
}

function isClientIncidentRecord(value: unknown): value is ClientIncidentRecord {
	if (typeof value !== 'object' || value === null) return false;
	const row = value as Record<string, unknown>;
	return (
		typeof row.occurredAt === 'string' &&
		typeof row.status === 'number' &&
		typeof row.method === 'string' &&
		typeof row.url === 'string' &&
		typeof row.message === 'string' &&
		(row.requestId === undefined ||
			(typeof row.requestId === 'string' && row.requestId.trim().length > 0))
	);
}

/** Most recent failed API call captured by HttpGateway (newest first in storage). */
export function getLastClientIncident(): ClientIncidentRecord | null {
	return readIncidents()[0] ?? null;
}

export function recordClientIncident(
	incident: Omit<ClientIncidentRecord, 'occurredAt'> & { occurredAt?: string }
): void {
	const occurredAt = incident.occurredAt ?? new Date().toISOString();
	const requestId = incident.requestId?.trim() || undefined;
	const next: ClientIncidentRecord = {
		occurredAt,
		status: incident.status,
		method: incident.method,
		url: incident.url,
		message: incident.message,
		...(requestId ? { requestId } : {})
	};
	writeIncidents([next, ...readIncidents()]);
}