import { clsx } from 'clsx';
import {
  type AnchorHTMLAttributes,
  type HTMLAttributes,
  use,
  useMemo,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { getBuildingDefinition } from '@pillage-first/game-assets/utils/buildings';
import type { BuildingField as BuildingFieldType } from '@pillage-first/types/models/building-field';
import type { BuildingEvent } from '@pillage-first/types/models/game-event';
import { BuildingFieldLink } from 'app/(game)/(...village-slug)/(village)/components/building-field-link';
import { BuildingUpgradeIndicator } from 'app/(game)/(...village-slug)/(village)/components/building-upgrade-indicator';
import {
  getBuildingFieldStyle,
  getVillageBuildingVisualSpec,
  type VillageBuildingVisualSpec,
} from 'app/(game)/(...village-slug)/(village)/components/village-building-visual-spec';
import { useBuildingActions } from 'app/(game)/(...village-slug)/(village)/hooks/use-building-actions';
import { useBuildingVirtualLevel } from 'app/(game)/(...village-slug)/(village)/hooks/use-building-virtual-level';
import { VillageMapContext } from 'app/(game)/(...village-slug)/(village)/providers/village-map-context';
import { Countdown } from 'app/(game)/(...village-slug)/components/countdown';
import { useBuildingConstructionStatus } from 'app/(game)/(...village-slug)/hooks/construction/use-building-construction-error-bag';
import { BuildingUpgradeStatusContext } from 'app/(game)/(...village-slug)/providers/building-upgrade-status-provider';
import { CurrentVillageBuildingQueueContext } from 'app/(game)/(...village-slug)/providers/current-village-building-queue-context';
import { useLongPress } from 'app/hooks/use-long-press';

const getLinkClassName = (
  visualSpec: VillageBuildingVisualSpec | null,
): string => {
  if (!visualSpec) {
    return 'inset-[10%] rounded-full';
  }

  // Keeps the sky around tall buildings from covering the plots behind them
  return visualSpec.hasTallSpire
    ? 'inset-x-[12%] top-[20%] bottom-[5%] rounded-2xl'
    : 'inset-x-[8%] top-[10%] bottom-[4%] rounded-2xl';
};

const getBadgeTop = (buildingFieldId: BuildingFieldType['id']): number => {
  // Walls have no artwork of their own, so the badge sits on the gate
  if (buildingFieldId === 40) {
    return 50;
  }

  return buildingFieldId <= 18 ? 78 : 90;
};

const noop = () => {};

type OccupiedBuildingFieldProps = {
  buildingField: BuildingFieldType;
};

type OccupiedBuildingFieldContentProps = {
  buildingField: BuildingFieldType;
  virtualLevel: number;
  currentBuildingFieldBuildingEvent: BuildingEvent | undefined;
  tab: string;
  isHovered?: boolean;
  onUpgrade?: () => void;
  linkProps?: AnchorHTMLAttributes<HTMLAnchorElement>;
} & HTMLAttributes<HTMLDivElement>;

const OccupiedBuildingFieldContent = ({
  buildingField,
  virtualLevel,
  currentBuildingFieldBuildingEvent,
  tab,
  isHovered = false,
  onUpgrade = noop,
  linkProps,
  ...props
}: OccupiedBuildingFieldContentProps) => {
  const { t } = useTranslation();
  const { shouldShowBuildingNames } = use(VillageMapContext);

  const { id: buildingFieldId, buildingId, level } = buildingField;
  const hasEvent = !!currentBuildingFieldBuildingEvent;
  const visualSpec =
    buildingFieldId > 18
      ? getVillageBuildingVisualSpec(buildingFieldId, buildingId, level)
      : null;

  return (
    <div
      data-building-field-id={buildingFieldId}
      className="relative non-selectable"
      style={getBuildingFieldStyle(buildingField)}
      {...props}
    >
      <BuildingFieldLink
        buildingFieldId={buildingFieldId}
        tab={tab}
        aria-label={t('View {{building}} details', {
          building: t(`BUILDINGS.${buildingId}.NAME`),
        })}
        className={clsx(
          'pointer-events-auto absolute focus:outline-hidden focus:ring-2 focus:ring-black/80 dark:focus:ring-ring',
          getLinkClassName(visualSpec),
        )}
        {...linkProps}
      />
      <div
        className={clsx(
          'absolute left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none',
          // Village buildings are close to each other on small screens
          buildingFieldId > 18 && 'max-md:scale-[0.7]',
        )}
        style={{ top: `${getBadgeTop(buildingFieldId)}%` }}
      >
        <BuildingUpgradeIndicator
          isHovered={isHovered}
          buildingField={buildingField}
          nextLevel={virtualLevel + 1}
          buildingEvent={currentBuildingFieldBuildingEvent}
          onUpgrade={onUpgrade}
        />
        {(hasEvent || shouldShowBuildingNames) && (
          <span className="absolute top-full max-md:-mt-1.5 left-1/2 -translate-x-1/2 rounded-xs border border-border bg-background px-0.5 text-3xs whitespace-nowrap md:px-1 md:text-2xs">
            {hasEvent ? (
              <Countdown
                endsAt={
                  currentBuildingFieldBuildingEvent.startsAt +
                  currentBuildingFieldBuildingEvent.duration
                }
              />
            ) : (
              t(`BUILDINGS.${buildingId}.NAME`)
            )}
          </span>
        )}
      </div>
    </div>
  );
};

type OccupiedBuildingFieldActiveProps = {
  buildingField: BuildingFieldType;
  virtualLevel: number;
  currentBuildingFieldBuildingEvent: BuildingEvent | undefined;
  tab: string;
};

const OccupiedBuildingFieldActive = ({
  buildingField,
  virtualLevel,
  currentBuildingFieldBuildingEvent,
  tab,
}: OccupiedBuildingFieldActiveProps) => {
  const { isWiderThanLg } = use(VillageMapContext);
  const { id: buildingFieldId, buildingId } = buildingField;

  const { canUpgrade, variant } = useBuildingConstructionStatus(
    buildingId,
    virtualLevel,
    buildingFieldId,
  );

  const status = useMemo(
    () => ({ canUpgrade, errorBag: [], variant }),
    [canUpgrade, variant],
  );

  const { upgradeBuilding } = useBuildingActions(buildingId, buildingFieldId);

  const onLongPress = () => {
    if (canUpgrade) {
      upgradeBuilding();
    }
  };

  const longPress = useLongPress(onLongPress, 1000);

  const [isHovered, setIsHovered] = useState<boolean>(false);

  return (
    <BuildingUpgradeStatusContext value={status}>
      <OccupiedBuildingFieldContent
        buildingField={buildingField}
        virtualLevel={virtualLevel}
        currentBuildingFieldBuildingEvent={currentBuildingFieldBuildingEvent}
        tab={tab}
        onUpgrade={upgradeBuilding}
        linkProps={isWiderThanLg ? undefined : longPress}
        {...(isWiderThanLg
          ? {
              onMouseEnter: () => setIsHovered(true),
              onMouseLeave: () => setIsHovered(false),
              onFocus: () => setIsHovered(true),
              onBlur: (e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) {
                  setIsHovered(false);
                }
              },
            }
          : {})}
        isHovered={isHovered}
      />
    </BuildingUpgradeStatusContext>
  );
};

