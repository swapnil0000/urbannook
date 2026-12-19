import { useSiteCampaign } from '../../../hooks/useSiteCampaign';

/** Christmas theme, and the admin's Section accents switch on (the same switch that turns the home box on). */
export const useChristmasOffers = () => {
  const { themeKey, can } = useSiteCampaign();
  return themeKey === 'christmas' && can('sectionAccents');
};
