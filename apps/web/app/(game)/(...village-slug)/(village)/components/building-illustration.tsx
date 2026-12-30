import { clsx } from 'clsx';
import type { BuildingField } from '@pillage-first/types/models/building-field';
import { getBuildingFieldStyle } from 'app/(game)/(...village-slug)/(village)/components/village-building-visual-spec';
import { useTribe } from 'app/(game)/(...village-slug)/hooks/use-tribe';
import { getBuildingIllustrationSrc } from 'app/(game)/utils/building-illustration-src';
import buildingFieldStyles from './building-field.module.scss';

type BuildingIllustrationProps = {
  buildingField: BuildingField;
};

// Mirrored so that lighting and hillsides match the valley backdrop
const MIRRORED_RESOURCE_FIELD_IDS = new Set([2, 3, 4, 6, 8, 12, 14, 18]);

export const BuildingIllustration = ({
  buildingField,
}: BuildingIllustrationProps) => {
  const tribe = useTribe();
  const { id, buildingId, level } = buildingField;
  const src = getBuildingIllustrationSrc(buildingId, { level, tribe });

  // Walls are part of the backdrop
  if (!src) {
    return null;
  }

  return (
    <div
      className={clsx(
        buildingFieldStyles[`building-field--${id}`],
        'absolute -translate-x-1/2 -translate-y-1/2',
      )}
    >
      <div style={getBuildingFieldStyle(buildingField)}>
        <img
          src={src}
          alt=""
          draggable={false}
          className={clsx(
            'size-full object-contain select-none',
            MIRRORED_RESOURCE_FIELD_IDS.has(id) && '-scale-x-100',
          )}
        />
      </div>
    </div>
  );
};
