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
    expect(await ui.find({ type: 'Text', text: /engine/ })).toBeUndefined()
    await ui.unmount()
  }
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

test('the system prompt gains the rule, last', async ($, on) => {
  on('prompt.compose', () => ({
    sections: [{ id: 'intro', text: 'You are Claude.', scope: 'shared' }],
  }))

  const result = await $.prompt.compose({
    model: 'claude-opus-5-5',
    promptModel: 'claude-opus-5-5',
    surfaces: ['desktop'],
    tools: [],
    outputStyle: null,
    traits: [],
  })
  const ids = result.sections.map(s => s.id)

  expect(ids).toEqual(['intro', 'action-highlight:rule'])
})
