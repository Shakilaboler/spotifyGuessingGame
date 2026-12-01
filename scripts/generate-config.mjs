// Writes public/app-config.json from environment variables or a local .env file.
// The Spotify Client ID is public by design. The app never uses a client secret.
// public/app-config.json is git-ignored, so real values never land in the repository.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function readDotEnv(file) {
  if (!existsSync(file)) return {};
  const values = {};
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return values;
}

const fileValues = readDotEnv(join(root, '.env'));
const read = (key) => (process.env[key] ?? fileValues[key] ?? '').trim();

const config = {
  spotifyClientId: read('SPOTIFY_CLIENT_ID'),
  spotifyRedirectUri: read('SPOTIFY_REDIRECT_URI'),
};

writeFileSync(join(root, 'public', 'app-config.json'), `${JSON.stringify(config, null, 2)}\n`);

if (!config.spotifyClientId) {
  console.warn(
    'SPOTIFY_CLIENT_ID is not set. The app will build and show setup steps instead of the login button.',
  );
} else {
  console.log('Wrote public/app-config.json');
}
