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
  // The rule rides on every submitted prompt as hidden context rather than as a
  // prompt.compose section: org mods in a higher tier (cc-plugin-sec-default)
  // run first and send prompt.compose on past user mods, so a compose hook here
  // never runs and the model never learns the rule.
  on('prompt.submit', async ($, e, next) => {
    const context = e.context ?? []

    // Attach once, even if another copy of this rule is already in the chain.
    if (context.includes(INSTRUCTION.text)) {
      return next(e)
    }

    return next({ ...e, context: [...context, INSTRUCTION.text] })
  })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.props.isSummary || !hasAction(e.props.text)) {
      return next(e)
    }

    const { Box, Text, Markdown } = $.ui.resolve(e)
    const segments = splitSegments(e.props.text)

    // The last segment is drawn by the chain beneath, given that segment's text,
    // so mods beneath this one (a timestamp under the reply, say) still run once
    // for the reply, whichever order the mods load in.
    const last = segments.length - 1
    const beneath = await next({ ...e, props: { ...e.props, text: segments[last]?.text ?? '' } })

    return (
      <Box flexDirection="column" gap={1}>
        {segments.map((s, i) => {
          const body = i === last ? beneath : <Markdown text={s.text} />
          return s.kind === 'action' ? (
            <Box
              flexDirection="column"
              borderStyle="round"
              borderColor="warning"
              paddingX={1}
            >
              <Text color="warning" weight="bold">
                ▶ ACTION NEEDED
              </Text>
              {body}
            </Box>
          ) : (
            body
          )
        })}
      </Box>
    )
  })
}
