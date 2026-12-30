import { Suspense, useState } from 'react';
import { Outlet, useMatches } from 'react-router';
import { VillageScene } from 'app/(game)/(village-slug)/(village)/components/village-scene';
import { useMediaQuery } from 'app/(game)/(village-slug)/hooks/dom/use-media-query';
import { Spinner } from 'app/components/ui/spinner';
import { lazyWithRetry } from 'app/utils/imports';

const MapScene = lazyWithRetry(async () => ({
  default: (
    await import('app/(game)/(village-slug)/(map)/components/map-scene')
  ).MapScene,
}));

export type MainPage = 'resources' | 'village' | 'map';

export type MainSceneOutletContext = {
  mainPage: MainPage;
};

const mainPageByRouteId = new Map<string, MainPage>([
  ['resources-page', 'resources'],
  ['village-page', 'village'],
  ['map-page', 'map'],
]);

// Opening these directly should show the page they belong to
const parentPageByRouteId = new Map<string, MainPage>([
  ['resource-building-field-id-page', 'resources'],
  ['village-building-field-id-page', 'village'],
]);

/** Keeps the last visited main page rendered, while other pages open in a popup above it. */
const MainSceneLayout = () => {
  const isWiderThanLg = useMediaQuery('(min-width: 1024px)');
  const routeId = useMatches().at(-1)?.id ?? '';
  const [lastMainPage, setLastMainPage] = useState<MainPage>('resources');

  const isMainPageOpen = mainPageByRouteId.has(routeId);
  const mainPage =
    mainPageByRouteId.get(routeId) ??
    parentPageByRouteId.get(routeId) ??
    lastMainPage;

  if (mainPage !== lastMainPage) {
    setLastMainPage(mainPage);
  }

  return (
    <>
      {(isMainPageOpen || isWiderThanLg) && (
        <div
          className="isolate"
          inert={!isMainPageOpen}
        >
          <Suspense
            fallback={
              <div className="flex items-center justify-center h-[calc(100dvh-12rem)] lg:h-[calc(100dvh-5rem)]">
                <Spinner className="size-16" />
              </div>
            }
          >
            {mainPage === 'map' ? (
              <MapScene isActive={isMainPageOpen} />
            ) : (
              <VillageScene view={mainPage} />
            )}
          </Suspense>
        </div>
      )}
      <Outlet context={{ mainPage } satisfies MainSceneOutletContext} />
    </>
  );
};

export default MainSceneLayout;
