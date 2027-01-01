import { type PropsWithChildren, use } from 'react';
import { useTranslation } from 'react-i18next';
import { getBuildingDataForLevel } from '@pillage-first/game-assets/utils/buildings';
import { BuildingCardContext } from 'app/(game)/(...village-slug)/(village)/(...building-field-id)/components/building-card/building-card';
import { BuildingFieldContext } from 'app/(game)/(...village-slug)/(village)/(...building-field-id)/providers/building-field-context';
import { useTribe } from 'app/(game)/(...village-slug)/hooks/use-tribe';
import { InformationPopover } from 'app/(game)/components/information-popover';
import { SectionHeader } from 'app/(game)/components/section-header';
import { getBuildingIllustrationSrc } from 'app/(game)/utils/building-illustration-src';
import { Text } from 'app/components/text';

export const BuildingOverview = ({ children }: PropsWithChildren) => {
  const { t } = useTranslation();
  const tribe = useTribe();
  const { buildingId, buildingInstanceNumber } = use(BuildingCardContext);
  const { actualLevel, virtualLevel, isUpgrading, isDowngrading } =
    use(BuildingFieldContext);

  const { building, isMaxLevel: isActualMaxLevel } = getBuildingDataForLevel(
    buildingId,
    actualLevel,
  );
  const buildingName = t(`BUILDINGS.${building.id}.NAME`);

  const buildingHeading =
    buildingInstanceNumber !== undefined && buildingInstanceNumber > 1
      ? `${buildingInstanceNumber}. ${buildingName}`
      : buildingName;

  const illustrationSrc = getBuildingIllustrationSrc(buildingId, {
    // Buildings that don't exist yet should show what they'll look like
    level: Math.max(1, actualLevel),
    tribe,
  });

  return (
    <section className="flex flex-col gap-2">
      <SectionHeader
        title={
          <span className="flex items-center gap-3">
            {illustrationSrc && (
              <img
                src={illustrationSrc}
                alt=""
                className="size-16 shrink-0 object-contain lg:size-24"
              />
            )}
            <Text as="h2">{buildingHeading}</Text>
          </span>
        }
      >
        {children}
        <InformationPopover ariaLabel={t(`BUILDINGS.${building.id}.NAME`)}>
          <Text>{t(`BUILDINGS.${building.id}.DESCRIPTION`)}</Text>
        </InformationPopover>
      </SectionHeader>
      {(isUpgrading || isDowngrading) && (
        <span className="inline-flex text-warning">
          {t(
            isUpgrading
              ? 'Currently upgrading to level {{level}}'
              : 'Currently downgrading to level {{level}}',
            {
              level: virtualLevel,
            },
          )}
        </span>
      )}
      {isActualMaxLevel && (
        <span className="inline-flex text-green-600">
          {t('{{building}} is fully upgraded', {
            building: t(`BUILDINGS.${building.id}.NAME`),
          })}
        </span>
      )}
    </section>
  );
};
