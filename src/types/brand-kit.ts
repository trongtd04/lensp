export interface BrandColorItem {
  id: string;
  label: string;
  cssVar: string;
  value: string;
  /** Original scanned hex value on the page so live site-wide recoloring maps old -> new instantly */
  originalValue?: string;
}

export interface BrandScaleItem {
  id: string;
  label: string;
  cssVar: string;
  value: string;
  originalValue?: string;
}

export interface BrandKit {
  siteKey: string;
  updatedAt: string;
  scannedPagesCount?: number;
  colors: BrandColorItem[];
  radii: BrandScaleItem[];
  fontSizes: BrandScaleItem[];
}
