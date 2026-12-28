import type { SupabaseClient } from "@supabase/supabase-js";
import type { IntegrationCustomerLike, IntegrationLike } from "../utils/dtos/IntegrationDTO";
import { config } from "../config/GlobalConfig";
import { DatabaseError } from "../errors/InfraError";
import {
    decryptIntegrationSecret,
    encryptIntegrationSecret,
    isEncryptedIntegrationSecret,
} from "../utils/auth/integrationTokenCrypto";

/** Table `public.integrations` — connected channels (snake_case columns). */
const TABLE = "integrations";

function tokenEncryptionKey(): string {
    const integrations = config.integrations as { tokenEncryptionKey?: string } | undefined;
    return String(integrations?.tokenEncryptionKey ?? "").trim();
}

function encryptStoredSecret(value: string | null | undefined): string | null {
    return encryptIntegrationSecret(value ?? null, tokenEncryptionKey());
}

function decryptRowSecrets(row: IntegrationLike): IntegrationLike {
    const key = tokenEncryptionKey();
    return {
        ...row,
        token: decryptIntegrationSecret(row.token, key) ?? "",
        refresh_token: decryptIntegrationSecret(row.refresh_token, key),
    };
}

export class IntegrationRepository {
    constructor(private readonly supabase: SupabaseClient) {}

    async listByOrganization(organizationId: string): Promise<IntegrationLike[]> {
        const { data, error } = await this.supabase.rpc("internal_list_integrations_by_org", {
            p_organization_id: organizationId,
        });

        if (error) {
            throw new DatabaseError("Failed to list integrations", {
                cause: error as unknown as Error,
                operation: "rpc:internal_list_integrations_by_org",
                resource: { type: "table", name: TABLE },
            });
        }
        // List RPC omits token columns; no decrypt needed.
        return (data ?? []) as IntegrationLike[];
    }

