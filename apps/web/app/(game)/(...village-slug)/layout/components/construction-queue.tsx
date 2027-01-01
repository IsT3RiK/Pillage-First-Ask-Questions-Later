import { useClickOutside } from '@mantine/hooks';
import { clsx } from 'clsx';
import { Suspense, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImHammer } from 'react-icons/im';
import { IoIosArrowRoundForward } from 'react-icons/io';
import {
  LuChevronDown,
  LuChevronUp,
  LuConstruction,
  LuGripVertical,
} from 'react-icons/lu';
import { MdCancel } from 'react-icons/md';
import { useLocation } from 'react-router';
import {
  calculateBuildingCostForLevel,
  calculateBuildingDurationForLevel,
  MAX_BUILDING_QUEUE_LENGTH,
} from '@pillage-first/game-assets/utils/buildings';
import { Countdown } from 'app/(game)/(...village-slug)/components/countdown';
import { Resources } from 'app/(game)/(...village-slug)/components/resources';
import {
  ScheduledUpgradeWarning,
  ScheduledUpgradeWarningIcon,
} from 'app/(game)/(...village-slug)/components/scheduled-upgrade-warning';
import { useConstructionQueue } from 'app/(game)/(...village-slug)/hooks/construction/use-construction-queue';
import {
  type ScheduledBuildingUpgradeReadiness,
  useScheduledBuildingUpgradeReadiness,
} from 'app/(game)/(...village-slug)/hooks/construction/use-scheduled-building-upgrade-readiness';
import type { ScheduledBuildingUpgrade } from 'app/(game)/(...village-slug)/hooks/construction/use-scheduled-building-upgrades';
import { useComputedEffect } from 'app/(game)/(...village-slug)/hooks/use-computed-effect';
import { useCountdown } from 'app/(game)/(...village-slug)/hooks/use-countdown';
import { useGameLayoutState } from 'app/(game)/(...village-slug)/hooks/use-game-layout-state';
import { useTribe } from 'app/(game)/(...village-slug)/hooks/use-tribe';
import {
  type ConstructionQueueDragHandlers,
  useConstructionQueueDrag,
} from 'app/(game)/(...village-slug)/layout/hooks/use-construction-queue-drag';
import {
  type BuildingUpgradeQueueEntry,
  getBuildingUpgradeQueueEntryKey,
} from 'app/(game)/(...village-slug)/providers/current-village-building-queue-context';
import { calculateBuildingQueueEnd } from 'app/(game)/(...village-slug)/utils/building-queue';
import { getBuildingIllustrationSrc } from 'app/(game)/utils/building-illustration-src';
import { getCurrentTime } from 'app/(game)/utils/timer';
import { useIntl } from 'app/hooks/use-intl';
import { useMediaQuery } from 'app/hooks/use-media-query';
import { formatDuration, formatRelativeDay, formatTime } from 'app/utils/time';

const MS_IN_MINUTE = 60 * 1000;
const MS_IN_HOUR = 60 * MS_IN_MINUTE;
const MS_IN_DAY = 24 * MS_IN_HOUR;

const iconClassName =
  'text-2xl lg:text-3xl bg-background text-muted-foreground px-2 py-2.5 box-content border border-border rounded-xs transition-colors';

type DropTargetStatus = 'valid' | 'invalid';

const getBuildingUpgradeCost = ({
  buildingId,
  level,
}: Pick<BuildingUpgradeQueueEntry, 'buildingId' | 'level'>): number[] =>
  calculateBuildingCostForLevel(buildingId, level);

const getTotalBuildingUpgradeCost = (
  events: Pick<BuildingUpgradeQueueEntry, 'buildingId' | 'level'>[],
): number[] => {
  const totalCost = [0, 0, 0, 0];

  for (const event of events) {
    const eventCost = getBuildingUpgradeCost(event);

    for (const [index, cost] of eventCost.entries()) {
      totalCost[index] += cost;
    }
  }

  return totalCost;
};

