import type { Register } from 'claude-code'

import { hasAction, splitSegments } from './segments'

const INSTRUCTION = {
  id: 'action-highlight:rule',
  scope: 'session',
  text: [
    '# Flagging what the user must do',
    'Whenever you need the user to do something (run a command, approve or decide something, sign in, click or check something, reply with information), put that request in its own paragraph that starts with `**Action needed:**`. The user\'s interface draws those paragraphs in a highlighted box, so a request mixed into an informational paragraph will be missed.',
    '- One request per paragraph. Keep its steps or list directly under the marker line; a fenced command block may follow after one blank line and stays part of it.',
    '- Do not use the marker for optional suggestions, for things you will do yourself, or for questions that a tool card or button already asks.',
    '- Put action paragraphs where the request belongs, usually at the end of the reply, not mid-explanation.',
  ].join('\n'),
} as const

export const register: Register = on => {
  on('prompt.compose', async ($, e, next) => {
    const result = await next(e)

    return { sections: [...result.sections, INSTRUCTION] }
  })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.props.isSummary || !hasAction(e.props.text)) {
      return next(e)
    }

    const { Box, Text, Markdown } = $.ui.resolve(e)
    const segments = splitSegments(e.props.text)

    return (
      <Box flexDirection="column" gap={1}>
        {segments.map(s =>
          s.kind === 'action' ? (
            <Box
              flexDirection="column"
              borderStyle="round"
              borderColor="warning"
              paddingX={1}
            >
              <Text color="warning" weight="bold">
                ▶ ACTION NEEDED
              </Text>
              <Markdown text={s.text} />
            </Box>
          ) : (
            <Markdown text={s.text} />
          ),
        )}
      </Box>
    )
  })
}
