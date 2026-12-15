# argentstygian's Claude modpack

Quality-of-life mods for Claude Code and the Claude desktop app. Install them one at a time, or all at once.

| Mod | What it does |
| --- | --- |
| [chat-timestamps](plugins/chat-timestamps/README.md) | Puts the date and time under every message, yours and Claude's, so you can tell when things happened when you return to an old session. |
| [action-highlight](plugins/action-highlight/README.md) | Has Claude flag anything you need to do with **Action needed:** and draws those paragraphs in an amber box so they can't be missed. |

## Install

At the prompt of a Claude Code terminal session, install everything:

```
/plugin install modpack-all --marketplace argentstygian/argentstygians-claude-modpack
```

Or pick single mods:

```
/plugin install chat-timestamps --marketplace argentstygian/argentstygians-claude-modpack
/plugin install action-highlight --marketplace argentstygian/argentstygians-claude-modpack
```

From a shell, use `claude plugin install` in place of `/plugin install`.

In the desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `argentstygian/argentstygians-claude-modpack`, then **Add plugin** and choose a mod, or `modpack-all` for all of them.

Mods installed at the user scope load in the desktop app's local Code-tab sessions too.

## License

[MIT](LICENSE)