type ConstructionQueueCostProps = {
  resources: number[];
  label?: string;
};

const ConstructionQueueCost = ({
  label,
  resources,
}: ConstructionQueueCostProps) => (
  <span className="flex max-w-full flex-wrap items-center gap-1 text-xs text-foreground [&>span]:whitespace-nowrap">
    {label && <span className="text-muted-foreground">{label}:</span>}
    <Resources
      iconClassName="size-4"
      resources={resources}
    />
  </span>
);

const BuildingImage = ({
  buildingEvent,
}: {
  buildingEvent: BuildingUpgradeQueueEntry;
}) => {
  const tribe = useTribe();
  const { buildingId, level } = buildingEvent;
  const src = getBuildingIllustrationSrc(buildingId, { level, tribe });

  return src ? (
    <img
      src={src}
      alt=""
      draggable={false}
      className="h-full object-contain"
    />
  ) : (
    <LuConstruction className="text-2xl text-muted-foreground" />
  );
};

const CompactBuildingImage = ({
  buildingEvent,
}: {
  buildingEvent: BuildingUpgradeQueueEntry;
}) => {
  const { level, type } = buildingEvent;
  const isScheduledEvent = type === 'scheduledBuildingUpgrade';

  return (
    <span
      className={clsx(
        'flex h-11 items-center justify-center',
        isScheduledEvent ? 'w-11' : 'w-20 pb-2.5',
      )}
    >
      <BuildingImage buildingEvent={buildingEvent} />
      <span className="absolute top-0 left-0 min-w-4 rounded-br-xs bg-background px-0.5 text-center text-2xs font-semibold">
        {level}
      </span>
    </span>
  );
};

type ReadinessProps = {
  readiness?: ScheduledBuildingUpgradeReadiness;
  readinessMessage?: string;
};

type ConstructionQueueBuildingProps = ReadinessProps & {
  buildingEvent: BuildingUpgradeQueueEntry;
  isDragging?: boolean;
  dragHandlers?: ConstructionQueueDragHandlers;
  dropTargetStatus?: DropTargetStatus;
  onCancel: (buildingEvent: BuildingUpgradeQueueEntry) => void;
};

const ConstructionQueueBuilding = ({
  buildingEvent,
  isDragging = false,
  dragHandlers,
  dropTargetStatus,
  readiness,
  readinessMessage,
  onCancel,
}: ConstructionQueueBuildingProps) => {
  const { t } = useTranslation();
  const { total: buildingDurationModifier } =
    useComputedEffect('buildingDuration');
  const isScheduledEvent = buildingEvent.type === 'scheduledBuildingUpgrade';
  const scheduledEventCost = isScheduledEvent
    ? getBuildingUpgradeCost(buildingEvent)
    : null;

  return (
    <div
      className={clsx(
        'relative flex items-center gap-2 overflow-hidden rounded-sm border border-border bg-background px-2 py-1 transition-[background-color,border-color,color,opacity] non-selectable',
        isDragging && 'opacity-60',
        dropTargetStatus === 'valid' &&
          "before:pointer-events-none before:absolute before:inset-0 before:bg-emerald-400/20 before:content-['']",
        dropTargetStatus === 'invalid' &&
          "before:pointer-events-none before:absolute before:inset-0 before:bg-red-500/15 before:content-['']",
      )}
    >
      {isScheduledEvent && dragHandlers ? (
        <button
          aria-label={t('Reorder scheduled construction')}
          className="cursor-grab touch-none active:cursor-grabbing"
          onPointerCancel={dragHandlers.onDragEnd}
          onPointerDown={(event) =>
            dragHandlers.onDragStart(event, buildingEvent.id)
          }
          onPointerMove={dragHandlers.onDragMove}
          onPointerUp={dragHandlers.onDragEnd}
          type="button"
        >
          <LuGripVertical className="text-xl px-1 box-content text-muted-foreground lg:text-2xl" />
        </button>
      ) : (
        <LuConstruction
          aria-label={t('Under construction')}
          className="text-xl px-1 box-content text-muted-foreground lg:text-2xl"
        />
      )}
      <span className="flex size-10 shrink-0 items-center justify-center">
        <BuildingImage buildingEvent={buildingEvent} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col border-x border-border px-2 transition-colors">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap">
            <b className="truncate text-sm">
              {t(`BUILDINGS.${buildingEvent.buildingId}.NAME`)}
            </b>
            <span className="inline-flex shrink-0 items-center text-xs">
              ({buildingEvent.level - 1} <IoIosArrowRoundForward />{' '}
              {buildingEvent.level})
            </span>
          </span>
          {isScheduledEvent && (
            <span
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs text-muted-foreground"
              title={t('Upgrade duration')}
            >
              {formatTime(
                calculateBuildingDurationForLevel(
                  buildingEvent.buildingId,
                  buildingEvent.level,
                ) * buildingDurationModifier,
              )}
            </span>
          )}
        </div>
        {!isScheduledEvent && (
          <span className="text-sm">
            <Countdown
              endsAt={buildingEvent.startsAt + buildingEvent.duration}
            />
          </span>
        )}
        {scheduledEventCost && (
          <ConstructionQueueCost resources={scheduledEventCost} />
        )}
        {readiness && readinessMessage && (
          <ScheduledUpgradeWarning
            message={readinessMessage}
            readiness={readiness}
          />
        )}
      </div>

      <button
        aria-label={t('Cancel building construction')}
        onClick={() => onCancel(buildingEvent)}
        type="button"
      >
        <MdCancel className="text-xl text-red-400 lg:text-2xl" />
      </button>
    </div>
  );
};

