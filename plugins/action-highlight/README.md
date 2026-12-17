# action-highlight

A Claude Code mod that makes requests for you to do something impossible to miss.

It does two things:

1. **Gives Claude a rule with every prompt you send.** (It rides along as hidden context rather than in the system prompt, because organization security mods can skip a mod's system-prompt hook.) Whenever Claude needs you to act (run a command, approve or decide something, sign in, check something, reply with information), it puts that request in its own paragraph starting with `**Action needed:**`. Optional suggestions and things Claude will do itself don't get the marker.
2. **Draws those paragraphs differently.** Any paragraph in a reply that starts with the marker is drawn in a rounded amber box with a bold **▶ ACTION NEEDED** header. A list or a fenced command block directly under it stays inside the box. Replies without the marker are drawn as usual.

The box color uses the theme's `warning` key, so it follows your theme. It draws in the terminal, the desktop app, VS Code and the mobile apps.

## Install

```
claude plugin install action-highlight --marketplace argentstygian/argentstygians-claude-modpack
```

See the [repository README](../../README.md) for the other ways to install, or to install the whole pack.

## Files

- `hooks/register.tsx`: the system-prompt rule and the drawing of the box
- `hooks/segments.ts`: splits a reply into informational and action paragraphs
- `hooks/register.test.tsx`: tests, run with `claude plugin test plugins/action-highlight`

## License

MIT, see [LICENSE](../../LICENSE).
