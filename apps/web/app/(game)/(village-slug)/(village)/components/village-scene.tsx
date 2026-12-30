import { clsx } from 'clsx';
import { useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, PrefetchPageLinks, useParams } from 'react-router';
import type { ITooltip as ReactTooltipProps } from 'react-tooltip';
import type { BuildingField as BuildingFieldType } from '@pillage-first/types/models/building-field';
import { BuildingField } from 'app/(game)/(village-slug)/(village)/components/building-field';
import { BuildingIllustration } from 'app/(game)/(village-slug)/(village)/components/building-illustration';
import {
  VillageBackdrop,
  VillageSurroundings,
} from 'app/(game)/(village-slug)/(village)/components/village-backdrop';
import { VillageMapContext } from 'app/(game)/(village-slug)/(village)/providers/village-map-context';
import { BuildingFieldTooltip } from 'app/(game)/(village-slug)/components/building-field-tooltip';
import { useCurrentVillage } from 'app/(game)/(village-slug)/hooks/current-village/use-current-village';
import { useMediaQuery } from 'app/(game)/(village-slug)/hooks/dom/use-media-query';
import { useBookmarks } from 'app/(game)/(village-slug)/hooks/use-bookmarks';
import { usePreferences } from 'app/(game)/(village-slug)/hooks/use-preferences';
import layoutStyles from 'app/(game)/(village-slug)/layout.module.scss';
import { Tooltip } from 'app/components/tooltip';

const resourceViewBuildingFieldIds = Array.from(
  { length: 18 },
  (_, i) => i + 1,
);
const villageViewBuildingFieldIds = Array.from(
  { length: 22 },
  (_, i) => i + 19,
);

const WALL_BUILDING_FIELD_ID = 40;

type VillageSceneProps = {
  view: 'resources' | 'village';
};

export const VillageScene = ({ view }: VillageSceneProps) => {
  const { serverSlug, villageSlug } = useParams();

  const { t } = useTranslation();
  const isWiderThanLg = useMediaQuery('(min-width: 1024px)');
  const { currentVillage } = useCurrentVillage();
  const { bookmarks } = useBookmarks();
  const { preferences } = usePreferences();
  const buildingFieldById = useMemo(
    () =>
      new Map<BuildingFieldType['id'], BuildingFieldType>(
        currentVillage.buildingFields.map((buildingField) => [
          buildingField.id,
          buildingField,
        ]),
      ),
    [currentVillage.buildingFields],
  );

  const isResourcesView = view === 'resources';
  const isVillageView = view === 'village';

  const renderTooltip = useCallback(
    ({
      activeAnchor,
    }: Parameters<NonNullable<ReactTooltipProps['render']>>[0]) => {
      const id = activeAnchor?.getAttribute('data-building-field-id');
      if (!id) {
        return null;
      }

      const buildingFieldId = Number(id);
      const buildingField = buildingFieldById.get(buildingFieldId);

      if (!buildingField) {
        return t('Building site');
      }

      return <BuildingFieldTooltip buildingField={buildingField} />;
    },
    [buildingFieldById, t],
  );

  useEffect(() => {
    const className = layoutStyles['background-image--village'];
    document.body.classList.toggle(className, isVillageView);

    return () => {
      document.body.classList.remove(className);
    };
  }, [isVillageView]);

  const buildingFieldIds = isResourcesView
    ? resourceViewBuildingFieldIds
    : villageViewBuildingFieldIds;

  const wallLevel = buildingFieldById.get(WALL_BUILDING_FIELD_ID)?.level ?? 0;

  const villageMapContextValue = useMemo(
    () => ({
      bookmarks,
      isWiderThanLg,
      shouldShowBuildingNames: preferences.shouldShowBuildingNames,
    }),
    [bookmarks, isWiderThanLg, preferences.shouldShowBuildingNames],
  );

  return (
    <>
      {/* Without this, the first click on a building waits for the building page to download */}
      <PrefetchPageLinks
        page={`/game/${serverSlug}/${villageSlug}/${isResourcesView ? 'resources/1' : 'village/38'}`}
      />
      <Tooltip
        anchorSelect="[data-building-field-id]"
        className="text-xs!"
        closeEvents={{
          mouseleave: true,
        }}
        hidden={!isWiderThanLg}
        render={renderTooltip}
      />
      <main className="relative flex flex-col items-center justify-center mx-auto px-safe lg:px-0 max-h-[calc(100dvh-12rem)] standalone:max-h-[calc(100dvh-15rem)] h-screen overflow-clip lg:fixed lg:inset-x-0 lg:top-20 lg:bottom-0 lg:block lg:h-auto lg:max-h-none">
        <VillageSurroundings wallLevel={wallLevel} />
        <VillageMapContext value={villageMapContextValue}>
          <div
            className={clsx(
              '@container relative isolate aspect-16/10 shrink-0 w-full lg:absolute lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2',
              // The village leaves room for its surroundings
              isResourcesView
                ? 'min-w-[460px] lg:w-[min(100vw,calc((100dvh-5rem)*1.66))] lg:-translate-y-[57%]'
                : 'lg:w-[min(100vw,calc((100dvh-5rem)*1.25))] lg:-translate-y-1/2',
            )}
          >
            <VillageBackdrop
              kind={isResourcesView ? 'valley' : 'village'}
              wallLevel={wallLevel}
            />
            {/* Separate layer, so that buildings never cover names and levels of their neighbours */}
            <div className="pointer-events-none absolute inset-0 isolate">
              {buildingFieldIds.map((buildingFieldId) => {
                const buildingField = buildingFieldById.get(buildingFieldId);

                return buildingField ? (
                  <BuildingIllustration
                    buildingField={buildingField}
                    key={buildingFieldId}
                  />
                ) : null;
              })}
            </div>
            {buildingFieldIds.map((buildingFieldId) => (
              <BuildingField
                buildingField={buildingFieldById.get(buildingFieldId) ?? null}
                buildingFieldId={buildingFieldId}
                key={buildingFieldId}
              />
            ))}
            {isResourcesView && (
              <Link
                to="village"
                className="absolute left-1/2 top-1/2 z-48 size-[17.5cqw] -translate-x-1/2 -translate-y-1/2 rounded-full focus:outline-hidden focus:ring-2 focus:ring-black/80 dark:focus:ring-ring"
                aria-label={t('Village')}
              />
            )}
          </div>
        </VillageMapContext>
      </main>
    </>
  );
};
