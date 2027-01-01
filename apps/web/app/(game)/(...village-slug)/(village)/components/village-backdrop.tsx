import { useTribe } from 'app/(game)/(...village-slug)/hooks/use-tribe';
import { getBackdropIllustrationSrc } from 'app/(game)/utils/building-illustration-src';

type VillageBackdropProps = {
  kind: 'valley' | 'village';
  wallLevel: number;
};

/** The edges fade out, so that the image blends into the surroundings. */
export const VillageBackdrop = ({ kind, wallLevel }: VillageBackdropProps) => {
  const tribe = useTribe();

  return (
    <img
      src={getBackdropIllustrationSrc(kind, { tribe, wallLevel })}
      alt=""
      draggable={false}
      className="pointer-events-none absolute inset-0 size-full select-none [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent),linear-gradient(to_bottom,transparent,black_9%,black_91%,transparent)]"
    />
  );
};

/** Fills the page around the scene. The village in the middle of this image is hidden behind the scene. */
export const VillageSurroundings = ({
  wallLevel,
}: Pick<VillageBackdropProps, 'wallLevel'>) => {
  const tribe = useTribe();

  return (
    <img
      src={getBackdropIllustrationSrc('valley', { tribe, wallLevel })}
      alt=""
      draggable={false}
      className="pointer-events-none absolute inset-0 size-full object-cover select-none"
    />
  );
};
