export type TokenCategory = 'color' | 'spacing' | 'radius' | 'typography';

export interface DesignToken {
  name: string;
  category: TokenCategory;
  value: string;
  source: 'auto-detected' | 'default-scale';
  cssVariable?: string;
}

export interface DesignTokenSet {
  pageOrigin: string;
  colors: DesignToken[];
  spacing: DesignToken[];
  radius: DesignToken[];
  typography: DesignToken[];
  scannedAt: string;
}