type CompactConstructionQueueBuildingProps = ReadinessProps & {
  buildingEvent: BuildingUpgradeQueueEntry;
  isDragging: boolean;
  isSelected: boolean;
  onClick: () => void;
  dragHandlers: ConstructionQueueDragHandlers;
  dropTargetStatus?: DropTargetStatus;
};

const CompactConstructionQueueBuilding = ({
  buildingEvent,
  isDragging,
  isSelected,
  onClick,
  dragHandlers,
  dropTargetStatus,
  readiness,
  readinessMessage,
}: CompactConstructionQueueBuildingProps) => {
  const { t } = useTranslation();
  const isScheduledEvent = buildingEvent.type === 'scheduledBuildingUpgrade';

  return (
    <button
      aria-label={t(`BUILDINGS.${buildingEvent.buildingId}.NAME`)}
      aria-pressed={isSelected}
      className={clsx(
        'relative flex flex-col overflow-hidden rounded-xs border bg-background transition-[background-color,border-color,color,opacity] non-selectable',
        isSelected ? 'border-foreground' : 'border-border',
        isDragging && 'opacity-60',
        dropTargetStatus === 'valid' &&
          "before:pointer-events-none before:absolute before:inset-0 before:bg-emerald-400/20 before:content-['']",
        dropTargetStatus === 'invalid' &&
          "before:pointer-events-none before:absolute before:inset-0 before:bg-red-500/15 before:content-['']",
        isScheduledEvent
          ? 'touch-none cursor-grab active:cursor-grabbing'
          : 'cursor-pointer',
      )}
      data-tooltip-content={readinessMessage}
      data-tooltip-id={readinessMessage ? 'general-tooltip' : undefined}
      onClick={onClick}
      onPointerCancel={isScheduledEvent ? dragHandlers.onDragEnd : undefined}
      onPointerDown={
        isScheduledEvent
          ? (event) => dragHandlers.onDragStart(event, buildingEvent.id)
          : undefined
      }
      onPointerMove={isScheduledEvent ? dragHandlers.onDragMove : undefined}
      onPointerUp={isScheduledEvent ? dragHandlers.onDragEnd : undefined}
      type="button"
    >
      {isScheduledEvent ? (
        <>
          <CompactBuildingImage buildingEvent={buildingEvent} />
          {readiness && readinessMessage && (
            <ScheduledUpgradeWarningIcon
              className="absolute top-0 right-0 size-3.5 rounded-bl-xs bg-background"
              readiness={readiness}
            />
          )}
          <LuGripVertical className="absolute bottom-0 right-0 text-xs text-muted-foreground" />
        </>
      ) : (
        <>
          <CompactBuildingImage buildingEvent={buildingEvent} />
          <Countdown
            className="absolute bottom-0 left-0 w-full border-t border-border bg-background text-center text-2xs leading-none whitespace-nowrap transition-colors"
            endsAt={buildingEvent.startsAt + buildingEvent.duration}
          />
        </>
      )}
    </button>
  );
};

