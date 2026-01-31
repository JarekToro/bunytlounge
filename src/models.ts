/**
 * Core models for the YouTube Lounge API
 */

/**
 * Playback state enum
 */
export enum State {
  Stopped = -1,
  Buffering = 0, // unsure, happens between videos
  Playing = 1,
  Paused = 2,
  Starting = 3, // unsure, only seen once
  Advertisement = 1081,
}

/**
 * Parse a state value to State enum
 */
export function parseState(state: string): State {
  const parsed = parseInt(state, 10);
  if (Object.values(State).includes(parsed)) {
    return parsed as State;
  }
  console.warn(`Unknown state ${state}. Assuming stopped state.`);
  return State.Stopped;
}

export const AUTH_VERSION_V1 = 0;
export const CURRENT_AUTH_VERSION = AUTH_VERSION_V1;

/**
 * Auth state in serialized state
 */
export interface AuthStateData {
  version: number;
  screenId: string;
  loungeIdToken: string;
  refreshToken: string;
  expiry: number;
}

/**
 * Stores information used to authenticate with YouTube.
 * Can be serialized and deserialized for reuse.
 */
export class AuthState {
  version: number = CURRENT_AUTH_VERSION;
  screenId: string | null = null;
  loungeIdToken: string | null = null;
  refreshToken: string | null = null;
  expiry: number | null = null;

  /**
   * Serializes the current state into a dictionary.
   */
  serialize(): AuthStateData {
    return {
      version: this.version,
      screenId: this.screenId!,
      loungeIdToken: this.loungeIdToken!,
      refreshToken: this.refreshToken!,
      expiry: this.expiry!,
    };
  }

  /**
   * Deserializes state from a dictionary into this object.
   */
  deserialize(data: Record<string, unknown>): void {
    if (data.version === AUTH_VERSION_V1) {
      const v1Data = data as unknown as AuthStateData;
      this.version = v1Data.version;
      this.screenId = v1Data.screenId;
      this.loungeIdToken = v1Data.loungeIdToken;
      this.refreshToken = v1Data.refreshToken;
      this.expiry = v1Data.expiry;
    } else {
      throw new Error("Unknown authentication data version");
    }
  }
}

/**
 * D-pad command enum for remote control
 */
export enum DpadCommand {
  UP = "UP",
  DOWN = "DOWN",
  LEFT = "LEFT",
  RIGHT = "RIGHT",
  ENTER = "ENTER",
  BACK = "BACK",
}

/**
 * Blacklisted YouTube clients that are not supported
 */
export const BLACKLISTED_CLIENTS = ["TVHTML5_FOR_KIDS"];
