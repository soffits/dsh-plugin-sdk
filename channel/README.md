# Chat bridge helpers

Part of [@soffits/dsh-plugin-sdk](../README.md): `@soffits/dsh-plugin-sdk/channel` (and `/channel/testing`). Its history before the merge is in the archived [soffits/dsh-channel-core](https://github.com/soffits/dsh-channel-core) repository.

Shared building blocks for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) chat bridges, the plugins that connect DSH sessions to a chat network. Each bridge keeps its own network code (receiving, sending, editing, ids); what should behave the same on every network lives here:

- **Final answer of a turn** (`messageAnswer`, `answerSegments`, `turnAnswer`, `isInterjection`): the last text block of each assistant message that called no tool, split where someone sent a message into the running turn. Narration between tool calls is not part of it.
- **Silent marker** (`SILENT_REPLY`, `cutSilent`): an answer ending in `[SILENT]` posts nothing more; while streaming, a trailing part that may still become the marker is held back.
- **Session models** (`sessionModelOf`, `selectSessionModel`, `createModelCatalog`, `modelName`, `effortChoices`, `effortName`, `pickedSelection`, `isGoneModel`, `sameSelection`, `defaultModelOf`, `findModel`): read and switch one session's model with the same catalog and rules as the Web model picker, without changing the default for new sessions.
- **Voice** (`transcribe`, `transcriptNote`, `pcmToWave`, `runProgram`): transcribe a recording with DSH speech-to-text (through ffmpeg) or a configured command, and the note the agent reads next to it.
- **Sessions** (`resolveAgent`, `createSession`, `claimSession`, `attachToWorkspace`, `unarchive`, `admitPrompt`, `hasRequest`, `removePending`, `hasPendingInput`, `recordMessage`, `recentAssistantTexts`, `storedTitle`, `listWorkspaces`, `workspaceDirectory`, `sessionsInWorkspace`, `appendAccessMode`): find, create and prompt a chat's session through the Web UI's own session controller, with the agent registry as the fallback; a new session is never left blank for the Web UI's New conversation to take; prompts are admitted once per request id; notes go into a session without starting a turn. A workspace's directory is read with `workspaceDirectory` (or from the `path` of a `listWorkspaces` entry), because DSH 0.4 moved it from the workspace to its environment.
- **Spool** (`enqueue`, `waitForResult`, `withdraw`, `createSpool`): a file queue in a directory the bridge picks, so a command line or a scheduled job can hand requests to the running bridge without a token or a network route to the Host. A handler that throws with `retryAt` (epoch ms) keeps its request queued until then.
- **Subagents** (`createAgentBoards`, `runningSubagents`, `subagentProgress`, `subagentsText`, `subagentLabel`, `boardText`, `agentsListText`, `collectSubagents`, `childState`, `reportOf`, `formatElapsed`): one status card per chat for the subagents a session starts, one line per subagent, folded and capped when there are many, edited as they start and finish (kept at the bottom on networks whose message ids grow), and the `/agents` list read from DSH's durable catalogs. A bridge that passes `runningOf` and calls `sync` when a chat shows a turn also lists the ones already running, one that passes `save` and calls `restore` at start keeps the same message across a restart, and `progressOf` adds done/total and the step in progress from a subagent's todo list.
- **Chat titles** (`chatTitle`, `syncChatTitle`, `requestChatName`, `chatName`): a bridge chat keeps the title that says where it is and gets the conversation's short name behind it once, written by DSH's title provider on the chat's own model; a title a person typed is left alone.
- **Testing** (`@soffits/dsh-plugin-sdk/channel/testing`: `followupThroughGate`, `makeTitleService`, `makeAgentModel`): fakes of DSH behaviour for a bridge's own test Host.
- **Config** (`readLive`): read a plugin setting that may be a live reference.
- **Sender** (`sendPrincipal`, `withMetadata`, `createPrincipalTagger`, `senderSession`, `nonEmpty`): who sent a prompt as `source.principal`, and when and in reply to what as `source.envelope`, recorded on the message itself and never in its text. Network-specific principals (a Telegram user, a Matrix user) stay in each bridge and use the same fields.

It is a plain library, not a DSH plugin: bridges list it as a dependency. Used by [dsh-telegram-bot](https://github.com/soffits/dsh-telegram-bot) and [dsh-matrix-bot](https://github.com/soffits/dsh-matrix-bot).

```js
import { cutSilent, turnAnswer } from '@soffits/dsh-plugin-sdk/channel'

const { text, silent } = cutSilent(turnAnswer(events, turn))
```
