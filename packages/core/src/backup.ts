import type { AppFullState } from './types';

export interface LocalBackupEnvelope {
  app: 'Cuen-tita';
  schemaVersion: 2;
  exportedAt: string;
  data: AppFullState;
}

/**
 * Hash determinístico ligero (FNV-1a doble con sal) para almacenar el patrón 3x3
 * sin guardar la secuencia en texto plano. Funciona en Web, iOS y Android sin WebCrypto.
 */
export function hashLockPattern(nodes: number[]): string {
  const normalized = nodes.join('-');
  const salted = `cuen-tita::lock::v2::${normalized}::fg`;
  let h1 = 0x811c9dc5;
  let h2 = 0x84222325;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch ^ ((i + 17) & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function verifyLockPattern(nodes: number[], expectedHash?: string): boolean {
  if (!expectedHash || nodes.length < 4) return false;
  return hashLockPattern(nodes) === expectedHash;
}

export function serializeLocalBackup(state: AppFullState): string {
  const envelope: LocalBackupEnvelope = {
    app: 'Cuen-tita',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseLocalBackup(rawJson: string): AppFullState {
  const parsed = JSON.parse(rawJson) as Partial<LocalBackupEnvelope> | Partial<AppFullState>;
  const candidate =
    parsed && typeof parsed === 'object' && 'data' in parsed && parsed.data
      ? (parsed.data as Partial<AppFullState>)
      : (parsed as Partial<AppFullState>);

  if (!candidate || !candidate.profile || !Array.isArray(candidate.transactions)) {
    throw new Error('El archivo seleccionado no corresponde a un respaldo válido de Cuen-tita.');
  }

  return candidate as AppFullState;
}
