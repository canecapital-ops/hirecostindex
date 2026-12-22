// HireCostIndex affiliate config (Cane Capital LLC).
//
// BenefitX (approved for Cane Capital LLC, Dec 21, 2026): health benefits + HR administration for employers
// (ICHRA-style individual coverage reimbursement; employers set a monthly amount per employee).
// Card: src/components/BenefitXOfferCard.astro; also in the CRO strip (src/components/CroPartnerStrip.astro).
// Clicks fire Microsoft UET custom event "benefitx_affiliate_click" (listener in src/layouts/Base.astro).
// The URL must stay verbatim: BenefitX links intentionally carry no data-partner/data-subid attribute so the
// portfolio attribution script never appends cc_ref to the tracking URL.
// Never publish commission rates on the site.
export const BENEFITX_AFFILIATE_URL = "https://portal.benefitx.com/start?ref=alan-knitowski-7710";

export function isBenefitXLive(): boolean {
  const u = BENEFITX_AFFILIATE_URL.trim();
  if (!u) return false;
  try {
    return new URL(u).protocol === "https:";
  } catch {
    return false;
  }
}
