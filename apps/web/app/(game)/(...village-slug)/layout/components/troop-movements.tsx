import { clsx } from 'clsx';
import { Suspense, use, useMemo } from 'react';
import type { TroopMovementCategory } from '@pillage-first/types/dtos/troop-movement';
import { useVillageBuilding } from 'app/(game)/(...village-slug)/hooks/current-village/use-village-building';
import { useVillageTroopMovementStats } from 'app/(game)/(...village-slug)/hooks/troops/use-village-troop-movement-stats';
import { useEventsByType } from 'app/(game)/(...village-slug)/hooks/use-events-by-type';
import { useGameLayoutState } from 'app/(game)/(...village-slug)/hooks/use-game-layout-state';
import { MerchantMovements } from 'app/(game)/(...village-slug)/layout/components/merchant-movements';
import { MovementBadge } from 'app/(game)/(...village-slug)/layout/components/movement-badge';
import { GameLayoutContext } from 'app/(game)/(...village-slug)/providers/game-layout-context';
import { Icon } from 'app/components/icon';

type TroopMovementProps = {
  type: TroopMovementCategory | 'huntingParty' | 'gatheringTrip';
  count: number;
  earliestResolvesAt: number;
  href?: string;
};

const TroopMovement = ({
  type,
  count,
  earliestResolvesAt,
  href,
}: TroopMovementProps) => {
  return (
    <MovementBadge
      icon={
        <Icon
          type={type}
          shouldShowTooltip={false}
          className={clsx(
            'size-4 lg:size-6',
            type === 'offensiveMovementIncoming' && 'animate-scale-pulse',
          )}
        />
      }
      count={count}
      earliestResolvesAt={earliestResolvesAt}
      href={href}
    />
  );
};

const HuntersLodgeHuntMovement = () => {
  const { eventsByType: huntersLodgeHuntEvents } =
    useEventsByType('huntersLodgeHunt');

  const huntersLodge = useVillageBuilding('HUNTERS_LODGE', 1);

  const huntersLodgeLink = useMemo(() => {
    return huntersLodge
      ? `village/${huntersLodge.id}?tab=hunting-party`
      : undefined;
  }, [huntersLodge]);

  if (huntersLodgeHuntEvents.length === 0) {
    return null;
  }

  return (
    <TroopMovement
      type="huntingParty"
      count={huntersLodgeHuntEvents.length}
      earliestResolvesAt={huntersLodgeHuntEvents[0].resolvesAt}
      href={huntersLodgeLink}
    />
  );
};

const GatherersHutGatheringTripMovement = () => {
  const { eventsByType: gatherersHutGatheringTripEvents } = useEventsByType(
    'gatherersHutGatheringTrip',
  );

  const gatherersHut = useVillageBuilding('GATHERERS_HUT', 1);

  const gatherersHutLink = useMemo(() => {
    return gatherersHut
      ? `village/${gatherersHut.id}?tab=gathering-expedition`
      : undefined;
  }, [gatherersHut]);

  if (gatherersHutGatheringTripEvents.length === 0) {
    return null;
  }

  return (
    <TroopMovement
      type="gatheringTrip"
      count={gatherersHutGatheringTripEvents.length}
      earliestResolvesAt={gatherersHutGatheringTripEvents[0].resolvesAt}
      href={gatherersHutLink}
    />
  );
};

const TroopMovementsContent = () => {
  const stats = useVillageTroopMovementStats();
  const { areMobileDetailsVisible } = use(GameLayoutContext);

  const rallyPoint = useVillageBuilding('RALLY_POINT', 1);

  const rallyPointLink = useMemo(() => {
    return rallyPoint
      ? `village/${rallyPoint.id}?tab=troop-movements`
      : undefined;
  }, [rallyPoint]);

  const findNewVillage = stats.get('findNewVillage');
  const adventure = stats.get('adventure');
  const deploymentOutgoing = stats.get('deploymentOutgoing');
  const deploymentIncoming = stats.get('deploymentIncoming');
  const offensiveMovementOutgoing = stats.get('offensiveMovementOutgoing');
  const offensiveMovementIncoming = stats.get('offensiveMovementIncoming');

  return (
    <aside
      className={clsx(
        areMobileDetailsVisible ? 'top-29' : 'top-25',
        'flex flex-col gap-1 lg:gap-2 fixed left-safe lg:top-40 z-20 transition-[left,top] ease-out',
      )}
    >
      {findNewVillage && (
        <TroopMovement
          {...findNewVillage}
          href={rallyPointLink}
        />
      )}
      {adventure && (
        <TroopMovement
          {...adventure}
          href={rallyPointLink}
        />
      )}
      <HuntersLodgeHuntMovement />
      <GatherersHutGatheringTripMovement />
      {deploymentOutgoing && (
        <TroopMovement
          {...deploymentOutgoing}
          href={rallyPointLink}
        />
      )}
      {deploymentIncoming && (
        <TroopMovement
          {...deploymentIncoming}
          href={rallyPointLink}
        />
      )}
      {offensiveMovementOutgoing && (
        <TroopMovement
          {...offensiveMovementOutgoing}
          href={rallyPointLink}
        />
      )}
      {offensiveMovementIncoming && (
        <TroopMovement
          {...offensiveMovementIncoming}
          href={rallyPointLink}
        />
      )}
      <Suspense fallback={null}>
        <MerchantMovements />
      </Suspense>
    </aside>
  );
};

export const TroopMovements = () => {
  const { shouldShowSidebars } = useGameLayoutState();

  if (!shouldShowSidebars) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <TroopMovementsContent />
    </Suspense>
  );
};
