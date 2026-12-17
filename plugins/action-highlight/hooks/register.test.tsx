import { expect, test } from 'claude-code/testing'

import { splitSegments } from './segments'

const REPLY = [
  'I checked the logs and the build failed on step 3.',
  '',
  '**Action needed:** run this in PowerShell and paste the output:',
  '',
  '```powershell',
  'Get-Service docker',
  '```',
  '',
  'Meanwhile I will look at the config.',
].join('\n')

const message = (text: string) =>
  ({
    plugin: 'action-highlight',
    component: 'AssistantMessage',
    props: { text, isFirstOfReply: true },
  }) as const

test('the parser splits info and action, keeping the command in the action', () => {
  const segments = splitSegments(REPLY)

  expect(segments.map(s => s.kind)).toEqual(['info', 'action', 'info'])
  expect(segments[1]?.text).toContain('Get-Service docker')
  expect(segments[1]?.text.startsWith('run this')).toBe(true)
})

test('a marker inside a code fence is not an action', () => {
  const segments = splitSegments('```\n**Action needed:** nope\n```')

  expect(segments.map(s => s.kind)).toEqual(['info'])
})

test('an action paragraph draws a highlighted box, on every surface', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...message(REPLY), surface })

    expect((await ui.find({ type: 'Text', text: /ACTION NEEDED/ }))?.text).toBe(
      '▶ ACTION NEEDED',
    )
    await ui.unmount()
  }
})

test('the chain beneath runs once, for the last segment, so other mods still draw', async ($, on) => {
  const seen: string[] = []
  // stands in for another mod beneath, such as one that stamps the time under a reply
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    const text = String((e.props as { text?: unknown }).text)
    seen.push(text)

    return <Text>STAMP {text}</Text>
  })

  const ui = await $.ui.mount({ ...message(REPLY), surface: 'desktop' })

  expect(seen).toEqual(['Meanwhile I will look at the config.'])
  expect((await ui.find({ type: 'Text', text: /^STAMP / }))?.text).toBe(
    'STAMP Meanwhile I will look at the config.',
  )
  expect(await ui.find({ type: 'Text', text: /ACTION NEEDED/ })).toBeDefined()
  await ui.unmount()
})

test('when the reply ends in an action, the chain beneath draws inside its box', async ($, on) => {
  const seen: string[] = []
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    const text = String((e.props as { text?: unknown }).text)
    seen.push(text)

    return <Text>STAMP {text}</Text>
  })

  const ui = await $.ui.mount({
    ...message('Done with the build.\n\n**Action needed:** restart the app.'),
    surface: 'desktop',
  })

  expect(seen).toEqual(['restart the app.'])
  expect(await ui.find({ type: 'Text', text: /ACTION NEEDED/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^STAMP restart the app\.$/ })).toBeDefined()
  await ui.unmount()
})

test('a reply with no action is left to the engine', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

  const ui = await $.ui.mount({ ...message('Just information.'), surface: 'desktop' })

  expect((await ui.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
  await ui.unmount()
})

test('every submitted prompt carries the rule as context, once', async ($, on) => {
  const seen: (readonly string[] | undefined)[] = []
  // stands in for the engine beneath: records the context that arrived
  on('prompt.submit', ($, e) => {
    seen.push(e.context)

    return { text: e.text, context: e.context }
  })

  await $.prompt.submit({ text: 'check the build', wait: false, origin: { kind: 'composer' } })

  expect(seen).toHaveLength(1)
  expect(seen[0]?.filter(c => c.includes('`**Action needed:**`'))).toHaveLength(1)
})
