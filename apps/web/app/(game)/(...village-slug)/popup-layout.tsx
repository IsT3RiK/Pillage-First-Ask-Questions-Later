import { useWindowEvent } from '@mantine/hooks';
import { Suspense, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import {
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from 'react-router';
import type { MainSceneOutletContext } from 'app/(game)/(...village-slug)/main-scene-layout';
import { Spinner } from 'app/components/ui/spinner';

const OPEN_OVERLAY_SELECTOR =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';

/** Shows a page in a popup above the last visited main page. Small screens show it as a regular page. */
const PopupLayout = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { mainPage } = useOutletContext<MainSceneOutletContext>();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const close = () => {
    void navigate(mainPage, { state: { isClosingPopup: true } });
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: The next page should start at the top
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  // Capturing runs before open dialogs and menus react to the same key press
  useWindowEvent(
    'keydown',
    (event) => {
      const isTyping =
        event.target instanceof HTMLElement &&
        event.target.matches('input, textarea, select');
      // Reports have their own shortcut, which returns to the list
      const isReportOpen = /\/reports\/[^/]+$/u.test(pathname);

      if (
        event.key === 'Escape' &&
        !isTyping &&
        !isReportOpen &&
        !document.querySelector(OPEN_OVERLAY_SELECTOR)
      ) {
        close();
      }
    },
    { capture: true },
  );

  return (
    <div className="lg:fixed lg:inset-x-0 lg:top-20 lg:bottom-0 lg:flex lg:justify-center lg:items-start lg:pt-20 lg:pb-4">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 hidden bg-black/40 lg:block"
        onClick={close}
      />
      <main className="mt-2 mx-auto max-w-xl px-safe mb-safe-offset-40 lg:relative lg:flex lg:max-h-full lg:w-[min(72rem,calc(100vw-19rem))] lg:max-w-none lg:m-0 lg:px-0">
        <div
          ref={scrollContainerRef}
          className="flex flex-col gap-4 p-2 bg-card relative transition-colors lg:w-full lg:overflow-y-auto lg:overscroll-contain lg:rounded-md lg:border lg:border-border lg:p-4 lg:shadow-xl"
        >
          <Suspense
            fallback={
              <div className="flex h-80 items-center justify-center">
                <Spinner className="size-16" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </div>
        <button
          type="button"
          aria-label={t('Close')}
          className="absolute -top-3 -right-3 hidden size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-background shadow-md transition-colors hover:bg-accent focus:outline-hidden focus:ring-2 focus:ring-ring lg:flex"
          onClick={close}
        >
          <LuX className="text-lg" />
        </button>
      </main>
    </div>
  );
};

export default PopupLayout;
