import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'rashanalyzer.accountToken';
const USERNAME_KEY = 'rashanalyzer.rememberedUsername';

export interface RemoteProfile {
  id: string;
  username: string;
  displayName: string;
  xpTotal: number;
}

export interface LeagueMember {
  id: string;
  username: string;
  displayName: string;
  weeklyXp: number;
  rank: number;
}

export interface CurrentLeague {
  tier: string;
  tierIndex: number;
  weeklyXp: number;
  rank: number | null;
  divisionSize: number;
  weekStartsAt: string;
  weekEndsAt: string;
  promotionSlots: number;
  demotionSlots: number;
  standings: LeagueMember[];
}

function getBackendBaseUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_BACKEND_URL?.trim();
  if (configuredUrl) return configuredUrl.replace(/\/+$/, '');

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:4100`;
  }

  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:4100` : '';
}

async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY);
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function getRememberedUsername(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(USERNAME_KEY);
  }
  return SecureStore.getItemAsync(USERNAME_KEY);
}

export async function storeRememberedUsername(username: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') throw new Error('Account storage is unavailable.');
    if (username) window.localStorage.setItem(USERNAME_KEY, username);
    else window.localStorage.removeItem(USERNAME_KEY);
    return;
  }
  if (username) await SecureStore.setItemAsync(USERNAME_KEY, username);
  else await SecureStore.deleteItemAsync(USERNAME_KEY);
}

export async function storeAccountToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') throw new Error('Account storage is unavailable.');
    window.localStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearAccountToken(): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.localStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function getAccountToken(): Promise<string | null> {
  return getToken();
}

async function requestJson(path: string, init: RequestInit = {}): Promise<unknown> {
  const baseUrl = getBackendBaseUrl();
  if (!baseUrl) throw new Error('Backend URL is not configured for this device.');

  const token = await getToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${baseUrl}${path}`, { ...init, headers });
  if (response.status === 204) return null;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Backend returned an unreadable response (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : `Backend request failed (HTTP ${response.status}).`;
    throw new Error(message);
  }
  return payload;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseProfile(value: unknown): RemoteProfile {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.username !== 'string' ||
    typeof value.displayName !== 'string' ||
    typeof value.xpTotal !== 'number'
  ) {
    throw new Error('Backend returned an invalid account profile.');
  }
  return {
    id: value.id,
    username: value.username,
    displayName: value.displayName,
    xpTotal: value.xpTotal,
  };
}

function parseAuthResponse(value: unknown): { token: string; user: RemoteProfile } {
  if (!isRecord(value) || typeof value.token !== 'string' || !/^[a-f0-9]{64}$/i.test(value.token)) {
    throw new Error('Backend returned an invalid sign-in response.');
  }
  return { token: value.token, user: parseProfile(value.user) };
}

export async function registerAccount(input: {
  username: string;
  displayName: string;
  password: string;
}): Promise<{ token: string; user: RemoteProfile }> {
  return parseAuthResponse(
    await requestJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  );
}

export async function loginAccount(input: {
  username: string;
  password: string;
}): Promise<{ token: string; user: RemoteProfile }> {
  return parseAuthResponse(
    await requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  );
}

export async function fetchAccount(): Promise<RemoteProfile> {
  const response = await requestJson('/api/auth/me');
  if (!isRecord(response)) throw new Error('Backend returned an invalid account response.');
  return parseProfile(response.user);
}

export async function logoutAccount(): Promise<void> {
  await requestJson('/api/auth/logout', { method: 'POST' });
}

export async function fetchCurrentLeague(): Promise<CurrentLeague> {
  const value = await requestJson('/api/league/current');
  if (
    !isRecord(value) ||
    typeof value.tier !== 'string' ||
    typeof value.tierIndex !== 'number' ||
    typeof value.weeklyXp !== 'number' ||
    (value.rank !== null && typeof value.rank !== 'number') ||
    typeof value.divisionSize !== 'number' ||
    typeof value.weekStartsAt !== 'string' ||
    typeof value.weekEndsAt !== 'string' ||
    typeof value.promotionSlots !== 'number' ||
    typeof value.demotionSlots !== 'number' ||
    !Array.isArray(value.standings)
  ) {
    throw new Error('Backend returned invalid league standings.');
  }

  const standings = value.standings.map((member): LeagueMember => {
    if (
      !isRecord(member) ||
      typeof member.id !== 'string' ||
      typeof member.username !== 'string' ||
      typeof member.displayName !== 'string' ||
      typeof member.weeklyXp !== 'number' ||
      typeof member.rank !== 'number'
    ) {
      throw new Error('Backend returned an invalid league member.');
    }
    return {
      id: member.id,
      username: member.username,
      displayName: member.displayName,
      weeklyXp: member.weeklyXp,
      rank: member.rank,
    };
  });

  return {
    tier: value.tier,
    tierIndex: value.tierIndex,
    weeklyXp: value.weeklyXp,
    rank: value.rank,
    divisionSize: value.divisionSize,
    weekStartsAt: value.weekStartsAt,
    weekEndsAt: value.weekEndsAt,
    promotionSlots: value.promotionSlots,
    demotionSlots: value.demotionSlots,
    standings,
  };
}

export function getBackendUrl(): string {
  return getBackendBaseUrl();
}
