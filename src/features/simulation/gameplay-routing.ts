import type { SessionRecoveryView } from '../../types/sessions';

export type GameplayRoute =
  | { kind: 'native' }
  | { kind: 'paired-quotation'; version: 1 | 2 }
  | { kind: 'unsupported'; identifier: string; version: number }
  | { kind: 'metadata-unavailable' };

/** Classify only the frozen recovery binding. A missing field is not an unbound scenario. */
export function classifyGameplayMetadata(recovery: Pick<SessionRecoveryView, 'gameplay'>): GameplayRoute {
  if (!Object.prototype.hasOwnProperty.call(recovery, 'gameplay')) return { kind: 'metadata-unavailable' };

  const binding = recovery.gameplay;
  if (binding === null) return { kind: 'native' };
  if (!binding || typeof binding.identifier !== 'string' || !Number.isSafeInteger(binding.version)) {
    return { kind: 'metadata-unavailable' };
  }
  if (binding.identifier === 'Honeyville.PairedQuotation' && (binding.version === 1 || binding.version === 2)) {
    return { kind: 'paired-quotation', version: binding.version };
  }
  return { kind: 'unsupported', identifier: binding.identifier, version: binding.version };
}

export const classifySessionGameplay = classifyGameplayMetadata;