    /** List workspace channel groups (`integration_customers`); aligns with common integration service naming. */
    async customers(organizationId: string): Promise<Pick<IntegrationCustomerLike, "id" | "name">[]> {
        const { data, error } = await this.supabase
            .from("integration_customers")
            .select("id, name")
            .eq("organization_id", organizationId)
            .order("name", { ascending: true });

        if (error) {
            throw new DatabaseError("Failed to list channel groups", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: "integration_customers" },
            });
        }
        return (data ?? []) as Pick<IntegrationCustomerLike, "id" | "name">[];
    }

    async updateIntegrationCustomerName(
        organizationId: string,
        customerId: string,
        name: string
    ): Promise<void> {
        const trimmed = name.trim();
        const { error } = await this.supabase
            .from("integration_customers")
            .update({
                name: trimmed,
                updated_at: new Date().toISOString(),
            })
            .eq("id", customerId)
            .eq("organization_id", organizationId);

        if (error) {
            throw new DatabaseError("Failed to update channel group name", {
                cause: error as Error,
                operation: "update",
                resource: { type: "table", name: "integration_customers" },
            });
        }
    }

    async findIntegrationCustomerByOrgAndName(
        organizationId: string,
        name: string
    ): Promise<Pick<IntegrationCustomerLike, "id" | "name"> | null> {
        const trimmed = name.trim();
        const { data, error } = await this.supabase
            .from("integration_customers")
            .select("id, name")
            .eq("organization_id", organizationId)
            .eq("name", trimmed)
            .maybeSingle();

        if (error) {
            throw new DatabaseError("Failed to resolve channel group by name", {
                cause: error as Error,
                operation: "select",
                resource: { type: "table", name: "integration_customers" },
            });
        }
        return (data ?? null) as Pick<IntegrationCustomerLike, "id" | "name"> | null;
    }

    async createIntegrationCustomer(organizationId: string, name: string): Promise<Pick<IntegrationCustomerLike, "id" | "name">> {
        const trimmed = name.trim();
        const { data, error } = await this.supabase
            .from("integration_customers")
            .insert({
                organization_id: organizationId,
                name: trimmed,
                updated_at: new Date().toISOString(),
            })
            .select("id, name")
            .single();

        if (error || !data) {
            throw new DatabaseError("Failed to create channel group", {
                cause: (error ?? new Error("no row")) as Error,
                operation: "insert",
                resource: { type: "table", name: "integration_customers" },
            });
        }
        return data as Pick<IntegrationCustomerLike, "id" | "name">;
    }

    /**
     * Assign or clear `integrations.customer_id` by customer (group) id.
     * `group` is the `integration_customers.id`; empty or whitespace clears the assignment (same as `null`).
     */
    async updateIntegrationGroup(
        organizationId: string,
        integrationId: string,
        group: string | null
    ): Promise<void> {
        const customerId =
            group == null || group.trim() === "" ? null : group.trim();
        const { error } = await this.supabase
            .from(TABLE)
            .update({
                customer_id: customerId,
                updated_at: new Date().toISOString(),
            })
            .eq("organization_id", organizationId)
            .eq("id", integrationId)
            .is("deleted_at", null);

        if (error) {
            throw new DatabaseError("Failed to update channel group assignment", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: TABLE },
            });
        }
    }

    /**
     * Find-or-create a customer by display name and attach to the integration, or clear when `name` is empty.
     * Matches the usual integration-layer pattern for grouping channels by label in one call.
     */
    async updateOnCustomerName(organizationId: string, integrationId: string, name: string): Promise<void> {
        const trimmed = name.trim();
        if (!trimmed) {
            await this.updateIntegrationGroup(organizationId, integrationId, null);
            return;
        }

        const { data: existing, error: findError } = await this.supabase
            .from("integration_customers")
            .select("id")
            .eq("organization_id", organizationId)
            .eq("name", trimmed)
            .maybeSingle();

        if (findError) {
            throw new DatabaseError("Failed to resolve channel group", {
                cause: findError as unknown as Error,
                operation: "select",
                resource: { type: "table", name: "integration_customers" },
            });
        }

        const customerId = existing?.id ?? (await this.createIntegrationCustomer(organizationId, trimmed)).id;
        await this.updateIntegrationGroup(organizationId, integrationId, customerId);
    }

    /** Safe fields for public launch-directory channel chips (no tokens). */
    async listPublicSummaryByIds(
        organizationId: string,
        integrationIds: string[]
    ): Promise<
        Array<
            Pick<
                IntegrationLike,
                | "id"
                | "name"
                | "provider_identifier"
                | "profile"
                | "internal_id"
                | "disabled"
                | "picture"
            >
        >
    > {
        if (integrationIds.length === 0) return [];
        const { data, error } = await this.supabase
            .from(TABLE)
            .select("id, name, provider_identifier, profile, internal_id, disabled, picture")
            .eq("organization_id", organizationId)
            .in("id", integrationIds)
            .is("deleted_at", null);

        if (error) {
            throw new DatabaseError("Failed to list integrations for product page", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: TABLE },
            });
        }
        return (data ?? []).filter((row) => row.disabled !== true) as Array<
            Pick<
                IntegrationLike,
                | "id"
                | "name"
                | "provider_identifier"
                | "profile"
                | "internal_id"
                | "disabled"
                | "picture"
            >
        >;
    }

    async getById(organizationId: string, id: string): Promise<IntegrationLike | null> {
        const { data, error } = await this.supabase.rpc("internal_get_integration_by_org_and_id", {
            p_organization_id: organizationId,
            p_integration_id: id,
        });

        if (error) {
            throw new DatabaseError("Failed to load integration", {
                cause: error as unknown as Error,
                operation: "rpc:internal_get_integration_by_org_and_id",
                resource: { type: "table", name: TABLE },
            });
        }
        const rows = (data ?? []) as IntegrationLike[];
        const row = rows[0];
        return row ? decryptRowSecrets(row) : null;
    }

    /** Active (non-deleted) integration for an org by platform account id (`internal_id`). */
    async findActiveByInternalId(organizationId: string, internalId: string): Promise<IntegrationLike | null> {
        const { data, error } = await this.supabase
            .from(TABLE)
            .select("*")
            .eq("organization_id", organizationId)
            .eq("internal_id", internalId)
            .is("deleted_at", null)
            .maybeSingle();

        if (error) {
            throw new DatabaseError("Failed to find integration by internal id", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: TABLE },
            });
        }
        return data ? decryptRowSecrets(data as IntegrationLike) : null;
    }

    /** Includes soft-deleted rows — for displaying channel labels on historical posts. */
    async getByIdIncludeDeleted(organizationId: string, id: string): Promise<IntegrationLike | null> {
        const { data, error } = await this.supabase
            .from(TABLE)
            .select("*")
            .eq("organization_id", organizationId)
            .eq("id", id)
            .maybeSingle();

        if (error) {
            throw new DatabaseError("Failed to load integration", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: TABLE },
            });
        }
        return data ? decryptRowSecrets(data as IntegrationLike) : null;
    }

    async upsertIntegration(params: {
        organizationId: string;
        internalId: string;
        name: string;
        picture?: string | null;
        providerIdentifier: string;
        integrationType: "social" | "article";
        token: string;
        refreshToken: string;
        expiresInSeconds?: number;
        profile?: string | null;
        inBetweenSteps: boolean;
        additionalSettingsJson: string;
        customInstanceDetails?: string | null;
        postingTimesJson: string;
        rootInternalId: string | null;
        /** When true, clears `refresh_needed` on insert/update. Default false preserves the existing flag. */
        clearRefreshNeeded?: boolean;
    }): Promise<IntegrationLike> {
        const tokenExpiration =
            params.expiresInSeconds != null && params.expiresInSeconds > 0
                ? new Date(Date.now() + params.expiresInSeconds * 1000).toISOString()
                : null;

        const row = {
            organization_id: params.organizationId,
            internal_id: params.internalId,
            name: params.name,
            picture: params.picture ?? null,
            provider_identifier: params.providerIdentifier,
            type: params.integrationType,
            token: encryptStoredSecret(params.token) ?? "",
            refresh_token: encryptStoredSecret(params.refreshToken || null),
            token_expiration: tokenExpiration,
            profile: params.profile ?? null,
            in_between_steps: params.inBetweenSteps,
            ...(params.clearRefreshNeeded ? { refresh_needed: false } : {}),
            deleted_at: null,
            posting_times: params.postingTimesJson,
            custom_instance_details: params.customInstanceDetails ?? null,
            additional_settings: params.additionalSettingsJson,
            root_internal_id: params.rootInternalId,
            updated_at: new Date().toISOString(),
        };

        const { data, error } = await this.supabase
            .from(TABLE)
            .upsert(row, { onConflict: "organization_id,internal_id" })
            .select("*")
            .single();

        if (error || !data) {
            throw new DatabaseError("Failed to upsert integration", {
                cause: (error ?? new Error("no row")) as Error,
                operation: "upsert",
                resource: { type: "table", name: TABLE },
            });
        }
        return decryptRowSecrets(data as IntegrationLike);
    }

    async disableChannel(organizationId: string, id: string): Promise<void> {
        const { error } = await this.supabase
            .from(TABLE)
            .update({ disabled: true, updated_at: new Date().toISOString() })
            .eq("organization_id", organizationId)
            .eq("id", id);

        if (error) {
            throw new DatabaseError("Failed to disable integration", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: TABLE },
            });
        }
    }

    async enableChannel(organizationId: string, id: string): Promise<void> {
        const { error } = await this.supabase
            .from(TABLE)
            .update({ disabled: false, updated_at: new Date().toISOString() })
            .eq("organization_id", organizationId)
            .eq("id", id);

        if (error) {
            throw new DatabaseError("Failed to enable integration", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: TABLE },
            });
        }
    }

    async setPostingTimes(organizationId: string, integrationId: string, postingTimesJson: string): Promise<void> {
        const { error } = await this.supabase
            .from(TABLE)
            .update({ posting_times: postingTimesJson, updated_at: new Date().toISOString() })
            .eq("organization_id", organizationId)
            .eq("id", integrationId)
            .is("deleted_at", null);

        if (error) {
            throw new DatabaseError("Failed to update posting times", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: TABLE },
            });
        }
    }

    async updateIntegrationPicture(
        organizationId: string,
        integrationId: string,
        picture: string | null
    ): Promise<void> {
        const { error } = await this.supabase
            .from(TABLE)
            .update({ picture, updated_at: new Date().toISOString() })
            .eq("organization_id", organizationId)
            .eq("id", integrationId)
            .is("deleted_at", null);

        if (error) {
            throw new DatabaseError("Failed to update integration picture", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: TABLE },
            });
        }
    }

    async setRefreshNeeded(organizationId: string, integrationId: string, needed: boolean): Promise<void> {
        const { error } = await this.supabase
            .from(TABLE)
            .update({ refresh_needed: needed, updated_at: new Date().toISOString() })
            .eq("organization_id", organizationId)
            .eq("id", integrationId);

        if (error) {
            throw new DatabaseError("Failed to update refresh_needed", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: TABLE },
            });
        }
    }

    /** Update a channel by primary key (e.g. completing Instagram Business account selection). */
    async updateIntegrationById(
        organizationId: string,
        integrationId: string,
        params: {
            internalId: string;
            name: string;
            picture: string | null;
            token: string;
            refreshToken: string;
            profile: string | null;
            inBetweenSteps: boolean;
            rootInternalId: string | null;
            expiresInSeconds?: number;
        }
    ): Promise<IntegrationLike> {
        const tokenExpiration =
            params.expiresInSeconds != null && params.expiresInSeconds > 0
                ? new Date(Date.now() + params.expiresInSeconds * 1000).toISOString()
                : null;

        const { data, error } = await this.supabase
            .from(TABLE)
            .update({
                internal_id: params.internalId,
                name: params.name,
                picture: params.picture,
                token: encryptStoredSecret(params.token) ?? "",
                refresh_token: encryptStoredSecret(params.refreshToken || null),
                token_expiration: tokenExpiration,
                profile: params.profile,
                in_between_steps: params.inBetweenSteps,
                root_internal_id: params.rootInternalId,
                refresh_needed: false,
                updated_at: new Date().toISOString(),
            })
            .eq("organization_id", organizationId)
            .eq("id", integrationId)
            .is("deleted_at", null)
            .select("*")
            .single();

        if (error || !data) {
            throw new DatabaseError("Failed to update integration", {
                cause: (error ?? new Error("no row")) as Error,
                operation: "update",
                resource: { type: "table", name: TABLE },
            });
        }
        return decryptRowSecrets(data as IntegrationLike);
    }

    /**
     * Sync OAuth tokens across sibling channels that share the same `root_internal_id`
     * (LinkedIn personal + Page channels from one OAuth grant).
     */
    async syncTokensByRootInternalId(params: {
        organizationId: string;
        excludeIntegrationId: string;
        rootInternalId: string;
        token: string;
        refreshToken: string;
        expiresInSeconds?: number;
    }): Promise<void> {
        const tokenExpiration =
            params.expiresInSeconds != null && params.expiresInSeconds > 0
                ? new Date(Date.now() + params.expiresInSeconds * 1000).toISOString()
                : null;

        const { error } = await this.supabase
            .from(TABLE)
            .update({
                token: encryptStoredSecret(params.token) ?? "",
                refresh_token: encryptStoredSecret(params.refreshToken || null),
                token_expiration: tokenExpiration,
                updated_at: new Date().toISOString(),
            })
            .eq("organization_id", params.organizationId)
            .eq("root_internal_id", params.rootInternalId)
            .neq("id", params.excludeIntegrationId)
            .is("deleted_at", null);

        if (error) {
            throw new DatabaseError("Failed to sync sibling integration tokens", {
                cause: error as unknown as Error,
                operation: "update",
                resource: { type: "table", name: TABLE },
            });
        }
    }

    /**
     * One-shot: rewrite legacy plaintext `token` / `refresh_token` rows as AES-GCM ciphertext.
     * No-op when `config.integrations.tokenEncryptionKey` is empty. Safe to re-run.
     */
    async migrateEncryptPlaintextTokensAtRest(): Promise<{ scanned: number; updated: number }> {
        const key = tokenEncryptionKey();
        if (!key) {
            return { scanned: 0, updated: 0 };
        }

        const { data, error } = await this.supabase
            .from(TABLE)
            .select("id, token, refresh_token")
            .is("deleted_at", null);

        if (error) {
            throw new DatabaseError("Failed to scan integrations for token encryption", {
                cause: error as unknown as Error,
                operation: "select",
                resource: { type: "table", name: TABLE },
            });
        }

        const rows = (data ?? []) as Pick<IntegrationLike, "id" | "token" | "refresh_token">[];
        let updated = 0;

        for (const row of rows) {
            const tokenPlain = !isEncryptedIntegrationSecret(row.token);
            const refreshPlain =
                row.refresh_token != null &&
                row.refresh_token !== "" &&
                !isEncryptedIntegrationSecret(row.refresh_token);
            if (!tokenPlain && !refreshPlain) continue;

            const { error: updateError } = await this.supabase
                .from(TABLE)
                .update({
                    token: encryptStoredSecret(row.token) ?? "",
                    refresh_token: encryptStoredSecret(row.refresh_token),
                    updated_at: new Date().toISOString(),
                })
                .eq("id", row.id);

            if (updateError) {
                throw new DatabaseError("Failed to encrypt integration tokens at rest", {
                    cause: updateError as unknown as Error,
                    operation: "update",
                    resource: { type: "table", name: TABLE },
                });
            }
            updated += 1;
        }

        return { scanned: rows.length, updated };
    }

    /** @returns whether a row was updated */
    async softDeleteChannel(organizationId: string, id: string, internalId: string): Promise<boolean> {
        const suffix = `${Date.now().toString(36)}`;
        const newInternal = `deleted_${internalId}_${suffix}`.slice(0, 512);
        const { data, error } = await this.supabase.rpc("internal_soft_delete_integration", {
            p_organization_id: organizationId,
            p_integration_id: id,
            p_new_internal_id: newInternal,
        });

        if (error) {
            throw new DatabaseError("Failed to delete integration", {
                cause: error as unknown as Error,
                operation: "rpc:internal_soft_delete_integration",
                resource: { type: "table", name: TABLE },
            });
        }
        return data === true;
    }
}
