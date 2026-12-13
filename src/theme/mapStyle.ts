/**
 * Free OpenFreeMap vector map styles ($0 billing, zero API key required)
 * - Light mode: Positron minimalist clean style matching Inspo #2
 * - Dark mode: OpenFreeMap Dark matching our refined charcoal dark palette
 */
export const MAP_STYLE_LIGHT = 'https://tiles.openfreemap.org/styles/positron';
export const MAP_STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';

export const MAP_STYLE_URL = MAP_STYLE_LIGHT;

export const DEFAULT_CENTER_LNG_LAT: [number, number] = [121.0281, 14.5491]; // Ayala, Makati
export const CUBAO_START_LNG_LAT: [number, number] = [121.0527, 14.6208]; // Araneta Cubao
export const DEFAULT_ZOOM = 13.5;

export function getMapStyleUrl(isDark: boolean): string {
  return isDark ? MAP_STYLE_DARK : MAP_STYLE_LIGHT;
}
