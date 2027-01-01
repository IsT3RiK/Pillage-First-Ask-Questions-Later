import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Countdown } from 'app/(game)/(...village-slug)/components/countdown';
import { Separator } from 'app/components/ui/separator';

type MovementBadgeProps = {
  icon: ReactNode;
  count: number;
  earliestResolvesAt: number;
  href?: string;
  tooltipContent?: string;
};

export const MovementBadge = ({
  icon,
  count,
  earliestResolvesAt,
  href,
  tooltipContent,
}: MovementBadgeProps) => {
  const content = (
    <div
      data-tooltip-id={tooltipContent ? 'general-tooltip' : undefined}
      data-tooltip-content={tooltipContent}
      className="inline-flex gap-1 bg-background border-2 border-l-0 items-center rounded-r-xs border-border/80 py-0.5 px-2 lg:py-1 shadow-sm font-semibold text-xs lg:text-base transition-colors"
    >
      {!href && tooltipContent && (
        <span className="sr-only">{tooltipContent}</span>
      )}
      <span className="inline-flex gap-2 min-w-16">
        {icon}
        <Countdown endsAt={earliestResolvesAt} />
      </span>
      <Separator orientation="vertical" />
      <span className="inline-flex min-w-4 lg:min-w-6 justify-end">
        {count > 9 ? '9+' : count}
      </span>
    </div>
  );

  if (href) {
    return (
      <Link
        aria-label={tooltipContent}
        to={href}
        relative="path"
      >
        {content}
      </Link>
    );
  }

  return content;
};
