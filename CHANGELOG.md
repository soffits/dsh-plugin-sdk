# Changelog

## 0.7.0

- Runs on DSH 0.4 as well as 0.3 and 0.2.2: `engines.dsh` is `>=0.2.2-rc.1 <0.5.0-0`.
- `channel`: DSH 0.4 keeps a workspace's directory in its environment, not in `path`. `workspaceDirectory(registry, workspace)` reads it on every supported version, and `attachToWorkspace` and `sessionsInWorkspace` use it. `listWorkspaces` returns plain entries (`id`, `title`, `path`, `sessionIds`) instead of DSH's own objects.

## 0.6.0

- `channel`: the subagent status card follows who is running. `createAgentBoards` takes optional `runningOf`, `progressOf` and `save`, and gives `sync` (list the running subagents when a chat shows a turn) and `restore` (take the card's old message over after a restart; a line not resumed reads as interrupted). `runningSubagents` and `subagentProgress` read both from the Host, and a line shows done/total and the step in progress of a subagent that keeps a todo list.

## 0.5.0

- One card for uploads and downloads, `ctx.transfers`: plugins hand it their transfers, and the page shows them all in one card with progress, time left, cancel, retry and what is done or failed. It sits under the header, above a full-screen preview, folds to a strip on a phone, and comes in English, French and Chinese.

## 0.4.1

- `channel`: a spooled request whose handler fails with `retryAt` (epoch ms) stays queued and is handled again after that time, instead of being answered as failed. For flood control.

## 0.4.0

- Chat bridges share their session titles: `chatTitle` builds the part that says where a chat is, `syncChatTitle` keeps it with the conversation's name behind it, `requestChatName` asks DSH's title provider for that name once per session, and `chatName` reads it from the log. A title a person typed is left alone.

## 0.3.1

- Runs on DSH 0.3 as well as 0.2.2: `engines.dsh` is `>=0.2.2-rc.1 <0.4.0-0`.
- The chat bridges' model catalog (`createModelCatalog`) reads DSH 0.3's `modelController.catalog()`, falling back to `sessionController.modelCatalog()` on 0.2.2. On 0.3 the catalog was empty, so `/model` had nothing to offer.

## 0.3.0

- The subagent status card is one line per subagent, not per run: a subagent that runs again updates its line (time of the current run) instead of adding another. It shows the name the subagent was created with (its task label when it has no name), and the model once in the header when they all share one. With more than six, finished ones fold into one `✓ N done` line, failed and running ones stay (running first), at most six lines show and `+N more` says how many are left out. A card whose subagents all finished is the header alone.
- Names were never found on current DSH: the catalog is read through `sessionQuery` (`subagentCatalog`) instead of `subagents.listChildren`, which DSH no longer has, so the card showed `subagent <id>` and `/agents` answered nothing. Both work again.
- The card, `/agents` and its ages have Chinese texts: a `tr(en, ru, zh)` given to `createAgentBoards`, `boardText`, `agentsListText` and `subagentsText` receives the Chinese text as its third argument.

## 0.2.1

- The voice note the model reads (`transcribed by the speech-to-text service`) and its error no longer name the harness, so they read the same on any harness.

## 0.2.0

- `buildClient` takes an `id`, for a part of a package that has no `package.json` of its own; the header then names that id.

## 0.1.0

- First release: @soffits/dsh-host-kit, @soffits/dsh-channel-core, @soffits/dsh-ui-kit and @soffits/dsh-ui-actions in one package. Host helpers at `@soffits/dsh-plugin-sdk/host` (`/host/build`), chat bridge helpers at `/channel` (`/channel/testing`), the item format at `/actions/item`; one row `plugin-sdk` whose browser half provides `ctx.uiKit` and `ctx.uiActions` as before.
