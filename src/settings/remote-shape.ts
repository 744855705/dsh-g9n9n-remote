/**
 * The remote, drawn to scale for the settings page.
 *
 * The shape comes from the photographs published with the device, not from the
 * key reports: the front carries the ring, four round buttons, two branded
 * buttons and one plain row, and the volume rocker sits on the right edge where
 * a front view cannot show it. Each button is a click target, so the map itself
 * is the control surface and no separate list is needed.
 */

/** Where one button sits, in the drawing's coordinate space. */
export interface ButtonBox {
  readonly key: string
  readonly cx: number
  readonly cy: number
  readonly r: number
  /** Short label inside the circle, when it is not an icon. */
  readonly label?: string
}

/** The drawing's own coordinate space; the SVG scales to its container. */
export const VIEW = { width: 220, height: 520 } as const

/** Ring geometry: the outer disc, the ring itself, and the centre button. */
export const RING = { cx: 110, cy: 108, outer: 88, inner: 52, centre: 26 } as const

/** Buttons arranged in the four-by-two grid below the ring. */
export const BUTTONS: readonly ButtonBox[] = [
  { key: 'back', cx: 66, cy: 238, r: 25 },
  { key: 'voice', cx: 154, cy: 238, r: 25 },
  { key: 'home', cx: 66, cy: 300, r: 25 },
  { key: 'mute', cx: 154, cy: 300, r: 25 },
  { key: 'youtube', cx: 66, cy: 362, r: 25, label: 'YouTube' },
  { key: 'netflix', cx: 154, cy: 362, r: 25, label: 'NETFLIX' },
]

/** The plain bottom row: power, the microphone slit, and the input source key. */
export const BOTTOM = { cy: 428, r: 20, left: 62, right: 158 } as const

/** The volume rocker on the right edge, shown as a side annotation. */
export const ROCKER = { x: 210, top: 214, width: 9, height: 76 } as const

/** The four ring directions, as arrow glyphs rather than keys of their own. */
export const ARROWS: readonly (readonly [string, number, number, string])[] = [
  ['up', 110, 34, 'M110 26 L122 44 L98 44 Z'],
  ['down', 110, 182, 'M110 190 L122 172 L98 172 Z'],
  ['left', 36, 108, 'M28 108 L46 96 L46 120 Z'],
  ['right', 184, 108, 'M192 108 L174 96 L174 120 Z'],
]