type ConstructionQueueEventSlotProps = ReadinessProps & {
  event: BuildingUpgradeQueueEntry;
  showDetails: boolean;
  draggedId: number | null;
  dropSourceId: number | null;
  selectedEventKey: string | null;
  dragHandlers: ConstructionQueueDragHandlers;
  validDropTargetIds: Set<number>;
  onCancel: (buildingEvent: BuildingUpgradeQueueEntry) => void;
  onSelect: (event: BuildingUpgradeQueueEntry) => void;
};

const ConstructionQueueEventSlot = ({
  event,
  showDetails,
  draggedId,
  dropSourceId,
  selectedEventKey,
  dragHandlers,
  validDropTargetIds,
  readiness,
  readinessMessage,
  onCancel,
  onSelect,
}: ConstructionQueueEventSlotProps) => {
  const eventKey = getBuildingUpgradeQueueEntryKey(event);
  const isScheduledEvent = event.type === 'scheduledBuildingUpgrade';
  const isDragging = isScheduledEvent && event.id === draggedId;
  const dropTargetStatus =
    isScheduledEvent && dropSourceId !== null && event.id !== dropSourceId
      ? validDropTargetIds.has(event.id)
        ? 'valid'
        : 'invalid'
      : undefined;

  return (
    <li data-scheduled-upgrade-id={isScheduledEvent ? event.id : undefined}>
      {showDetails ? (
        <ConstructionQueueBuilding
          buildingEvent={event}
          dropTargetStatus={dropTargetStatus}
          dragHandlers={dragHandlers}
          isDragging={isDragging}
          onCancel={onCancel}
          readiness={readiness}
          readinessMessage={readinessMessage}
        />
      ) : (
        <CompactConstructionQueueBuilding
          buildingEvent={event}
          dropTargetStatus={dropTargetStatus}
          dragHandlers={dragHandlers}
          isDragging={isDragging}
          isSelected={eventKey === selectedEventKey}
          onClick={() => onSelect(event)}
          readiness={readiness}
          readinessMessage={readinessMessage}
        />
      )}
    </li>
  );
};

type ConstructionQueueSummaryProps = {
  endsAt: number;
  className?: string;
};

const ConstructionQueueSummary = ({
  endsAt,
  className,
}: ConstructionQueueSummaryProps) => {
  const { t } = useTranslation();
  const intl = useIntl();
  const currentTime = useCountdown();

  const remainingTime = Math.max(0, endsAt - currentTime);
  const day = formatRelativeDay(endsAt, currentTime, intl);
  const time = intl.shortTime.format(endsAt);
  const label = `${t('Everything finished')}: ${t('{{day}} at {{time}}', { day, time })}`;

  // Seconds only matter during the last hour
  const remainingLabel = formatDuration(
    remainingTime > MS_IN_HOUR
      ? Math.ceil(remainingTime / MS_IN_MINUTE) * MS_IN_MINUTE
      : remainingTime,
    intl,
    { omitZeroSeconds: remainingTime > MS_IN_HOUR },
  );

  return (
    <span
      className={clsx(
        'flex whitespace-nowrap text-xs leading-tight tabular-nums',
        className,
      )}
      title={label}
    >
      <span className="font-semibold">{remainingLabel}</span>
      <span className="inline-flex items-center text-muted-foreground">
        <IoIosArrowRoundForward
          aria-hidden="true"
          className="text-base"
        />
        <span className="sr-only">{label}</span>
        <span aria-hidden="true">
          {/* Within a day, the time alone is unambiguous */}
          {remainingTime < MS_IN_DAY ? time : `${day} ${time}`}
        </span>
      </span>
    </span>
  );
};

