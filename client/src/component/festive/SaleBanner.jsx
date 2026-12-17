import { useSiteCampaign, useSiteCampaignState } from '../../hooks/useSiteCampaign';

/**
 * The banner at the top of the shop and category pages. It is the admin's picture:
 * when the live campaign has a banner image the page shows it, and when it has
 * none there is no banner at all (nothing, not an empty box).
 */
const SaleBanner = ({ className = '' }) => {
  const { active, can } = useSiteCampaign();
  const { campaign } = useSiteCampaignState();
  const image = typeof campaign?.bannerImage === 'string' ? campaign.bannerImage.trim() : '';
  if (!active || !can('sectionAccents') || !image) return null;
  return (
    <div className={`overflow-hidden rounded-xl ${className}`}>
      <img src={image} alt={campaign.texts?.saleTitle || 'Sale'} className="block h-auto w-full" loading="eager" decoding="async" />
    </div>
  );
};

export default SaleBanner;
