/**
 * Wrapper class for YouTube Lounge API
 */

import { API_BASE, getThumbnailUrl, getAvailableCaptions } from "./api.ts";
import type { EventListener } from "./event-listener.ts";
import { EmptyListener } from "./event-listener.ts";
import {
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
import { AuthState, DpadCommand, BLACKLISTED_CLIENTS } from "./models.ts";
import type { Device, DeviceInfo, LoungeStatus } from "./lounge-models.ts";
import {
  NotConnectedException,
  NotLinkedException,
  NotPairedException,
  NotSupportedException,
} from "./exceptions.ts";
import { iterResponseLines, asAsyncIterable } from "./util.ts";

// Re-export for convenience
export { getThumbnailUrl, getAvailableCaptions };

interface Logger {
  debug(message: string, ...args: unknown[]): void;
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
}

const defaultLogger: Logger = {
  debug: (msg, ...args) => console.debug(`[YtLoungeApi] ${msg}`, ...args),
  info: (msg, ...args) => console.info(`[YtLoungeApi] ${msg}`, ...args),
  warn: (msg, ...args) => console.warn(`[YtLoungeApi] ${msg}`, ...args),
  error: (msg, ...args) => console.error(`[YtLoungeApi] ${msg}`, ...args),
};

/**
 * YouTube Lounge API
 */
export class YtLoungeApi {
  readonly deviceName: string;
  readonly auth: AuthState;
  eventListener: EventListener;

  private _sid: string | null = null;
  private _gsession: string | null = null;
  private _lastEventId: number | null = null;
  private _commandOffset: number = 1;
  private _screenName: string | null = null;
  private _deviceInfo: DeviceInfo | null = null;
  private _logger: Logger;
  private _abortController: AbortController | null = null;

  /**
   * Create an instance of the API which can connect to a single screen
   *
   * @param deviceName - This name will show up on the screen
   * @param eventListener - Setting a listener allows you to receive updates from the screen
   * @param logger - Override the logger with something custom
   */
  constructor(
    deviceName: string,
    eventListener?: EventListener,
    logger?: Logger
  ) {
    this.deviceName = deviceName;
    this.auth = new AuthState();
    this.eventListener = eventListener || new EmptyListener();
    this._logger = logger || defaultLogger;
  }

  /**
   * Returns true if screen id is known.
   */
  paired(): boolean {
    return this.auth.screenId !== null;
  }

  /**
   * Returns true if paired and lounge id token is known.
   */
  linked(): boolean {
    return this.paired() && this.auth.loungeIdToken !== null;
  }

  /**
   * Returns true if the screen's session is connected.
   */
  connected(): boolean {
    return this._sid !== null && this._gsession !== null;
  }

  /**
   * Returns screen name as returned by YouTube.
   * @throws NotLinkedException if there is no screen linked yet
   */
  get screenName(): string | null {
    if (!this.linked()) {
      throw new NotLinkedException("Not linked");
    }
    return this._screenName;
  }

  /**
   * Returns device name built from device info returned by YouTube.
   * Returns null if not yet initialized or information was not sent.
   * @throws NotConnectedException if screen is not yet connected
   */
  get screenDeviceName(): string | null {
    if (!this.connected()) {
      throw new NotConnectedException("Not connected");
    }
    if (!this._deviceInfo) {
      return null;
    }
    const brand = this._deviceInfo.brand;
    const model = this._deviceInfo.model;
    return `${brand} ${model}`;
  }

  toString(): string {
    return `screen_id: ${this.auth.screenId}
lounge_id_token: ${this.auth.loungeIdToken}
sid = ${this._sid}
gsession = ${this._gsession}
last_event_id = ${this._lastEventId}`;
  }

  /**
   * Pair with a device using a known screen id
   * Optionally specify the screen name if already known
   */
  async pairWithScreenId(
    screenId: string,
    screenName?: string
  ): Promise<boolean> {
    this.auth.screenId = screenId;
    this._screenName = screenName || null;
    return await this.refreshAuth();
  }

  /**
   * Pair with a device using a manual input pairing code
   */
  async pair(pairingCode: string): Promise<boolean> {
    const pairUrl = `${API_BASE}/pairing/get_screen`;
    const pairData = new URLSearchParams({ pairing_code: pairingCode });

    try {
      const resp = await fetch(pairUrl, {
        method: "POST",
        body: pairData,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      const screens = (await resp.json()) as {
        screen: { name: string; screenId: string; loungeToken: string };
      };
      const screen = screens.screen;
      this._screenName = screen.name;
      this.auth.screenId = screen.screenId;
      this.auth.loungeIdToken = screen.loungeToken;
      return this.linked();
    } catch (error) {
      this._logger.error("Pairing failed", error);
      throw error;
    }
  }

  /**
   * Refresh lounge token using stored refresh token.
   * @throws NotPairedException if the screen is not yet known, pair first
   */
  async refreshAuth(): Promise<boolean> {
    if (!this.paired()) {
      throw new NotPairedException("Must be paired");
    }

    const refreshUrl = `${API_BASE}/pairing/get_lounge_token_batch`;
    const refreshData = new URLSearchParams({
      screen_ids: this.auth.screenId!,
    });

    try {
      const resp = await fetch(refreshUrl, {
        method: "POST",
        body: refreshData,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      const screens = (await resp.json()) as {
        screens: Array<{ screenId: string; loungeToken: string }>;
      };
      const screen = screens.screens[0];
      this.auth.screenId = screen.screenId;
      this.auth.loungeIdToken = screen.loungeToken;

      this._logger.info(
        "Refreshed auth, lounge id token %s",
        this.auth.loungeIdToken
      );

      return this.linked();
    } catch (error) {
      this._logger.error("Refresh auth failed", error);
      throw error;
    }
  }

  /**
   * Return auth parameters as dict which can be serialized for later use
   */
  storeAuthState(): Record<string, unknown> {
    return {
      screenId: this.auth.screenId,
      lounge_id_token: this.auth.loungeIdToken,
      refresh_token: this.auth.refreshToken,
    };
  }

  /**
   * Use deserialized auth parameters
   */
  loadAuthState(data: Record<string, unknown>): void {
    this.auth.deserialize(data);
  }

  private _loungeTokenExpired(): void {
    this.auth.loungeIdToken = null;
  }

  private _connectionLost(): void {
    this._sid = null;
    this._gsession = null;
    this._lastEventId = null;
  }

  private async _processEvent(
    eventType: string,
    args: unknown[]
  ): Promise<void> {
    if (eventType === "onStateChange" && this.eventListener.playbackStateChanged) {
      await this.eventListener.playbackStateChanged(
        new PlaybackStateEvent(args[0] as any)
      );
    } else if (eventType === "nowPlaying" && this.eventListener.nowPlayingChanged) {
      await this.eventListener.nowPlayingChanged(
        new NowPlayingEvent(args[0] as any)
      );
    } else if (eventType === "onVolumeChanged" && this.eventListener.volumeChanged) {
      await this.eventListener.volumeChanged(
        new VolumeChangedEvent(args[0] as any)
      );
    } else if (eventType === "onAutoplayModeChanged" && this.eventListener.autoplayChanged) {
      await this.eventListener.autoplayChanged(
        new AutoplayModeChangedEvent(args[0] as any)
      );
    } else if (eventType === "onAdStateChange" && this.eventListener.adStateChanged) {
      await this.eventListener.adStateChanged(new AdStateEvent(args[0] as any));
    } else if (eventType === "adPlaying" && this.eventListener.adPlayingChanged) {
      await this.eventListener.adPlayingChanged(
        new AdPlayingEvent(args[0] as any)
      );
    } else if (eventType === "onSubtitlesTrackChanged" && this.eventListener.subtitlesTrackChanged) {
      await this.eventListener.subtitlesTrackChanged(
        new SubtitlesTrackEvent(args[0] as any)
      );
    } else if (eventType === "autoplayUpNext" && args.length > 0 && this.eventListener.autoplayUpNextChanged) {
      await this.eventListener.autoplayUpNextChanged(
        new AutoplayUpNextEvent(args[0] as any)
      );
    } else if (eventType === "onPlaybackSpeedChanged" && this.eventListener.playbackSpeedChanged) {
      await this.eventListener.playbackSpeedChanged(
        new PlaybackSpeedEvent(args[0] as any)
      );
      await this.getNowPlaying();
    } else if (eventType === "loungeStatus") {
      const data: LoungeStatus = args[0] as LoungeStatus;
      const devices: Device[] = JSON.parse(data.devices);
      for (const device of devices) {
        if (device.type === "LOUNGE_SCREEN") {
          this._screenName = device.name;
          this._deviceInfo = device.deviceInfo
            ? JSON.parse(device.deviceInfo)
            : null;
          if (
            this._deviceInfo &&
            this._deviceInfo.clientName &&
            BLACKLISTED_CLIENTS.includes(this._deviceInfo.clientName)
          ) {
            throw new NotSupportedException("Unsupported client");
          }
          break;
        }
      }
    } else if (eventType === "loungeScreenDisconnected") {
      if (this.eventListener.disconnected) {
        await this.eventListener.disconnected(
          new DisconnectedEvent(args.length > 0 ? (args[0] as any) : null)
        );
      }
      this._connectionLost();
      this._loungeTokenExpired();
    } else if (eventType === "noop") {
      // no-op
    } else {
      this._logger.debug("Unprocessed event %s %s", eventType, args);
    }
  }

  private async _processEvents(events: unknown[][]): Promise<void> {
    for (const event of events) {
      const [eventId, [eventType, ...args]] = event as [
        number,
        [string, ...unknown[]]
      ];
      if (eventType === "c") {
        this._sid = args[0] as string;
      } else if (eventType === "S") {
        this._gsession = args[0] as string;
      } else {
        await this._processEvent(eventType, args);
      }
    }

    const lastId = events[events.length - 1][0] as number;
    this._lastEventId = lastId;
  }

  private async *_parseEventChunks(
    lines: AsyncGenerator<string>
  ): AsyncGenerator<unknown[][]> {
    let chunkRemaining = 0;
    let currentChunk = "";

    for await (const line of lines) {
      if (chunkRemaining <= 0) {
        chunkRemaining = parseInt(line, 10);
        currentChunk = "";
      } else {
        const cleanLine = line.replace("\n", "");
        currentChunk = currentChunk + cleanLine;
        chunkRemaining = chunkRemaining - cleanLine.length - 1;

        if (chunkRemaining === 0) {
          const events: unknown[][] = JSON.parse(currentChunk);
          yield events;
        }
      }
    }
  }

  /**
   * Asks YouTube API if the screen is available.
   * Must be linked prior to this.
   * @throws NotLinkedException if client is not yet linked, first pair or refresh authorization
   */
  async isAvailable(): Promise<boolean> {
    if (!this.linked()) {
      throw new NotLinkedException("Not linked");
    }

    const body = new URLSearchParams({
      lounge_token: this.auth.loungeIdToken!,
    });

    const url = `${API_BASE}/pairing/get_screen_availability`;

    const result = await fetch(url, {
      method: "POST",
      body,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });
    const status = (await result.json()) as {
      screens?: Array<{ status: string }>;
    };
    if (status.screens && status.screens.length > 0) {
      return status.screens[0].status === "online";
    }

    return false;
  }

  /**
   * Attempt to connect using the previously set tokens.
   * @throws NotSupportedException if screen does not allow lounge client
   * @throws NotLinkedException if client is not yet linked, first pair or refresh authorization
   */
  async connect(): Promise<boolean> {
    if (!this.linked()) {
      throw new NotLinkedException("Not linked");
    }

    const connectBody = new URLSearchParams({
      app: "web",
      "mdx-version": "3",
      name: this.deviceName,
      id: this.auth.screenId!,
      device: "REMOTE_CONTROL",
      capabilities: "que,dsdtr,atp,vsp",
      magnaKey: "cloudPairedDevice",
      ui: "false",
      deviceContext:
        "user_agent=dunno&window_width_points=&window_height_points=&os_name=android&ms=",
      theme: "cl",
      loungeIdToken: this.auth.loungeIdToken!,
    });

    const connectUrl = `${API_BASE}/bc/bind?RID=1&VER=8&CVER=1&auth_failure_option=send_error`;

    try {
      const resp = await fetch(connectUrl, {
        method: "POST",
        body: connectBody,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      const text = await resp.text();

      if (resp.status === 401) {
        this._loungeTokenExpired();
        return false;
      }

      if (resp.status !== 200) {
        this._logger.warn(
          "Unknown reply to connect %i %s",
          resp.status,
          resp.statusText
        );
        return false;
      }

      const lines = text.split("\n");
      for await (const events of this._parseEventChunks(
        asAsyncIterable(lines)
      )) {
        await this._processEvents(events);
      }
      this._commandOffset = 1;
      return this.connected();
    } catch (error) {
      this._logger.error("Handle connect failed", error);
      throw error;
    }
  }

  private _handleSessionResult(statusCode: number, reason: string): boolean {
    if (statusCode === 400 && reason.includes("Unknown SID")) {
      this._connectionLost();
      return false;
    }
    if (statusCode === 410 && reason.includes("Gone")) {
      this._connectionLost();
      return false;
    }
    if (statusCode === 401 && reason.includes("Expired")) {
      this._connectionLost();
      this._loungeTokenExpired();
      return false;
    }
    return true;
  }

  private _commonConnectionParameters(): Record<string, string> {
    return {
      name: this.deviceName,
      loungeIdToken: this.auth.loungeIdToken!,
      SID: this._sid!,
      AID: String(this._lastEventId),
      gsessionid: this._gsession!,
      device: "REMOTE_CONTROL",
      app: "youtube-desktop",
      VER: "8",
      v: "2",
    };
  }

  /**
   * Start listening for events. Updates will be sent to the event_listener passed when creating this object.
   * @throws NotSupportedException if screen does not allow lounge client
   * @throws NotConnectedException if the client is not yet connected to the screen
   */
  async subscribe(): Promise<void> {
    if (!this.connected()) {
      throw new NotConnectedException("Not connected");
    }

    const params = new URLSearchParams({
      ...this._commonConnectionParameters(),
      RID: "rpc",
      CI: "0",
      TYPE: "xmlhttp",
    });

    const url = `${API_BASE}/bc/bind?${params}`;
    this._logger.info("Subscribing to lounge id %s", this.auth.loungeIdToken);

    this._abortController = new AbortController();

    try {
      const resp = await fetch(url, {
        method: "GET",
        signal: this._abortController.signal,
      });

      if (!this._handleSessionResult(resp.status, resp.statusText || "")) {
        return;
      }

      if (!resp.body) {
        this._logger.warn("No response body for subscribe");
        return;
      }

      const reader = resp.body.getReader();
      for await (const events of this._parseEventChunks(
        iterResponseLines(reader)
      )) {
        await this._processEvents(events);
        if (!this.connected()) {
          break;
        }
      }
      this._logger.info(
        "Subscribe completed, status %i %s",
        resp.status,
        resp.statusText
      );
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        this._logger.info("Subscribe aborted");
        return;
      }
      this._logger.error("Handle subscribe failed", error);
      throw error;
    } finally {
      this._abortController = null;
    }
  }

  /**
   * Disconnect from the current session.
   * @throws NotConnectedException if the client is already not connected
   */
  async disconnect(): Promise<boolean> {
    if (!this.connected()) {
      throw new NotConnectedException("Not connected");
    }

    // Abort any ongoing subscribe
    if (this._abortController) {
      this._abortController.abort();
    }

    const commandBody = new URLSearchParams({
      ui: "",
      TYPE: "terminate",
      clientDisconnectReason:
        "MDX_SESSION_DISCONNECT_REASON_DISCONNECTED_BY_USER",
    });

    const params = new URLSearchParams({
      ...this._commonConnectionParameters(),
      CVER: "1",
      RID: String(this._commandOffset),
      auth_failure_option: "send_error",
    });

    const url = `${API_BASE}/bc/bind?${params}`;

    try {
      const resp = await fetch(url, {
        method: "POST",
        body: commandBody,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      const responseText = await resp.text();
      if (!this._handleSessionResult(resp.status, responseText)) {
        return false;
      }

      if (!resp.ok) {
        throw new Error(`Disconnect failed with status ${resp.status}`);
      }

      return true;
    } catch (error) {
      this._logger.error("Disconnect failed", error);
      throw error;
    }
  }

  /**
   * Issue given command with parameters.
   * @throws NotConnectedException if the client is not connected to the screen
   */
  private async _command(
    command: string,
    commandParameters?: Record<string, unknown>
  ): Promise<boolean> {
    if (!this.connected()) {
      throw new NotConnectedException("Not connected");
    }

    const commandBody: Record<string, string> = {
      count: "1",
      ofs: String(this._commandOffset),
      req0__sc: command,
    };

    if (commandParameters) {
      for (const [key, value] of Object.entries(commandParameters)) {
        commandBody[`req0_${key}`] = String(value);
      }
    }

    this._commandOffset += 1;

    const params = new URLSearchParams({
      ...this._commonConnectionParameters(),
      RID: String(this._commandOffset),
    });

    const url = `${API_BASE}/bc/bind?${params}`;
    const body = new URLSearchParams(commandBody);

    try {
      const resp = await fetch(url, {
        method: "POST",
        body,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      const responseText = await resp.text();
      if (!this._handleSessionResult(resp.status, responseText)) {
        return false;
      }

      if (!resp.ok) {
        throw new Error(`Command failed with status ${resp.status}`);
      }

      return true;
    } catch (error) {
      this._logger.error("Command failed", error);
      throw error;
    }
  }

  /**
   * Sends play command to screen
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async play(): Promise<boolean> {
    return await this._command("play");
  }

  /**
   * Sends setPlaylist command to screen to play a specific video
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async playVideo(videoId: string): Promise<boolean> {
    return await this._command("setPlaylist", { videoId });
  }

  /**
   * Sends pause command to screen
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async pause(): Promise<boolean> {
    return await this._command("pause");
  }

  /**
   * Sends previous command to screen
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async previous(): Promise<boolean> {
    return await this._command("previous");
  }

  /**
   * Sends next command to screen
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async next(): Promise<boolean> {
    return await this._command("next");
  }

  /**
   * Seek to given time (seconds)
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async seekTo(time: number): Promise<boolean> {
    return await this._command("seekTo", { newTime: time });
  }

  /**
   * Skips ad if possible
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async skipAd(): Promise<boolean> {
    return await this._command("skipAd");
  }

  /**
   * Set auto play mode enabled/disabled
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async setAutoPlayMode(enabled: boolean): Promise<boolean> {
    return await this._command("setAutoplayMode", {
      autoplayMode: enabled ? "ENABLED" : "DISABLED",
    });
  }

  /**
   * Sets volume to given value (0-100)
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async setVolume(volume: number): Promise<boolean> {
    return await this._command("setVolume", { volume });
  }

  /**
   * Sets the playback speed to given value (0.25-2)
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async setPlaybackSpeed(speed: number): Promise<boolean> {
    return await this._command("setPlaybackSpeed", { playbackSpeed: speed });
  }

  /**
   * Sends a dpad command like a remote.
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async sendDpadCommand(buttonInput: DpadCommand): Promise<boolean> {
    return await this._command("dpadCommand", { key: buttonInput });
  }

  /**
   * Sets the closed captions to the provided BCP-47 language_code if available.
   * Provide the language_code as null to toggle closed captions to off.
   * video_id is always required.
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async setClosedCaptions(
    languageCode: string | null,
    videoId: string
  ): Promise<boolean> {
    const lang = languageCode !== null ? languageCode : "";
    return await this._command("setSubtitlesTrack", {
      languageCode: lang,
      videoId,
    });
  }

  /**
   * Requests a now playing update from the screen.
   * @throws NotConnectedException if the client is not connected to the screen
   */
  async getNowPlaying(): Promise<boolean> {
    return await this._command("getNowPlaying");
  }
}
