// Minimal typed wrapper around the Spotify Web Playback SDK.
// https://developer.spotify.com/documentation/web-playback-sdk

export interface WebPlaybackPlayer {
  connect(): Promise<boolean>;
  disconnect(): void;
  pause(): Promise<void>;
  resume(): Promise<void>;
  togglePlay(): Promise<void>;
  activateElement(): Promise<void>;
  addListener(event: string, callback: (payload: unknown) => void): boolean;
}

interface WebPlaybackSdk {
  Player: new (options: {
    name: string;
    getOAuthToken: (callback: (token: string) => void) => void;
    volume?: number;
  }) => WebPlaybackPlayer;
}

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady?: () => void;
    Spotify?: WebPlaybackSdk;
  }
}

const SDK_URL = 'https://sdk.scdn.co/spotify-player.js';
const TIMEOUT_MS = 10_000;

let sdkPromise: Promise<WebPlaybackSdk> | null = null;

/** Adds the SDK script once and resolves when it is ready. */
export function loadWebPlaybackSdk(doc: Document = document): Promise<WebPlaybackSdk> {
  const win = doc.defaultView;
  if (win?.Spotify) return Promise.resolve(win.Spotify);

  sdkPromise ??= new Promise<WebPlaybackSdk>((resolve, reject) => {
    if (!win) {
      reject(new Error('No browser window.'));
      return;
    }
    const timer = setTimeout(
      () => reject(new Error('The Spotify player took too long to load.')),
      TIMEOUT_MS,
    );
    win.onSpotifyWebPlaybackSDKReady = () => {
      clearTimeout(timer);
      if (win.Spotify) resolve(win.Spotify);
      else reject(new Error('The Spotify player did not load.'));
    };
    const script = doc.createElement('script');
    script.src = SDK_URL;
    script.async = true;
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error('The Spotify player could not be downloaded.'));
    };
    doc.head.appendChild(script);
  }).catch((error: unknown) => {
    sdkPromise = null;
    throw error;
  });
  return sdkPromise;
}

const FRIENDLY_ERRORS: Record<string, string> = {
  initialization_error:
    'This browser cannot play Spotify in the page. Mobile browsers are not supported.',
  authentication_error: 'Spotify did not accept the login for in-page playback.',
  account_error: 'In-page playback needs a Spotify Premium account.',
};

/** Creates a player and waits for its device id. */
export async function connectWebPlayer(
  getToken: () => Promise<string | null>,
  doc: Document = document,
): Promise<{ player: WebPlaybackPlayer; deviceId: string }> {
  const sdk = await loadWebPlaybackSdk(doc);
  const player = new sdk.Player({
    name: "Who's Who game",
    volume: 0.8,
    getOAuthToken: (callback) => {
      void getToken().then((token) => {
        if (token) callback(token);
      });
    },
  });

  const deviceId = await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('The Spotify player did not connect in time.')),
      TIMEOUT_MS,
    );
    const fail = (key: string) => () => {
      clearTimeout(timer);
      reject(new Error(FRIENDLY_ERRORS[key]));
    };
    for (const key of Object.keys(FRIENDLY_ERRORS)) {
      player.addListener(key, fail(key));
    }
    player.addListener('ready', (payload) => {
      clearTimeout(timer);
      const id = (payload as { device_id?: unknown }).device_id;
      if (typeof id === 'string') resolve(id);
      else reject(new Error('The Spotify player did not report a device.'));
    });
    void player.connect().then((ok) => {
      if (!ok) {
        clearTimeout(timer);
        reject(new Error('The Spotify player could not connect.'));
      }
    });
  });

  return { player, deviceId };
}
