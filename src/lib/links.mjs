import affiliates from '../../data/affiliates.json';

/** Resolve outbound URL for a vendor. Uses trackingUrl if set, otherwise the official vendor URL. */
export function vendorUrl(key, subId) {
  const v = affiliates.vendors[key];
  if (!v) throw new Error('Unknown vendor ' + key);
  const base = v.trackingUrl || v.officialUrl;
  if (v.trackingUrl && subId) {
    const u = new URL(base);
    u.searchParams.set(affiliates.subIdParam, subId);
    return u.toString();
  }
  return base;
}

export function isAffiliate(key) {
  return Boolean(affiliates.vendors[key]?.trackingUrl);
}

/** rel attribute: sponsored only when a real affiliate link is configured. */
export function vendorRel(key) {
  return isAffiliate(key) ? 'sponsored nofollow noopener' : 'noopener';
}

export const vendors = affiliates.vendors;
export const pricing = affiliates.pricing;
