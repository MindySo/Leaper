export type SizePreset = '1k' | '10k' | '100k' | '1m' | '10m' | 'custom';

export interface UiFilters {
  keyword?: string;
  platformId?: number | null;
  categoryId?: number | null;
  contentTypeId?: number | null;
  sizePreset?: SizePreset;
  sizeCond?: 'gte' | 'lte';
  sizeValue?: number;
}

const PRESET: Record<Exclude<SizePreset, 'custom'>, number> = {
  '1k': 1_000,
  '10k': 10_000,
  '100k': 100_000,
  '1m': 1_000_000,
  '10m': 10_000_000,
};

export function toRequestBody(f: UiFilters) {
  let minFollowers: number | null = null;
  let maxFollowers: number | null = null;

  if (f.sizePreset && f.sizePreset !== 'custom') {
    minFollowers = PRESET[f.sizePreset];
  } else if (f.sizePreset === 'custom' && f.sizeValue) {
    if (f.sizeCond === 'gte') minFollowers = f.sizeValue;
    if (f.sizeCond === 'lte') maxFollowers = f.sizeValue;
  }

  return {
    keyword: f.keyword?.trim() || null,
    platform: f.platformId ?? null,
    category: f.categoryId ?? null,
    contentType: f.contentTypeId ?? null,
    minFollowers,
    maxFollowers,
  };
}
