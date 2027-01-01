import { describe, expect, test } from 'vitest';
import { calculateBuildingDurationForLevel } from '@pillage-first/game-assets/utils/buildings';
import type { BuildingUpgradeQueueEntry } from 'app/(game)/(...village-slug)/providers/current-village-building-queue-context';
import { calculateBuildingQueueEnd } from '../building-queue';

const currentTime = 1_000_000;

const activeUpgrade = (buildingFieldId: number, duration: number) =>
  ({
    id: buildingFieldId,
    type: 'buildingLevelChange',
    buildingId: 'WAREHOUSE',
    buildingFieldId,
    level: 2,
    startsAt: currentTime,
    duration,
  }) as BuildingUpgradeQueueEntry;

const scheduledUpgrade = (buildingFieldId: number, level: number) =>
  ({
    id: 100 + level,
    type: 'scheduledBuildingUpgrade',
    buildingId: 'WOODCUTTER',
    buildingFieldId,
    level,
  }) as BuildingUpgradeQueueEntry;

const woodcutterDuration = (level: number) =>
  calculateBuildingDurationForLevel('WOODCUTTER', level);

describe(calculateBuildingQueueEnd, () => {
  test('returns null for an empty queue', () => {
    expect(
      calculateBuildingQueueEnd({
        events: [],
        buildingDurationModifier: 1,
        tribe: 'gauls',
        currentTime,
      }),
    ).toBeNull();
  });

  test('adds scheduled upgrades after the active one', () => {
    expect(
      calculateBuildingQueueEnd({
        events: [
          activeUpgrade(20, 5000),
          scheduledUpgrade(1, 3),
          scheduledUpgrade(1, 4),
        ],
        buildingDurationModifier: 0.5,
        tribe: 'gauls',
        currentTime,
      }),
    ).toBe(
      currentTime +
        5000 +
        (woodcutterDuration(3) + woodcutterDuration(4)) * 0.5,
    );
  });

  test('runs resource and village queues of romans in parallel', () => {
    const villageUpgradeDuration = woodcutterDuration(3) * 10;

    expect(
      calculateBuildingQueueEnd({
        events: [
          activeUpgrade(20, villageUpgradeDuration),
          activeUpgrade(1, 5000),
          scheduledUpgrade(1, 3),
        ],
        buildingDurationModifier: 1,
        tribe: 'romans',
        currentTime,
      }),
    ).toBe(currentTime + villageUpgradeDuration);
  });
});
