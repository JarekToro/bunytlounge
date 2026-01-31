/**
 * Event classes for YouTube Lounge API
 */

import { getThumbnailUrl } from "./api.ts";
import { State, parseState } from "./models.ts";
import type {
  PlaybackStateData,
  NowPlayingData,
  VolumeChangedData,
  AutoplayModeChangedData,
  AdStateData,
  AdPlayingData,
  SubtitlesTrackData,
  AutoplayUpNextData,
  PlaybackSpeedData,
  DisconnectedData,
} from "./lounge-models.ts";

/**
 * Contains information related to playback state
 */
export class PlaybackStateEvent {
  readonly currentTime: number;
  readonly duration: number;
  readonly state: State;

  constructor(data: PlaybackStateData) {
    this.currentTime = parseFloat(data.currentTime);
    this.duration = parseFloat(data.duration);
    this.state = parseState(data.state);
  }
}

/**
 * Contains information related to now playing state
 */
export class NowPlayingEvent {
  readonly videoId: string | null;
  readonly currentTime: number | null;
  readonly duration: number | null;
  readonly state: State;

  constructor(data: Partial<NowPlayingData>) {
    this.videoId = data.videoId ?? null;
    this.currentTime = data.currentTime ? parseFloat(data.currentTime) : null;
    this.duration = data.duration ? parseFloat(data.duration) : null;
    this.state = data.state ? parseState(data.state) : State.Stopped;
  }

  /**
   * Returns thumbnail for current video. Use thumbnail idx to get different thumbnails.
   */
  getThumbnailUrl(thumbnailIdx: number = 0): string | null {
    if (this.videoId) {
      return getThumbnailUrl(this.videoId, thumbnailIdx);
    }
    return null;
  }
}

/**
 * Contains information related to volume
 */
export class VolumeChangedEvent {
  readonly volume: number;
  readonly muted: boolean;

  constructor(data: VolumeChangedData) {
    this.volume = parseInt(data.volume, 10);
    this.muted = data.muted === "true";
  }
}

/**
 * Contains auto play mode
 */
export class AutoplayModeChangedEvent {
  readonly enabled: boolean;
  readonly supported: boolean;

  constructor(data: AutoplayModeChangedData) {
    this.enabled = data.autoplayMode === "ENABLED";
    this.supported = data.autoplayMode !== "UNSUPPORTED";
  }
}

/**
 * Contains information related to ad state
 */
export class AdStateEvent {
  readonly adState: State;
  readonly currentTime: number;
  readonly isSkipEnabled: boolean;

  constructor(data: AdStateData) {
    this.adState = parseState(data.adState);
    this.currentTime = parseFloat(data.currentTime);
    this.isSkipEnabled = data.isSkipEnabled === "true";
  }
}

/**
 * Contains information related to ad playing
 */
export class AdPlayingEvent {
  readonly adVideoId: string | null;
  readonly adVideoUri: string | null;
  readonly adTitle: string;
  readonly isBumper: boolean;
  readonly isSkippable: boolean;
  readonly isSkipEnabled: boolean;
  readonly clickThroughUrl: string;
  readonly adSystem: string;
  readonly adNextParams: string;
  readonly remoteSlotsData: string | null;
  readonly adState: State;
  readonly contentVideoId: string;
  readonly duration: number;
  readonly currentTime: number;

  constructor(data: Partial<AdPlayingData> & AdStateData) {
    this.adVideoId = data.adVideoId ?? null;
    this.adVideoUri = data.adVideoUri ?? null;
    this.adTitle = data.adTitle ?? "";
    this.isBumper = data.isBumper === "true";
    this.isSkippable = data.isSkippable === "true";
    this.isSkipEnabled = data.isSkipEnabled === "true";
    this.clickThroughUrl = data.clickThroughUrl ?? "";
    this.adSystem = data.adSystem ?? "";
    this.adNextParams = data.adNextParams ?? "";
    this.remoteSlotsData = data.remoteSlotsData ?? null;
    this.adState = parseState(data.adState);
    this.contentVideoId = data.contentVideoId ?? "";
    this.duration = data.duration ? parseFloat(data.duration) : 0;
    this.currentTime = parseFloat(data.currentTime);
  }
}

/**
 * Contains information related to subtitles track
 */
export class SubtitlesTrackEvent {
  readonly videoId: string;
  readonly trackName: string | null;
  readonly languageCode: string | null;
  readonly sourceLanguageCode: string | null;
  readonly languageName: string | null;
  readonly kind: string | null;
  readonly vssId: string | null;
  readonly captionId: string | null;
  readonly style: string | null;

  constructor(data: Partial<SubtitlesTrackData> & { videoId: string }) {
    this.videoId = data.videoId;
    this.trackName = data.trackName ?? null;
    this.languageCode = data.languageCode ?? null;
    this.sourceLanguageCode = data.sourceLanguageCode ?? null;
    this.languageName = data.languageName ?? null;
    this.kind = data.kind ?? null;
    this.vssId = data.vss_id ?? null;
    this.captionId = data.captionId ?? null;
    this.style = data.style ?? null;
  }
}

/**
 * Contains information related to the next video to be played
 */
export class AutoplayUpNextEvent {
  readonly videoId: string;

  constructor(data: AutoplayUpNextData) {
    this.videoId = data.videoId;
  }
}

/**
 * Contains information related to playback speed
 */
export class PlaybackSpeedEvent {
  readonly playbackSpeed: number;

  constructor(data: PlaybackSpeedData) {
    this.playbackSpeed = parseFloat(data.playbackSpeed);
  }
}

/**
 * Contains information related to disconnection
 */
export class DisconnectedEvent {
  readonly reason: string | null;

  constructor(data: Partial<DisconnectedData> | null) {
    this.reason = data?.reason ?? null;
  }
}
