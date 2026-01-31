/**
 * TypeScript interfaces for YouTube Lounge API responses
 */

/**
 * Representation of playback state as reported by API
 */
export interface PlaybackStateData {
  currentTime: string;
  duration: string;
  state: string;
}

/**
 * Representation of now playing state as reported by API
 */
export interface NowPlayingData extends PlaybackStateData {
  videoId: string;
}

export interface VolumeChangedData {
  volume: string;
  muted: string;
}

export interface AutoplayModeChangedData {
  autoplayMode: string;
}

export interface DeviceInfo {
  brand: string;
  model: string;
  os: string;
  clientName?: string;
}

export interface Device {
  name: string;
  type: string;
  id: string;
  deviceInfo: string; // json string
}

export interface LoungeStatus {
  devices: string; // json string containing list of Device
}

export interface AdStateData {
  adState: string;
  currentTime: string;
  isSkipEnabled: string;
}

export interface AdPlayingData extends AdStateData {
  adVideoId: string;
  adVideoUri: string;
  adTitle: string;
  isBumper: string;
  isSkippable: string;
  clickThroughUrl: string;
  adSystem: string;
  adNextParams: string;
  remoteSlotsData: string;
  contentVideoId: string;
  duration: string;
}

export interface SubtitlesTrackData {
  videoId: string;
  trackName: string;
  languageCode: string;
  sourceLanguageCode: string;
  languageName: string;
  kind: string;
  vss_id: string;
  captionId: string;
  style: string;
}

export interface AutoplayUpNextData {
  videoId: string;
}

export interface PlaybackSpeedData {
  playbackSpeed: string;
}

export interface DisconnectedData {
  reason: string;
}
