import { useTranslation } from 'react-i18next';
import type { Route } from '@react-router/types/app/(game)/(...village-slug)/(village)/+types/page';

// The scene itself is rendered by the main scene layout, so that it stays visible behind popup pages
const VillagePage = ({ params, matches }: Route.ComponentProps) => {
  const { serverSlug, villageSlug } = params;

  const { t } = useTranslation();

  const isResourcesPageOpen = matches.some(
    (match) => match?.id === 'resources-page',
  );

  return (
    <title>{`${isResourcesPageOpen ? t('Resources') : t('Village')} | Pillage First! - ${serverSlug} - ${villageSlug}`}</title>
  );
};

export default VillagePage;