export const OccupiedBuildingField = ({
  buildingField,
}: OccupiedBuildingFieldProps) => {
  const { t } = useTranslation();
  const { bookmarks } = use(VillageMapContext);
  const { buildingEventByFieldId } = use(CurrentVillageBuildingQueueContext);

  const { id: buildingFieldId, buildingId } = buildingField;
  const { virtualLevel } = useBuildingVirtualLevel(buildingFieldId);

  const buildingDefinition = getBuildingDefinition(buildingId);
  const isMaxLevel = buildingDefinition.maxLevel === virtualLevel;

  const tab = bookmarks[buildingId] ?? 'default';

  const currentBuildingFieldBuildingEvent =
    buildingEventByFieldId.get(buildingFieldId);

  const content = (
    <OccupiedBuildingFieldContent
      buildingField={buildingField}
      virtualLevel={virtualLevel}
      currentBuildingFieldBuildingEvent={currentBuildingFieldBuildingEvent}
      tab={tab}
    />
  );

  if (isMaxLevel) {
    const status = {
      canUpgrade: false,
      variant: 'blue' as const,
      errorBag: [t("Building can't be upgraded any further")],
    };

    return (
      <BuildingUpgradeStatusContext value={status}>
        {content}
      </BuildingUpgradeStatusContext>
    );
  }

  return (
    <OccupiedBuildingFieldActive
      buildingField={buildingField}
      virtualLevel={virtualLevel}
      currentBuildingFieldBuildingEvent={currentBuildingFieldBuildingEvent}
      tab={tab}
    />
  );
};
