import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  type BuildingId,
  buildingIdSchema,
} from '@pillage-first/types/models/building';
import {
  getBackdropIllustrationSrc as getVersionedBackdropSrc,
  getBuildingIllustrationSrc as getVersionedBuildingSrc,
  TRIBE_ILLUSTRATION_OVERRIDES,
} from '../building-illustration-src';

const stripVersion = (url: string) => url.replace(/\?v=.+$/u, '');

const getBackdropIllustrationSrc = (
  ...args: Parameters<typeof getVersionedBackdropSrc>
) => stripVersion(getVersionedBackdropSrc(...args));

const getBuildingIllustrationSrc = (
  ...args: Parameters<typeof getVersionedBuildingSrc>
) => {
  const url = getVersionedBuildingSrc(...args);
  return url === null ? null : stripVersion(url);
};

const publicDir = resolve(import.meta.dirname, '../../../../public');

const wallIds = new Set<BuildingId>([
  'ROMAN_WALL',
  'GAUL_WALL',
  'TEUTONIC_WALL',
  'HUN_WALL',
  'EGYPTIAN_WALL',
  'SPARTAN_WALL',
  'NATURE_WALL',
  'NATAR_WALL',
]);

describe('building-illustration-src', () => {
  test('maps every non-wall building to a unique existing default illustration', () => {
    const seen = new Set<string>();

    for (const buildingId of buildingIdSchema.options) {
      const stdPath = getBuildingIllustrationSrc(buildingId, { level: 1 });

      if (wallIds.has(buildingId)) {
        expect(stdPath).toBeNull();
        continue;
      }

      expect(stdPath).toMatch(/^\/illustrations\/.+\.webp$/u);
      expect(seen.has(stdPath!)).toBe(false);
      seen.add(stdPath!);

      expect(existsSync(resolve(publicDir, stdPath!.slice(1)))).toBe(true);
    }
  });

  test('adds the app version to illustration URLs', () => {
    expect(getVersionedBuildingSrc('BARRACKS', { level: 1 })).toMatch(
      /\.webp\?v=.+$/u,
    );
    expect(getVersionedBackdropSrc('village', { wallLevel: 1 })).toMatch(
      /\.jpg\?v=.+$/u,
    );
  });

  test('uses scaffolding for level-0 village buildings but not resource fields', () => {
    expect(getBuildingIllustrationSrc('BARRACKS', { level: 0 })).toBe(
      '/illustrations/building-scaffolding.webp',
    );
    expect(
      getBuildingIllustrationSrc('BARRACKS', { level: 0, tribe: 'egyptians' }),
    ).toBe('/illustrations/tribes/egyptians/building-scaffolding.webp');
    expect(
      getBuildingIllustrationSrc('WHEAT_FIELD', {
        level: 0,
        tribe: 'egyptians',
      }),
    ).toBe('/illustrations/biome-wheat.webp');
  });

  test('resolves Egyptian tribe overrides and shares default resource biomes cleanly', () => {
    expect(
      getBuildingIllustrationSrc('MAIN_BUILDING', {
        level: 5,
        tribe: 'egyptians',
      }),
    ).toBe('/illustrations/tribes/egyptians/building-main.webp');
    expect(
      getBuildingIllustrationSrc('WATERWORKS', {
        level: 1,
        tribe: 'egyptians',
      }),
    ).toBe('/illustrations/tribes/egyptians/building-waterworks.webp');

    // Non-Egyptian tribe-exclusive buildings fall back to default set with zero 404s
    expect(
      getBuildingIllustrationSrc('BREWERY', { level: 1, tribe: 'egyptians' }),
    ).toBe('/illustrations/building-brewery.webp');
    expect(
      getBuildingIllustrationSrc('TRAPPER', { level: 1, tribe: 'egyptians' }),
    ).toBe('/illustrations/building-trapper.webp');

    // Resource biomes are shared across all tribes
    expect(
      getBuildingIllustrationSrc('WHEAT_FIELD', { level: 1, tribe: 'romans' }),
    ).toBe('/illustrations/biome-wheat.webp');
    expect(
      getBuildingIllustrationSrc('WOODCUTTER', { level: 1, tribe: 'huns' }),
    ).toBe('/illustrations/biome-wood.webp');

    // Romans, Gauls, Huns, and Spartans resolve their dedicated tribe buildings
    expect(
      getBuildingIllustrationSrc('MAIN_BUILDING', {
        level: 1,
        tribe: 'romans',
      }),
    ).toBe('/illustrations/tribes/romans/building-main.webp');
    expect(
      getBuildingIllustrationSrc('BARRACKS', { level: 1, tribe: 'gauls' }),
    ).toBe('/illustrations/tribes/gauls/building-barracks.webp');
    expect(
      getBuildingIllustrationSrc('STABLE', { level: 1, tribe: 'huns' }),
    ).toBe('/illustrations/tribes/huns/building-stable.webp');
    expect(
      getBuildingIllustrationSrc('BARRACKS', { level: 1, tribe: 'spartans' }),
    ).toBe('/illustrations/tribes/spartans/building-barracks.webp');

    // Spartans share Roman Mediterranean utility buildings via pack fallback, and default Greek Asclepeion
    expect(
      getBuildingIllustrationSrc('WAREHOUSE', { level: 1, tribe: 'spartans' }),
    ).toBe('/illustrations/tribes/romans/building-warehouse.webp');
    expect(
      getBuildingIllustrationSrc('ASCLEPEION', { level: 1, tribe: 'spartans' }),
    ).toBe('/illustrations/building-asclepeion.webp');

    // Teutons share default medieval northern European buildings
    expect(
      getBuildingIllustrationSrc('MAIN_BUILDING', {
        level: 1,
        tribe: 'teutons',
      }),
    ).toBe('/illustrations/building-main.webp');

    // Tribe backdrops resolve per tribe (with Teutons sharing default unwalled backdrops)
    expect(
      getBackdropIllustrationSrc('village', { wallLevel: 1, tribe: 'teutons' }),
    ).toBe('/illustrations/tribes/teutons/village-backdrop.jpg');
    expect(
      getBackdropIllustrationSrc('village', { wallLevel: 0, tribe: 'teutons' }),
    ).toBe('/illustrations/village-backdrop-unwalled.jpg');
    expect(
      getBackdropIllustrationSrc('village', { wallLevel: 1, tribe: 'romans' }),
    ).toBe('/illustrations/tribes/romans/village-backdrop.jpg');
    expect(
      getBackdropIllustrationSrc('village', {
        wallLevel: 1,
        tribe: 'spartans',
      }),
    ).toBe('/illustrations/tribes/spartans/village-backdrop.jpg');
    expect(
      getBackdropIllustrationSrc('village', {
        wallLevel: 0,
        tribe: 'spartans',
      }),
    ).toBe('/illustrations/tribes/spartans/village-backdrop-unwalled.jpg');
  });

  test('resolves walled and unwalled backdrops per tribe with fallback', () => {
    expect(
      getBackdropIllustrationSrc('valley', {
        wallLevel: 0,
        tribe: 'egyptians',
      }),
    ).toBe('/illustrations/tribes/egyptians/valley-backdrop-unwalled.jpg');
    expect(
      getBackdropIllustrationSrc('valley', {
        wallLevel: 3,
        tribe: 'egyptians',
      }),
    ).toBe('/illustrations/tribes/egyptians/valley-backdrop.jpg');
    expect(
      getBackdropIllustrationSrc('village', {
        wallLevel: 0,
        tribe: 'egyptians',
      }),
    ).toBe('/illustrations/tribes/egyptians/village-backdrop-unwalled.jpg');
    expect(
      getBackdropIllustrationSrc('village', {
        wallLevel: 1,
        tribe: 'egyptians',
      }),
    ).toBe('/illustrations/tribes/egyptians/village-backdrop.jpg');

    expect(
      getBackdropIllustrationSrc('village', { wallLevel: 1, tribe: 'gauls' }),
    ).toBe('/illustrations/tribes/gauls/village-backdrop.jpg');
    expect(
      getBackdropIllustrationSrc('village', { wallLevel: 1, tribe: 'huns' }),
    ).toBe('/illustrations/tribes/huns/village-backdrop.jpg');
    expect(
      getBackdropIllustrationSrc('village', { wallLevel: 1, tribe: 'nature' }),
    ).toBe('/illustrations/village-backdrop.jpg');
  });

  test('every declared tribe override file exists on disk', () => {
    for (const [tribe, filenames] of Object.entries(
      TRIBE_ILLUSTRATION_OVERRIDES,
    )) {
      if (!filenames) {
        continue;
      }
      for (const filename of filenames) {
        const stdFile = resolve(
          publicDir,
          'illustrations/tribes',
          tribe,
          filename,
        );
        expect(existsSync(stdFile)).toBe(true);
      }
    }
  });
});
