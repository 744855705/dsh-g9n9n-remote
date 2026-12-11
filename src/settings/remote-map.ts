/**
 * The remote as a clickable map.
 *
 * Every shape that stands for a key is a button, so selecting a key is the same
 * gesture as reading the remote. Fixed keys and bindable keys differ only in
 * what the selected panel below says about them.
 */
import { createElement as h } from 'react'
import { ARROWS, BOTTOM, BUTTONS, RING, ROCKER, VIEW } from './remote-shape.ts'

/** Colours, kept together so the drawing reads as one object. */
const BODY = '#e8e6e1'
const BODY_EDGE = '#cfccc5'
const BUTTON_FILL = '#f7f5f1'
const BUTTON_EDGE = '#d6d2ca'
const INK = '#2b2b2b'
const DARK = '#1f1f1f'
const SELECTED = '#3b82f6'

/**
 * One circular key.
 * @param props - position, label, and whether it is selected.
 * @returns the key as an SVG group.
 */
function Circle(props: {
  cx: number
  cy: number
  r: number
  selected: boolean
  onSelect: () => void
  fill?: string
  stroke?: string
  children?: unknown
}) {
  const { cx, cy, r, selected, onSelect, fill, stroke, children } = props
  return h(
    'g',
    { key: `${cx}-${cy}`, onClick: onSelect, style: { cursor: 'pointer' } },
    h('circle', {
      cx,
      cy,
      r,
      fill: fill ?? BUTTON_FILL,
      stroke: selected ? SELECTED : (stroke ?? BUTTON_EDGE),
      strokeWidth: selected ? 3 : 1.5,
    }),
    children,
  )
}

/**
 * Draw the remote.
 * @param props - translator, selected key, and the selection callback.
 * @returns the svg element.
 */
export function RemoteMap(props: {
  selected: string
  onSelect: (key: string) => void
  t: (key: string) => string
}) {
  const { selected, onSelect, t } = props
  const pick = (key: string) => () => {
    onSelect(key)
  }

  return h(
    'svg',
    {
      viewBox: `0 0 ${VIEW.width} ${VIEW.height}`,
      width: '100%',
      style: { maxWidth: '260px', display: 'block', margin: '0 auto' },
      role: 'group',
      'aria-label': t('settings.keys'),
    },
    // The body, with the rounded top the photographs show.
    h('rect', {
      x: 8,
      y: 8,
      width: 204,
      height: 504,
      rx: 102,
      fill: BODY,
      stroke: BODY_EDGE,
      strokeWidth: 2,
    }),

    // The ring, its four directions, and the centre key.
    h('circle', {
      cx: RING.cx,
      cy: RING.cy,
      r: RING.outer,
      fill: BUTTON_FILL,
      stroke: BODY_EDGE,
      strokeWidth: 2,
    }),
    h('circle', {
      cx: RING.cx,
      cy: RING.cy,
      r: RING.inner,
      fill: 'none',
      stroke: selected === 'ring' ? SELECTED : BUTTON_EDGE,
      strokeWidth: selected === 'ring' ? 3 : 1.5,
      style: { cursor: 'pointer' },
      onClick: pick('ring'),
    }),
    ...ARROWS.map(([key, , , path]) =>
      h('path', {
        key,
        d: path,
        fill: selected === key ? SELECTED : INK,
        style: { cursor: 'pointer' },
        onClick: pick(key),
      }),
    ),
    h('circle', {
      cx: RING.cx,
      cy: RING.cy,
      r: RING.centre,
      fill: BUTTON_FILL,
      stroke: selected === 'ok' ? SELECTED : BUTTON_EDGE,
      strokeWidth: selected === 'ok' ? 3 : 1.5,
      style: { cursor: 'pointer' },
      onClick: pick('ok'),
    }),

    // The six round keys, drawn with their glyphs.
    ...BUTTONS.map(box =>
      h(
        Circle,
        {
          key: box.key,
          cx: box.cx,
          cy: box.cy,
          r: box.r,
          selected: selected === box.key,
          onSelect: pick(box.key),
          fill: box.key === 'voice' ? DARK : undefined,
        },
        h(ButtonGlyph, { which: box.key, cx: box.cx, cy: box.cy, label: box.label }),
      ),
    ),

    // The bottom row: power, the microphone slit, and the input source key.
    h(
      Circle,
      {
        cx: BOTTOM.left,
        cy: BOTTOM.cy,
        r: BOTTOM.r,
        selected: selected === 'power',
        onSelect: pick('power'),
      },
      h(ButtonGlyph, { which: 'power', cx: BOTTOM.left, cy: BOTTOM.cy }),
    ),
    h('rect', {
      x: BOTTOM.left + 26,
      y: BOTTOM.cy - 2,
      width: 44,
      height: 4,
      rx: 2,
      fill: BODY_EDGE,
    }),
    h(
      Circle,
      {
        cx: BOTTOM.right,
        cy: BOTTOM.cy,
        r: BOTTOM.r,
        selected: selected === 'input',
        onSelect: pick('input'),
      },
      h(ButtonGlyph, { which: 'input', cx: BOTTOM.right, cy: BOTTOM.cy }),
    ),

    // The rocker on the right edge, which a front view cannot show.
    h('rect', {
      x: ROCKER.x,
      y: ROCKER.top,
      width: ROCKER.width,
      height: ROCKER.height,
      rx: 4.5,
      fill: selected === 'volume_up' || selected === 'volume_down' ? SELECTED : BUTTON_FILL,
      stroke: BUTTON_EDGE,
      strokeWidth: 1.5,
      style: { cursor: 'pointer' },
      onClick: pick('volume_up'),
    }),
    h('rect', {
      x: ROCKER.x,
      y: ROCKER.top + ROCKER.height / 2,
      width: ROCKER.width,
      height: ROCKER.height / 2,
      rx: 4.5,
      fill: selected === 'volume_down' ? SELECTED : BUTTON_FILL,
      stroke: BUTTON_EDGE,
      strokeWidth: 1.5,
      style: { cursor: 'pointer' },
      onClick: pick('volume_down'),
    }),
    h(
      'text',
      {
        x: ROCKER.x + 4,
        y: ROCKER.top - 6,
        fontSize: 9,
        fill: BODY_EDGE,
        textAnchor: 'middle',
      },
      'VOL',
    ),
  )
}

