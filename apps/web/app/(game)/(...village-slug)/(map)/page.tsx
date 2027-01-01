import { useTranslation } from 'react-i18next';
import type { Route } from '@react-router/types/app/(game)/(...village-slug)/(map)/+types/page';

// The map itself is rendered by the main scene layout, so that it stays visible behind popup pages
const MapPage = ({ params }: Route.ComponentProps) => {
  const { serverSlug, villageSlug } = params;

  const { t } = useTranslation();

  return (
    <title>{`${t('Map')} | Pillage First! - ${serverSlug} - ${villageSlug}`}</title>
  );
};

export default MapPage;
