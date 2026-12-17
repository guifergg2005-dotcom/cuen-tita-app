import type { AppFullState } from './types';

export interface CloudSyncConfig {
  projectId: string;
  apiKey: string;
  collection?: string;
}

export interface CloudSyncSnapshot {
  accountKey: string;
  updatedAt: string;
  state: AppFullState;
}

function fnv1aPair(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x84222325;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch ^ ((i + 31) & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function normalizeSyncPhone(phone: string): string {
  const digits = phone.replace(/\D+/g, '');
  return digits.length > 9 ? digits.slice(-9) : digits;
}

/**
 * Deriva una clave determinística y segura para identificar la misma cuenta
 * en iPhone, Android y Web a partir de (celular + clave personal).
 */
export function deriveCrossDeviceAccountKey(phone: string, accessPin: string): string {
  const cleanPhone = normalizeSyncPhone(phone);
  const cleanPin = accessPin.trim();
  const partA = fnv1aPair(`cuentita::v2::${cleanPhone}::${cleanPin}::fg`);
  const partB = fnv1aPair(`fg::sync::${cleanPin.split('').reverse().join('')}::${cleanPhone}`);
  return `ct_${partA}${partB}`;
}

export function isCloudSyncConfigured(config?: Partial<CloudSyncConfig> | null): config is CloudSyncConfig {
  return Boolean(config?.projectId?.trim() && config?.apiKey?.trim());
}

function buildDocumentUrl(config: CloudSyncConfig, accountKey: string): string {
  const projectId = encodeURIComponent(config.projectId.trim());
  const apiKey = encodeURIComponent(config.apiKey.trim());
  const collection = encodeURIComponent((config.collection || 'cuentita_accounts').trim());
  const docId = encodeURIComponent(accountKey);
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${docId}?key=${apiKey}`;
}

export async function pullAccountFromCloud(
  config: CloudSyncConfig,
  phone: string,
  accessPin: string
): Promise<CloudSyncSnapshot | null> {
  if (!isCloudSyncConfigured(config)) return null;
  const accountKey = deriveCrossDeviceAccountKey(phone, accessPin);
  const url = buildDocumentUrl(config, accountKey);

  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `No se pudo leer tu cuenta en la nube (HTTP ${response.status}). Verifica tus reglas de Firestore y credenciales. ${errText.slice(0, 120)}`
    );
  }

  const doc = (await response.json()) as {
    fields?: {
      payloadJson?: { stringValue?: string };
      updatedAt?: { stringValue?: string };
    };
  };

  const payloadJson = doc.fields?.payloadJson?.stringValue;
  if (!payloadJson) return null;

  const parsed = JSON.parse(payloadJson) as AppFullState;
  if (!parsed || !parsed.profile || !Array.isArray(parsed.transactions)) {
    return null;
  }

  return {
    accountKey,
    updatedAt: doc.fields?.updatedAt?.stringValue || parsed.updatedAt || new Date().toISOString(),
    state: parsed,
  };
}

export async function pushAccountToCloud(
  config: CloudSyncConfig,
  phone: string,
  accessPin: string,
  state: AppFullState
): Promise<{ accountKey: string; updatedAt: string }> {
  if (!isCloudSyncConfigured(config)) {
    throw new Error('Configura tu Project ID y API Key de Firebase antes de sincronizar.');
  }

  const accountKey = deriveCrossDeviceAccountKey(phone, accessPin);
  const updatedAt = new Date().toISOString();
  const url = buildDocumentUrl(config, accountKey);

  const body = {
    fields: {
      app: { stringValue: 'Cuen-tita' },
      schemaVersion: { integerValue: '2' },
      ownerName: { stringValue: state.profile?.name || 'Usuario' },
      updatedAt: { stringValue: updatedAt },
      payloadJson: { stringValue: JSON.stringify({ ...state, updatedAt }) },
    },
  };

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `No se pudo guardar en Firebase (HTTP ${response.status}). Revisa las reglas de Firestore. ${errText.slice(0, 120)}`
    );
  }

  return { accountKey, updatedAt };
}

export async function testCloudConnection(config: CloudSyncConfig): Promise<{ ok: boolean; message: string }> {
  if (!isCloudSyncConfigured(config)) {
    return { ok: false, message: 'Ingresa tu Firebase Project ID y API Key.' };
  }
  try {
    const url = buildDocumentUrl(config, '__cuentita_healthcheck__');
    const res = await fetch(url, { method: 'GET' });
    if (res.status === 200 || res.status === 404) {
      return { ok: true, message: 'Conexión exitosa con Firebase Firestore.' };
    }
    return {
      ok: false,
      message: `Firebase respondió HTTP ${res.status}. Revisa tu Project ID, API Key o reglas de Firestore.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Error de red al conectar con Firebase.',
    };
  }
}