/**
 * The glyph inside one round key.
 * @param props - which key, its centre, and a text label when it has one.
 * @returns the glyph.
 */
function ButtonGlyph(props: { which: string; cx: number; cy: number; label?: string }) {
  const { which, cx, cy, label } = props
  const ink = which === 'voice' ? '#ffffff' : INK

  if (label !== undefined) {
    return h(
      'text',
      {
        x: cx,
        y: cy + 3,
        fontSize: label.length > 4 ? 7 : 9,
        fontWeight: 700,
        fill: ink,
        textAnchor: 'middle',
        style: { pointerEvents: 'none', userSelect: 'none' },
      },
      label,
    )
  }

  // The shapes are deliberately plain: a remote's icons are simple marks, and a
  // faithful redraw of each logo would be a licence question rather than a UI one.
  const paths: Record<string, string> = {
    // A left-pointing arrow.
    back: 'M9 -6 L0 0 L9 6 Z',
    // A house.
    home: 'M-8 1 L0 -7 L8 1 L8 7 L-8 7 Z',
    // A crossed-out speaker.
    mute: 'M-8 -3 L-3 -3 L2 -7 L2 7 L-3 3 L-8 3 Z M4 -4 L9 4 M9 -4 L4 4',
    // A microphone.
    voice:
      'M0 -6 A3 3 0 0 1 3 -3 L3 2 A3 3 0 0 1 -3 2 L-3 -3 A3 3 0 0 1 0 -6 Z M-6 2 A6 6 0 0 0 6 2',
    // A power symbol.
    power: 'M0 -7 L0 -2 M-5 -4 A6 6 0 1 0 5 -4',
    // An arrow entering a box.
    input: 'M-7 -6 L-7 6 L7 6 L7 -6 L-7 -6 M-8 0 L2 0 M-1 -3 L2 0 L-1 3',
  }

  const d = paths[which]
  if (d === undefined) return null
  return h('path', {
    d,
    transform: `translate(${cx} ${cy})`,
    fill: 'none',
    stroke: ink,
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    style: { pointerEvents: 'none' },
  })
}