type ConstructionQueueContentProps = {
  isExtended: boolean;
  onClose: () => void;
  onToggle: () => void;
};

const ConstructionQueueContent = ({
  isExtended,
  onClose,
  onToggle,
}: ConstructionQueueContentProps) => {
  const { t } = useTranslation();
  const {
    buildingUpgradeEvents,
    getSlots,
    cancelBuildingUpgradeQueueEntry,
    reorderScheduledBuildingUpgrades,
  } = useConstructionQueue();
  const isWiderThanLg = useMediaQuery('(min-width: 1024px)');
  const tribe = useTribe();
  const { total: buildingDurationModifier } =
    useComputedEffect('buildingDuration');
  const { pathname } = useLocation();
  // On desktop, other pages have their content in the middle, so the queue stays in the corner there
  const isCentered = /\/(?:resources|village)\/?$/u.test(pathname);
  const [selectedEventKey, setSelectedEventKey] = useState<string | null>(null);

  const activeEvents = useMemo(
    () =>
      buildingUpgradeEvents.filter(
        (event) => event.type !== 'scheduledBuildingUpgrade',
      ),
    [buildingUpgradeEvents],
  );

  const scheduledEvents = useMemo(
    () =>
      buildingUpgradeEvents.filter(
        (event): event is ScheduledBuildingUpgrade =>
          event.type === 'scheduledBuildingUpgrade',
      ),
    [buildingUpgradeEvents],
  );

  const {
    dragHandlers,
    draggedId,
    orderedEvents: orderedScheduledEvents,
    validDropTargetIds,
  } = useConstructionQueueDrag(
    scheduledEvents,
    reorderScheduledBuildingUpgrades,
  );

  const { readinessById, getReadinessTooltip } =
    useScheduledBuildingUpgradeReadiness(orderedScheduledEvents);

  const getReadinessProps = (
    event: BuildingUpgradeQueueEntry,
  ): ReadinessProps => {
    if (event.type !== 'scheduledBuildingUpgrade') {
      return {};
    }

    const readiness = readinessById.get(event.id);

    return { readiness, readinessMessage: getReadinessTooltip(readiness) };
  };

  const totalScheduledConstructionCost = useMemo(
    () => getTotalBuildingUpgradeCost(orderedScheduledEvents),
    [orderedScheduledEvents],
  );

  const orderedEvents = [...activeEvents, ...orderedScheduledEvents];
  const selectedEvent = orderedEvents.find(
    (event) => getBuildingUpgradeQueueEntryKey(event) === selectedEventKey,
  );
  const dropSourceId = draggedId;

  const containerRef = useClickOutside<HTMLElement>(() => {
    if (isWiderThanLg) {
      return;
    }

    onClose();
    setSelectedEventKey(null);
  });

  const queueEndsAt = calculateBuildingQueueEnd({
    events: orderedEvents,
    buildingDurationModifier,
    tribe,
    currentTime: getCurrentTime(),
  });

  const slots = getSlots(orderedEvents);
  const visibleSlots = isCentered && isWiderThanLg ? slots : slots.slice(0, 1);

  const renderSlot = (slot: (typeof slots)[number], showDetails: boolean) =>
    slot.type === 'building' ? (
      <ConstructionQueueEventSlot
        dragHandlers={dragHandlers}
        dropSourceId={dropSourceId}
        draggedId={draggedId}
        event={slot.event}
        key={getBuildingUpgradeQueueEntryKey(slot.event)}
        onCancel={cancelBuildingUpgradeQueueEntry}
        onSelect={(event) => {
          const key = getBuildingUpgradeQueueEntryKey(event);
          setSelectedEventKey((current) => (current === key ? null : key));
        }}
        selectedEventKey={selectedEventKey}
        showDetails={showDetails}
        validDropTargetIds={validDropTargetIds}
        {...getReadinessProps(slot.event)}
      />
    ) : (
      <li key={slot.id}>
        <ImHammer className={iconClassName} />
      </li>
    );

  return (
    <aside
      className={clsx(
        'pointer-events-none fixed bottom-[calc(max(var(--twsa-inset-bottom),2rem)+4.5rem)] left-safe right-safe z-30 flex flex-col items-start gap-1 [contain:paint] transition-[bottom,color] *:pointer-events-auto lg:right-auto lg:z-10 lg:max-w-[calc(100vw-var(--twsa-inset-left)-var(--twsa-inset-right)-1rem)]',
        isCentered
          ? 'lg:bottom-4 lg:left-1/2 lg:-translate-x-1/2 lg:items-center'
          : 'lg:bottom-14',
      )}
      ref={containerRef}
    >
      {!isExtended && selectedEvent && (
        <ConstructionQueueBuilding
          buildingEvent={selectedEvent}
          isDragging={false}
          onCancel={cancelBuildingUpgradeQueueEntry}
          {...getReadinessProps(selectedEvent)}
        />
      )}
      {isExtended && (
        <section
          aria-label={t('Construction queue')}
          className="flex w-96 max-w-[calc(100%-1rem)] flex-col self-center overflow-hidden rounded-md border border-border bg-card lg:max-w-full lg:self-auto"
        >
          <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border px-3 py-2">
            <h2 className="text-sm font-semibold">{t('Construction queue')}</h2>
            {queueEndsAt !== null && (
              <ConstructionQueueSummary
                className="items-center gap-1"
                endsAt={queueEndsAt}
              />
            )}
          </header>
          <ul className="flex flex-col gap-1 p-1.5">
            {slots.map((slot) => renderSlot(slot, true))}
          </ul>
          {orderedScheduledEvents.length > 0 && (
            <footer className="border-t border-border px-3 py-1.5">
              <ConstructionQueueCost
                label={t('Scheduled cost')}
                resources={totalScheduledConstructionCost}
              />
            </footer>
          )}
        </section>
      )}
      <ul className="flex max-w-full items-center gap-1 overflow-x-auto rounded-md border border-border bg-card/95 p-1">
        {visibleSlots.map((slot) => renderSlot(slot, false))}

        {(isCentered || !isWiderThanLg) &&
          !isExtended &&
          queueEndsAt !== null && (
            <li className="shrink-0 px-1.5">
              <ConstructionQueueSummary
                className="flex-col items-center"
                endsAt={queueEndsAt}
              />
            </li>
          )}

        <li className="shrink-0">
          <button
            aria-expanded={isExtended}
            aria-label={
              isExtended
                ? t('Close construction queue')
                : t('Expand construction queue')
            }
            className="inline-flex flex-col items-center gap-0.5 rounded-xs border border-border bg-muted px-0.5 py-1 text-muted-foreground transition-colors"
            onClick={onToggle}
            type="button"
          >
            {isExtended ? (
              <LuChevronDown className="text-2xl" />
            ) : (
              <LuChevronUp className="text-2xl" />
            )}
            <span className="min-w-7 text-center text-xs font-semibold tabular-nums leading-none">
              {orderedEvents.length}/{MAX_BUILDING_QUEUE_LENGTH}
            </span>
          </button>
        </li>
      </ul>
    </aside>
  );
};

export const ConstructionQueue = () => {
  const { shouldShowSidebars } = useGameLayoutState();
  const [isExtended, setIsExtended] = useState<boolean>(false);

  if (!shouldShowSidebars) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <ConstructionQueueContent
        isExtended={isExtended}
        onClose={() => setIsExtended(false)}
        onToggle={() => setIsExtended((current) => !current)}
      />
    </Suspense>
  );
};
