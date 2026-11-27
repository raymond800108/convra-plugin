// Safe zones of a 1080×1920 talking-host reel (measured on Convra's own films).
// Cards live in the card band below the captions; nothing sits on the face after
// the opening; the bottom 240 px stays clear for Instagram's UI.
export const W = 1080;
export const H = 1920;
export const FACE = { x0: 330, x1: 750, y0: 350, y1: 950 };
export const CAPTION_TOP = 1000;
export const CARD_BAND = { top: 1140, maxBottom: 1680, left: 90, width: 900 };
export const TITLE_TOP = 132;
export const ROAD_TOP = 238;
export const IG_BOTTOM_CLEAR = 240;
