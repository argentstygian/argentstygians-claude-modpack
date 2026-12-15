// Splits an assistant reply's markdown into informational and action segments.
// An action segment starts at a paragraph opening with **Action needed:** and
// runs to the next blank line outside a code fence; a list or a fenced block
// that follows right after one blank line still belongs to it.

export type Segment = { kind: 'info' | 'action'; text: string }

const MARKER =
  /^\s*(?:>\s*)?(?:[^\w\s*`]{1,3}\s*)?\*\*\s*action\s+needed\s*:?\s*\*\*\s*:?\s*/i
const FENCE = /^\s*(```|~~~)/
const LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s/

export function hasAction(text: string): boolean {
  return splitSegments(text).some(s => s.kind === 'action')
}

export function splitSegments(text: string): Segment[] {
  const lines = text.split('\n')
  const segments: Segment[] = []
  let kind: Segment['kind'] = 'info'
  let buf: string[] = []
  let inFence = false

  const flush = () => {
    const joined = buf.join('\n').replace(/^\n+|\n+$/g, '')
    if (joined.trim() !== '') {
      segments.push({ kind, text: joined })
    }
    buf = []
  }

  const nextNonBlank = (from: number): string | undefined => {
    for (let j = from; j < lines.length; j++) {
      const l = lines[j] ?? ''
      if (l.trim() !== '') return l
    }
    return undefined
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''

    if (FENCE.test(line)) {
      inFence = !inFence
      buf.push(line)
      continue
    }

    if (inFence) {
      buf.push(line)
      continue
    }

    if (MARKER.test(line)) {
      flush()
      kind = 'action'
      const rest = line.replace(MARKER, '')
      if (rest.trim() !== '') buf.push(rest)
      continue
    }

    if (kind === 'action' && line.trim() === '') {
      const upcoming = nextNonBlank(i + 1)
      const continues =
        upcoming !== undefined &&
        !MARKER.test(upcoming) &&
        (FENCE.test(upcoming) || LIST_ITEM.test(upcoming))
      if (continues) {
        buf.push(line)
        continue
      }
      flush()
      kind = 'info'
      continue
    }

    buf.push(line)
  }

  flush()
  return segments
}
