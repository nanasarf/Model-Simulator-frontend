/** Additive metadata from GET /api/v1/sessions/{id}/state (Batch 4H-C1). */
export interface FrozenGameplayBinding {
  /** Opaque frozen gameplay identifier. It is not an authorization grant. */
  identifier: string;
  /** Exact frozen gameplay version; do not coerce an unsupported version. */
  version: number;
}

/** Exact C1 response addition. C1 emits this property even when its value is null. */
export interface SessionRecoveryGameplayMetadata {
  gameplay: FrozenGameplayBinding | null;
}

/** During a rolling deployment, an older recovery response can omit the property. */
export type RollingDeploymentGameplayMetadata = Partial<SessionRecoveryGameplayMetadata>;
