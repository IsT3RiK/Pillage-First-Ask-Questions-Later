import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { LuCircleAlert, LuPackage } from 'react-icons/lu';
import type { ScheduledBuildingUpgradeReadiness } from 'app/(game)/(...village-slug)/hooks/construction/use-scheduled-building-upgrade-readiness';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from 'app/components/ui/popover';

type ScheduledUpgradeWarningIconProps = {
  readiness: ScheduledBuildingUpgradeReadiness;
  className?: string;
};

export const ScheduledUpgradeWarningIcon = ({
  readiness: { status },
  className,
}: ScheduledUpgradeWarningIconProps) => {
  const WarningIcon = status === 'ready' ? LuPackage : LuCircleAlert;

  return (
    <WarningIcon
      aria-hidden="true"
      className={clsx(
        'shrink-0',
        status === 'ready' && 'text-muted-foreground',
        status === 'missing-resources' && 'text-destructive',
        status === 'cancelled-by-earlier-upgrade' && 'text-warning',
        className,
      )}
    />
  );
};

type ScheduledUpgradeWarningProps = {
  readiness: ScheduledBuildingUpgradeReadiness;
  message: string;
};

// A popover rather than a tooltip, so the explanation also opens on touch.
export const ScheduledUpgradeWarning = ({
  readiness,
  message,
}: ScheduledUpgradeWarningProps) => {
  const { t } = useTranslation();

  const labels = {
    ready: t('Awaiting delivery'),
    'missing-resources': t('Insufficient resources at start'),
    'cancelled-by-earlier-upgrade': t('Blocked by earlier upgrade'),
  };

  return (
    <Popover>
      <PopoverTrigger
        className={clsx(
          'inline-flex max-w-full cursor-pointer items-center gap-1 text-left text-xs',
          readiness.status === 'ready' && 'text-muted-foreground',
          readiness.status === 'missing-resources' && 'text-destructive',
          readiness.status === 'cancelled-by-earlier-upgrade' && 'text-warning',
        )}
      >
        <ScheduledUpgradeWarningIcon
          className="size-3.5"
          readiness={readiness}
        />
        <span className="truncate leading-5 underline decoration-dotted underline-offset-2">
          {labels[readiness.status]}
        </span>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-max max-w-[min(18rem,calc(100vw-2rem))] px-3 py-2 text-left text-xs leading-snug"
        side="top"
      >
        {message}
      </PopoverContent>
    </Popover>
  );
};
