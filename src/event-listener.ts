/**
 * Event listener interface for YouTube Lounge API
 */

import type {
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

/**
 * Base interface to implement an event listener.
 * You should implement this and override methods for events you're interested in.
 */
export interface EventListener {
  /**
   * Called when playback state changes (position, play/pause)
   */
  playbackStateChanged?(event: PlaybackStateEvent): Promise<void>;

  /**
   * Called when active video changes
   */
  nowPlayingChanged?(event: NowPlayingEvent): Promise<void>;

  /**
   * Called when volume or muted state changes
   */
  volumeChanged?(event: VolumeChangedEvent): Promise<void>;

  /**
   * Called when auto play mode changes
   */
  autoplayChanged?(event: AutoplayModeChangedEvent): Promise<void>;

  /**
   * Called when ad state changes (position, play/pause, skippable)
   */
  adStateChanged?(event: AdStateEvent): Promise<void>;

  /**
   * Called when ad starts playing
   */
  adPlayingChanged?(event: AdPlayingEvent): Promise<void>;

  /**
   * Called when subtitles track changes
   */
  subtitlesTrackChanged?(event: SubtitlesTrackEvent): Promise<void>;

  /**
   * Called when up next video changes
   */
  autoplayUpNextChanged?(event: AutoplayUpNextEvent): Promise<void>;

  /**
   * Called when playback speed changes
   */
  playbackSpeedChanged?(event: PlaybackSpeedEvent): Promise<void>;

  /**
   * Called when the screen is no longer connected
   */
  disconnected?(event: DisconnectedEvent): Promise<void>;
}

/**
 * Empty listener which does nothing for convenience
 */
export class EmptyListener implements EventListener {
  async playbackStateChanged(_event: PlaybackStateEvent): Promise<void> {}
  async nowPlayingChanged(_event: NowPlayingEvent): Promise<void> {}
  async volumeChanged(_event: VolumeChangedEvent): Promise<void> {}
  async autoplayChanged(_event: AutoplayModeChangedEvent): Promise<void> {}
  async adStateChanged(_event: AdStateEvent): Promise<void> {}
  async adPlayingChanged(_event: AdPlayingEvent): Promise<void> {}
  async subtitlesTrackChanged(_event: SubtitlesTrackEvent): Promise<void> {}
  async autoplayUpNextChanged(_event: AutoplayUpNextEvent): Promise<void> {}
  async playbackSpeedChanged(_event: PlaybackSpeedEvent): Promise<void> {}
  async disconnected(_event: DisconnectedEvent): Promise<void> {}
}
