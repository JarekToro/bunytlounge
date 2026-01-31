/**
 * Bun YouTube Lounge API
 */

// Main API class
export { YtLoungeApi, getThumbnailUrl, getAvailableCaptions } from "./wrapper.ts";

// Event listener
export { EventListener, EmptyListener } from "./event-listener.ts";

// Events
export {
  PlaybackStateEvent,
  NowPlayingEvent,
  VolumeChangedEvent,
  AutoplayModeChangedEvent,
  AdStateEvent,
  AdPlayingEvent,
  SubtitlesTrackEvent,
  AutoplayUpNextEvent,
  PlaybackSpeedEvent,
  DisconnectedEvent,
} from "./events.ts";

// Models
export { State, parseState, AuthState, DpadCommand, BLACKLISTED_CLIENTS } from "./models.ts";
export type { AuthStateData } from "./models.ts";

// DIAL helper
export { getScreenIdFromDial } from "./dial.ts";
export type { DialResult } from "./dial.ts";

// Exceptions
export {
  NotConnectedException,
  NotPairedException,
  NotLinkedException,
  NotSupportedException,
} from "./exceptions.ts";

// Lounge models (types for API responses)
export type {
  PlaybackStateData,
  NowPlayingData,
  VolumeChangedData,
  AutoplayModeChangedData,
  DeviceInfo,
  Device,
  LoungeStatus,
  AdStateData,
  AdPlayingData,
  SubtitlesTrackData,
  AutoplayUpNextData,
  PlaybackSpeedData,
  DisconnectedData,
} from "./lounge-models.ts";
