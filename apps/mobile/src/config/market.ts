export const INDIA_CAMPAIGN_PLATFORMS = [
  { label: 'Instagram', value: 'instagram' },
  { label: 'YouTube', value: 'youtube' },
  { label: 'Instagram + YouTube', value: 'both' },
] as const;

export const INDIA_CREATOR_PLATFORMS = [
  { label: 'Instagram', value: 'instagram' },
  { label: 'YouTube', value: 'youtube' },
] as const;

export const INDIA_NICHES = [
  'Beauty',
  'Tech',
  'Fitness',
  'Gaming',
  'Fashion',
  'Food',
  'Travel',
  'Lifestyle',
  'Finance',
  'Education',
] as const;

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatInr(value: number | string | null | undefined): string {
  const amount = typeof value === 'string' ? Number(value) : value;
  if (amount == null || Number.isNaN(amount)) {
    return inrFormatter.format(0);
  }

  return inrFormatter.format(amount);
}

export function formatInrRange(
  minValue: number | string | null | undefined,
  maxValue: number | string | null | undefined,
): string {
  const min = typeof minValue === 'string' ? Number(minValue) : minValue;
  const max = typeof maxValue === 'string' ? Number(maxValue) : maxValue;

  if (min == null && max == null) {
    return formatInr(0);
  }

  if (min == null || Number.isNaN(min)) {
    return `Up to ${formatInr(max)}`;
  }

  if (max == null || Number.isNaN(max) || min === max) {
    return formatInr(min);
  }

  return `${formatInr(min)} - ${formatInr(max)}`;
}

export function formatPlatformLabel(platform: string | null | undefined): string {
  switch (platform) {
    case 'instagram':
      return 'Instagram';
    case 'youtube':
      return 'YouTube';
    case 'both':
      return 'Instagram + YouTube';
    case 'tiktok':
      return 'TikTok';
    default:
      return platform ? platform.charAt(0).toUpperCase() + platform.slice(1) : 'Platform';
  }
}
