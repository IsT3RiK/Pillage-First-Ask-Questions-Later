import { calculateBuildingDurationForLevel } from '@pillage-first/game-assets/utils/buildings';
import type { Tribe } from '@pillage-first/types/models/tribe';
import type { BuildingUpgradeQueueEntry } from 'app/(game)/(...village-slug)/providers/current-village-building-queue-context';

type CalculateBuildingQueueEndArgs = {
  events: BuildingUpgradeQueueEntry[];
  buildingDurationModifier: number;
  tribe: Tribe;
  currentTime: number;
};

/** Returns when the last upgrade finishes, assuming that every scheduled upgrade can start on time. */
export const calculateBuildingQueueEnd = ({
  events,
  buildingDurationModifier,
  tribe,
  currentTime,
}: CalculateBuildingQueueEndArgs): number | null => {
  if (events.length === 0) {
    return null;
  }

  // Romans build resource fields and village buildings at the same time
  const queues =
    tribe === 'romans'
      ? [
          events.filter(({ buildingFieldId }) => buildingFieldId <= 18),
          events.filter(({ buildingFieldId }) => buildingFieldId > 18),
        ]
      : [events];

  const queueEnds = queues.map((queue) => {
    let activeUpgradeEnd = currentTime;
    let scheduledDuration = 0;

    for (const event of queue) {
      if (event.type === 'scheduledBuildingUpgrade') {
        scheduledDuration +=
          calculateBuildingDurationForLevel(event.buildingId, event.level) *
          buildingDurationModifier;
      } else {
        activeUpgradeEnd = Math.max(
          activeUpgradeEnd,
          event.startsAt + event.duration,
        );
      }
    }

    return activeUpgradeEnd + scheduledDuration;
  });

  return Math.max(...queueEnds);
};
