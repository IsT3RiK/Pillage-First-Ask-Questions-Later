import type { BuildingField as BuildingFieldType } from '@pillage-first/types/models/building-field';
import { BuildingFieldLink } from 'app/(game)/(...village-slug)/(village)/components/building-field-link';

type EmptyBuildingFieldProps = {
  buildingFieldId: BuildingFieldType['id'];
};

const emptyBuildingFieldClassName =
  'pointer-events-auto w-[6.4cqw] h-[3.4cqw] bg-amber-100/50 hover:bg-amber-100/80 transition-colors focus:ring-2 focus:ring-black/80 dark:focus:ring-ring cursor-pointer';

const emptyBuildingFieldStyle = {
  clipPath: 'ellipse(50% 50% at 50% 50%)',
};

export const EmptyBuildingField = ({
  buildingFieldId,
}: EmptyBuildingFieldProps) => {
  return (
    <BuildingFieldLink
      buildingFieldId={buildingFieldId}
      data-building-field-id={buildingFieldId}
      className={emptyBuildingFieldClassName}
      style={emptyBuildingFieldStyle}
    />
  );
};
