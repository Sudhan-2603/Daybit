export type DeviceCategory = 'Windows' | 'Linux' | 'Mobile' | 'macOS' | 'Web';

export interface DeviceSessionRecord {
  id: string;
  name: string;
  category: DeviceCategory;
  client: string;
  platform: string;
  startedAt: string;
  lastActiveAt: string;
  endedAt?: string;
}

const DEVICE_ID_KEY = 'daybit.device_id';

export function getOrCreateDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export function detectCurrentDevice(): {
  id: string;
  name: string;
  category: DeviceCategory;
  client: string;
  platform: string;
} {
  const ua = navigator.userAgent || '';
  const rawPlatform = navigator.platform || '';

  let category: DeviceCategory = 'Web';
  let name = 'Desktop Browser';

  if (/Android/i.test(ua)) {
    category = 'Mobile';
    name = 'Android Mobile';
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    category = 'Mobile';
    name = /iPad/i.test(ua) ? 'iPad Mobile' : 'iPhone Mobile';
  } else if (/Windows/i.test(ua) || /Win/i.test(rawPlatform)) {
    category = 'Windows';
    name = 'Windows PC';
  } else if (/Mac/i.test(ua) || /Mac/i.test(rawPlatform)) {
    category = 'macOS';
    name = 'Mac';
  } else if (/Linux|X11/i.test(ua) || /Linux/i.test(rawPlatform)) {
    category = 'Linux';
    name = 'Linux Workstation';
  }

  let client = 'Web Browser';
  if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
    client = 'Daybit Desktop App';
  } else if (typeof window !== 'undefined' && 'Capacitor' in window) {
    client = 'Daybit Mobile App';
  } else if (/Edg\//i.test(ua)) {
    client = 'Microsoft Edge';
  } else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) {
    client = 'Google Chrome';
  } else if (/Firefox\//i.test(ua)) {
    client = 'Mozilla Firefox';
  } else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) {
    client = 'Apple Safari';
  }

  return {
    id: getOrCreateDeviceId(),
    name,
    category,
    client,
    platform: `${category} · ${client}`,
  };
}

function getStorageKeys(userId?: string | null) {
  const suffix = userId || 'default';
  return {
    activeKey: `daybit.active_devices.${suffix}`,
    previousKey: `daybit.previous_sessions.${suffix}`,
  };
}

export function loadDeviceSessions(userId?: string | null): {
  activeDevices: DeviceSessionRecord[];
  previousSessions: DeviceSessionRecord[];
} {
  const { activeKey, previousKey } = getStorageKeys(userId);
  let activeDevices: DeviceSessionRecord[] = [];
  let previousSessions: DeviceSessionRecord[] = [];

  try {
    const rawActive = localStorage.getItem(activeKey);
    if (rawActive) activeDevices = JSON.parse(rawActive);
  } catch {}

  try {
    const rawPrev = localStorage.getItem(previousKey);
    if (rawPrev) previousSessions = JSON.parse(rawPrev);
  } catch {}

  return {
    activeDevices: Array.isArray(activeDevices) ? activeDevices : [],
    previousSessions: Array.isArray(previousSessions) ? previousSessions : [],
  };
}

export function recordActiveDeviceSession(userId?: string | null): {
  activeDevices: DeviceSessionRecord[];
  previousSessions: DeviceSessionRecord[];
} {
  const { activeKey } = getStorageKeys(userId);
  const current = detectCurrentDevice();
  const now = new Date().toISOString();
  const { activeDevices, previousSessions } = loadDeviceSessions(userId);

  const existingIdx = activeDevices.findIndex((d) => d.id === current.id);
  const updatedRecord: DeviceSessionRecord = {
    id: current.id,
    name: current.name,
    category: current.category,
    client: current.client,
    platform: current.platform,
    startedAt: existingIdx >= 0 ? activeDevices[existingIdx].startedAt : now,
    lastActiveAt: now,
  };

  const nextActive = [
    updatedRecord,
    ...activeDevices.filter((d) => d.id !== current.id),
  ];

  localStorage.setItem(activeKey, JSON.stringify(nextActive));
  return { activeDevices: nextActive, previousSessions };
}

export function archiveCurrentDeviceSession(userId?: string | null): void {
  const { activeKey, previousKey } = getStorageKeys(userId);
  const currentId = getOrCreateDeviceId();
  const { activeDevices, previousSessions } = loadDeviceSessions(userId);
  const target = activeDevices.find((d) => d.id === currentId);
  if (!target) return;

  const archived: DeviceSessionRecord = {
    ...target,
    endedAt: new Date().toISOString(),
  };

  const nextActive = activeDevices.filter((d) => d.id !== currentId);
  const nextPrev = [archived, ...previousSessions].slice(0, 20);

  localStorage.setItem(activeKey, JSON.stringify(nextActive));
  localStorage.setItem(previousKey, JSON.stringify(nextPrev));
}

export function revokeDeviceSession(userId: string | null | undefined, sessionId: string): {
  activeDevices: DeviceSessionRecord[];
  previousSessions: DeviceSessionRecord[];
} {
  const { activeKey, previousKey } = getStorageKeys(userId);
  const { activeDevices, previousSessions } = loadDeviceSessions(userId);
  const target = activeDevices.find((d) => d.id === sessionId);
  const nextActive = activeDevices.filter((d) => d.id !== sessionId);

  let nextPrev = previousSessions;
  if (target) {
    nextPrev = [{ ...target, endedAt: new Date().toISOString() }, ...previousSessions].slice(0, 20);
  }

  localStorage.setItem(activeKey, JSON.stringify(nextActive));
  localStorage.setItem(previousKey, JSON.stringify(nextPrev));
  return { activeDevices: nextActive, previousSessions: nextPrev };
}

export function clearPreviousSessions(userId?: string | null): DeviceSessionRecord[] {
  const { previousKey } = getStorageKeys(userId);
  localStorage.removeItem(previousKey);
  return [];
}
