/**
 * Walnut Analysis — Light & Dark Walnut Green Design System Tokens
 * Tuned for high outdoor legibility under orchard sunlight and comfortable night/low-glare use.
 */

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface AppColorPalette {
  walnutGreen: {
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
  };
  walnutShell: {
    50: string;
    100: string;
    200: string;
    500: string;
    700: string;
  };
  visionHud: {
    glassBg: string;
    glassBorder: string;
    canopyHealthy: string;
    canopyHullSplit: string;
    canopyBlight: string;
    groundClean: string;
    groundInHull: string;
  };
  careCategory: {
    pruning: string;
    watering: string;
    feeding: string;
    harvest: string;
    winter: string;
  };
  surface: {
    canvas: string;
    card: string;
    cardTinted: string;
    border: string;
  };
  text: {
    primary: string;
    secondary: string;
    muted: string;
    onPrimary: string;
  };
  status: {
    success: string;
    warning: string;
    danger: string;
    info: string;
  };
}

export const LightColors: AppColorPalette = {
  // Signature Light Walnut Green Scale
  walnutGreen: {
    50: '#F4F8F1',   // Orchard Mist (Main Canvas)
    100: '#E6F0E0',  // Soft Husk (Elevated Surface / Card Header)
    200: '#CFE3C4',  // Light Walnut Green (Signature Brand Tint / Active Pills / Bubbles)
    300: '#A8CC96',  // Spring Leaf (Borders / Subtle Dividers)
    400: '#88B574',  // Mid Husk
    500: '#6B9E58',  // Primary Brand Action (Buttons, Active Tab, Progress Ring)
    600: '#538442',  // Hover / Active Accent
    700: '#3E6B30',  // Deep Grove (High-Contrast Badges)
    800: '#294A1F',  // Canopy Shadow
    900: '#1A2616',  // Deep Bark Charcoal (Primary Text - WCAG AAA)
  },

  // Warm Walnut Wood & Shell Accents
  walnutShell: {
    50: '#FBF7F2',
    100: '#F5EBE0',  // Warm Kernel Parchment
    200: '#E6D0B8',
    500: '#8C5A32',  // Roasted Walnut Shell (Secondary Brand Accent)
    700: '#5C381B',  // Heartwood
  },

  // High-Visibility AR & YOLO Bounding Box Tokens (for Camera HUD)
  visionHud: {
    glassBg: 'rgba(17, 24, 15, 0.80)',
    glassBorder: 'rgba(207, 227, 196, 0.28)',
    canopyHealthy: '#00E676',  // Electric Emerald for green canopy walnuts
    canopyHullSplit: '#FFAB00', // Amber Gold for split-hull harvest-ready walnuts
    canopyBlight: '#FF5252',   // Coral Red for blighted/damaged nuts
    groundClean: '#CCFF00',    // High-Vis Harvest Lime for fallen walnuts on brown leaves/soil
    groundInHull: '#FFD600',   // Bright Gold for fallen walnuts still in hull
  },

  // Care Category Semantic Colors
  careCategory: {
    pruning: '#8C5A32',   // Walnut Wood Brown
    watering: '#0288D1',  // Irrigation Blue
    feeding: '#558B2F',   // Nutrient Green
    harvest: '#E65100',   // Autumn Amber
    winter: '#455A64',    // Frost Slate
  },

  // Neutral & Status Tokens
  surface: {
    canvas: '#F4F8F1',
    card: '#FFFFFF',
    cardTinted: '#EBF3E6',
    border: '#D5E5CC',
  },

  text: {
    primary: '#1A2616',
    secondary: '#4E6147',
    muted: '#76896F',
    onPrimary: '#FFFFFF',
  },

  status: {
    success: '#2E7D32',
    warning: '#EF6C00',
    danger: '#C62828',
    info: '#1565C0',
  },
};

export const DarkColors: AppColorPalette = {
  // Deep Orchard Canopy Dark Scale
  walnutGreen: {
    50: '#0E1510',   // Main Dark Canvas
    100: '#172219',  // Elevated Tinted Surface / Card Header
    200: '#223325',  // Active Pills / Subtle Bubbles / Dividers
    300: '#334D38',  // Borders
    400: '#496E50',  // Accent Borders
    500: '#5C984C',  // Primary Brand Action
    600: '#4E8740',  // Primary Action Button
    700: '#589749',  // High-Contrast Badges / Buttons / Active Tab
    800: '#A6D698',  // Icons & Subheadings on Dark Cards
    900: '#EDF5EA',  // Primary High-Contrast Text on Dark Surfaces
  },

  // Warm Walnut Wood & Shell Accents (Dark Mode)
  walnutShell: {
    50: '#1B1815',
    100: '#27211B',
    200: '#44372A',
    500: '#A66D3E',
    700: '#D9A77A',
  },

  // High-Visibility AR & YOLO Bounding Box Tokens (for Camera HUD)
  visionHud: {
    glassBg: 'rgba(17, 24, 15, 0.80)',
    glassBorder: 'rgba(207, 227, 196, 0.28)',
    canopyHealthy: '#00E676',
    canopyHullSplit: '#FFAB00',
    canopyBlight: '#FF5252',
    groundClean: '#CCFF00',
    groundInHull: '#FFD600',
  },

  // Care Category Semantic Colors (Brightened for dark surfaces)
  careCategory: {
    pruning: '#C68B59',
    watering: '#38BDF8',
    feeding: '#86EFAC',
    harvest: '#FB923C',
    winter: '#94A3B8',
  },

  // Neutral & Status Tokens
  surface: {
    canvas: '#0E1510',
    card: '#162018',
    cardTinted: '#1C291F',
    border: '#2B3D2F',
  },

  text: {
    primary: '#EDF5EA',
    secondary: '#B5C7B0',
    muted: '#859C80',
    onPrimary: '#FFFFFF',
  },

  status: {
    success: '#4ADE80',
    warning: '#FBBF24',
    danger: '#F87171',
    info: '#60A5FA',
  },
};

// Backward-compatible default export alias
export const Colors = LightColors;
