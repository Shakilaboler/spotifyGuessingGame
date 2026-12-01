import { InjectionToken } from '@angular/core';

import { GameTrack } from '../../core/spotify/spotify-models';

/**
 * Songs for demo mode. When this token is provided, the game uses these songs
 * instead of calling Spotify, so anyone can play without an account.
 */
export const DEMO_TRACKS = new InjectionToken<readonly GameTrack[]>('DEMO_TRACKS');

interface DemoSong {
  id: string;
  name: string;
  artists: string;
  albumName: string;
}

/**
 * Made-up songs and artists. Any match with a real song is a coincidence.
 * Each cover is an original picture that matches the title, so the blurred cover is the clue.
 * There is no audio in demo mode.
 */
const SONGS: readonly DemoSong[] = [
  {
    id: 'copper-moon',
    name: 'Copper Moon Lullaby',
    artists: 'The Late Orchard',
    albumName: 'Night Fields',
  },
  {
    id: 'saltwater-hours',
    name: 'Saltwater Hours',
    artists: 'Marina Vale',
    albumName: 'Low Tide Letters',
  },
  {
    id: 'northbound-pines',
    name: 'Northbound Pines',
    artists: 'Juniper Static',
    albumName: 'Trailhead',
  },
  { id: 'ember-signal', name: 'Ember Signal', artists: 'Kit Calloway', albumName: 'Campfire Code' },
  {
    id: 'glass-mountain',
    name: 'Glass Mountain Echo',
    artists: 'Halden Ridge',
    albumName: 'High Country',
  },
  {
    id: 'starlight-ledger',
    name: 'Starlight Ledger',
    artists: 'Nova Lark',
    albumName: 'Small Hours',
  },
  {
    id: 'lantern-street-rain',
    name: 'Rain on Lantern Street',
    artists: 'Paper Crane Club',
    albumName: 'Umbrella Weather',
  },
  {
    id: 'heartwood-avenue',
    name: 'Heartwood Avenue',
    artists: 'Sable and Finch',
    albumName: 'Front Porch',
  },
  {
    id: 'thunder-orchard',
    name: 'Thunder Orchard',
    artists: 'Bolt Theory',
    albumName: 'Summer Storms',
  },
  {
    id: 'silver-key',
    name: 'Silver Key Shuffle',
    artists: 'Ottoline Brass',
    albumName: 'Back Door Blues',
  },
  {
    id: 'paper-boat',
    name: 'Paper Boat Parade',
    artists: 'Harbor Kites',
    albumName: 'Puddle Jumpers',
  },
  {
    id: 'sunday-sunrise',
    name: 'Sunday Sunrise Run',
    artists: 'Goldie Marsh',
    albumName: 'Early Start',
  },
  {
    id: 'falling-leaf',
    name: 'Falling Leaf Waltz',
    artists: 'Wren Avenue',
    albumName: 'October Rooms',
  },
  { id: 'diamond-static', name: 'Diamond Static', artists: 'Quarry Lights', albumName: 'Facets' },
  { id: 'snowline-radio', name: 'Snowline Radio', artists: 'Ivy Hollow', albumName: 'Winter Dial' },
  {
    id: 'westbound-arrow',
    name: 'Arrow to the Coast',
    artists: 'Westbound Twelve',
    albumName: 'Open Road',
  },
];

/** The demo songs in the shape the game uses. Cover paths are relative to the app base URL. */
export const DEMO_TRACK_LIST: readonly GameTrack[] = SONGS.map((song) => ({
  id: `demo-${song.id}`,
  uri: `demo:track:${song.id}`,
  name: song.name,
  artists: song.artists,
  albumName: song.albumName,
  albumArtUrl: `demo-art/${song.id}.svg`,
  previewUrl: null,
  durationMs: 180_000,
}));
