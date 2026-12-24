import type { AppAuthUser } from './authService';
import type { Mission } from '../data/missions';
import type { GameSettings, UserProfile } from '../types/game';

export interface FullPlayerState {
  profile: UserProfile;
  settings: GameSettings;
  globalMissions: Mission[];
  chapterMissionsMap: Record<number, Mission[]>;
  claimedChapters: number[];
}

export interface SyncLoadResult {
  existsInCloud: boolean;
  cloudState: FullPlayerState | null;
  fromCache: boolean;
}

export async function loadCloudPlayerState(
  _uid: string,
  _localProfile: UserProfile
): Promise<SyncLoadResult> {
  return { existsInCloud: false, cloudState: null, fromCache: false };
}

export function mergeLocalAndCloudState(
  localState: FullPlayerState,
  _cloudState: FullPlayerState | null,
  _metadata?: Record<string, unknown>
): { merged: FullPlayerState; needsCloudWrite: boolean } {
  return { merged: localState, needsCloudWrite: false };
}

export async function saveCloudPlayerState(
  _user: AppAuthUser,
  _state: FullPlayerState,
  _options?: Record<string, unknown>
): Promise<void> {}
