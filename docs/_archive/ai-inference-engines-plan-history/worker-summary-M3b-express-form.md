# Worker summary: M3b Express engine form

## Status

Completed.

- Worktree: `/Users/michaeljosephwork/git/mikedown-ai-express`
- Branch: `ai-engines-express`, starting HEAD `e59c1eb`
- Commits: `ad2b79b` (helpers, presets, thinking, host merge rule), `5182b34` (form, cards, styles, tests)
- Start 2026-10-25 18:48 EDT, end 2026-10-25 19:25 EDT

## Work completed

- [x] `presets.ts`: `family`, `caption`, `keyHint` per preset, `AI_PRESET_FAMILIES` (group labels and the "two ways to connect" copy), `presetForEngine` to infer a saved engine's preset. No model ids. Custom moved to the local family; cloud cards now run Anthropic, OpenAI, OpenRouter, Gemini, Groq, Mistral, DeepSeek.
- [x] `ai-settings-model.ts`: `expressFields`, `modelPickerOptions`, `applyDiscoveryForFamily`, `autoFetchDecision` (plus `fetchFingerprint`, `AUTO_FETCH_KEY_DELAY_MS`), `enginePreset`, `modelCountLine`, `discoveryProblem`.
- [x] OPEN-12 revised: `popular` rules on cloud presets, `popularModels`, `autoPickDefault`. First successful cloud fetch with nothing picked enables the pick and makes it Default model. Popular group sits above the full list.
- [x] Thinking: `packages/core/src/ai/thinking.ts` (`thinkingChoices`, `thinkingOverrides`, `thinkingLevelFrom`, `withThinkingLevel`), `setModelThinking`. Select next to Default model and a column in the Advanced models table. Hidden for kinds with no mapping.
- [x] Add engine: quick-start card grid in two groups (`aria-label="Add <name>"`), same grid in the empty state under a one-line explainer ("No engines yet" title kept for e2e). New cloud engine focuses the key; new local engine focuses the URL (selected).
- [x] Express form per design call 1 (Name, key, Base URL, Models, Default model, Thinking, Enabled). Key caption from `keyHint`, Stored state and Clear, oMLX key-file caption.
- [x] Models picker: combobox (`role=combobox`, listbox with `aria-activedescendant`, Up/Down/Enter/Escape), filter shown over 8 models, Popular group, checkbox rows, count line, pick-or-type, loaded badge, missing rows greyed.
- [x] Auto-fetch per design call 3: one discovery per engine, a newer trigger supersedes (stale result dropped, newest reruns), spinner on Models, manual Fetch models.
- [x] Failure states per design call 4 with Retry (same trigger); typed id still works.
- [x] Advanced fold: `button[aria-expanded][aria-controls]` with Kind, Base URL (cloud), Locality, key (local presets that do not need one), Key from variable, Key file, Model list, and the full M3 models table. Remembered per engine while the modal is open, collapsed on open.
- [x] No routing or feature rows were in the engine form; engine row list unchanged (sub-line now says "2 of 312 models").
- [x] Styles in `styles/ai.css` (cards, sheet, combobox, fold), light and dark checked in a browser; old dropdown menu and inline editor rules removed.
- [x] Pure helper tests: `packages/core/test/ai-express-model.test.ts` (21 tests).
- [x] `ai-settings.test.ts` updated (key file behind Advanced, Store button replaced by type + Enter, cards instead of the menu). Desktop `ai.spec.ts` needed no change.

## Files modified

- `packages/core/src/ai/presets.ts`, `packages/core/src/ai/thinking.ts` (new), `packages/core/src/ai/index.ts`, `packages/core/src/ai/capabilityHeuristics.ts`
- `packages/core/src/ai-settings-model.ts`, `packages/core/src/ai-settings.ts`
- `packages/core/src/ai-engine-form.ts` (new), `packages/core/src/ai-settings-dom.ts` (new, shared DOM helpers moved out of ai-settings.ts)
- `packages/core/src/styles/ai.css`
- `packages/core/test/ai-express-model.test.ts` (new), `packages/core/test/ai-settings.test.ts`
- `src/ai/engineService.ts`, `packages/desktop/src/host/aiHost.ts` (one line each: cloud discovery adds models off)

## Test status

- `npm run build:core`: ok
- `npm run compile`: ok
- `npm run lint`: 0 errors, 1101 warnings (none in the files I touched)
- `npm run test:unit`: 2057 passed, 2 todo (baseline 2036 + 21 new)
- `npm run test:edge`: 22 passed
- `npm run test:packages`: 79 passed
- `npm run test:wrappers`: web-component 49, react 24, vue 12, angular 26 passed (the angular test app had no `node_modules` in this worktree; I ran `npm ci` in `packages/angular/test-app`, no tracked file changed)
- `npm run build:site`: ok
- Desktop `npm run typecheck`: ok; `npm run test:unit`: 559 passed; `npm run test:e2e`: 55 passed
- `test:ai-live` not run: no adapter changed.

## Popular rules (no literal ids; newest per family; `prefer` wins first)

- Anthropic: `^claude-sonnet-\d`, `^claude-opus-\d`, `^claude-haiku-\d` (default: Sonnet)
- OpenAI: `^gpt-\d+(\.\d+)?$`, `^gpt-\d+(\.\d+)?-mini$` (default: flagship)
- OpenRouter: `^anthropic/claude-sonnet-\d`, `^openai/gpt-\d+(\.\d+)?$`, `^google/gemini-\d+(\.\d+)?-pro$`, `-flash$` (default: Claude Sonnet)
- Gemini: `gemini-N-flash$`, `-pro$`, `-flash-lite$` (default: Flash)
- Groq: `^openai/gpt-oss-\d+b$`, `^(meta-llama/)?llama-\d` (no guard), `^qwen/qwen\d` (default: GPT-OSS)
- Mistral: `^mistral-medium-`, `^mistral-large-`, `^mistral-small-`, each preferring `-latest` (default: Medium)
- DeepSeek: `^deepseek-chat`, `^deepseek-reasoner` (default: chat)
- "Newest": version numbers in the id, then the 6+ digit date stamp; an undated alias beats its snapshots. Fallback when no rule hits: the only chat model, else nothing.

## Thinking mappings (into `requestOverrides`; "Model default" removes them)

- `openai`: `reasoning_effort` none / low / medium / high
- `openai-compatible`, cloud: `reasoning_effort` none / low / medium / high
- `openai-compatible`, local (oMLX, vLLM, llama.cpp): tiers via `reasoning_effort`; Off via `chat_template_kwargs.enable_thinking: false`. Verified live on oMLX: `reasoning_effort: "none"` still thinks, `enable_thinking: false` does not.
- `lmstudio`: Off / On as `reasoning_effort` none / medium. Not verified live (no model would load in LM Studio).
- `ollama`: `reasoning_effort` none / low / medium / high. Not verified live (Ollama not running).
- `anthropic`: Low / Medium / High as `thinking: {type: "adaptive"}` + `output_config.effort`. No Off: Opus 5.5, Sonnet 5.5 and Fable reject `thinking: disabled` (checked against the claude-api skill).

## Issues or blockers

- The adapters' Anthropic `max_tokens` default (4096) is shared with adaptive thinking at High effort; long answers may get cut. Worth a look in M5 or T4.
- Hosts report `hasKey` from any source (stored, variable, file), so the oMLX caption says "Key found in ~/.omlx/settings.json (or stored here)". An exact "found in the file" needs a `keySource` on `AiEngineStatus` in both hosts.
- Behavior change: closing the modal unsaved now takes back engines added in that session that Test or a fetch had already saved to the host (and drops their keys). Before, they stayed saved.
- Picking a chat model, auto-pick, or a typed chat id sets `routing.default` when none exists, so the first engine works without the star. The engine's Default model is stored as model order (moved first), so the star and routing rows pick it; no new settings key.

## Notes for orchestrator (M3c)

- Mount shape: `createEngineFormController(deps: EngineFormDeps)` in `packages/core/src/ai-engine-form.ts` returns `{ build(engineId), opened(engineId, { isNew }), busy(engineId), forget(engineId), dispose() }`. `build` returns a fresh `.ai-form` element each time; the host replaces it in place (see `rerenderForm` in `ai-settings.ts`, which keeps focus via `keepFocus`). `opened` runs the open-time fetch and returns the `data-fk` to focus.
- Deps: `ai`, `getDraft`/`setDraft(next, refresh)`, `refresh(engineId, { form, head, list, routing })`, shared `statuses` map plus `onStatuses`, `hasKey`, `setKey` (returns an error string or null), `ensureSaved`, `savesFirst`, `announce`, `focusKey`. No reference to the modal, the editor or `document.body`.
- Draft, key bookkeeping (`keysStored`, `keyOverride`), ensure-saved and the discard cleanup still live in `ai-settings.ts`; M3c should extract those into shared functions as planned.
- The quick-start card builder is `buildPresetCards()` inside `ai-settings.ts`; move it out when the page hosts it.

## Review Materials

- Code: `/Users/michaeljosephwork/git/mikedown-ai-express/packages/core/src/ai-engine-form.ts`, `/Users/michaeljosephwork/git/mikedown-ai-express/packages/core/src/ai-settings.ts`, `/Users/michaeljosephwork/git/mikedown-ai-express/packages/core/src/styles/ai.css`
- To look at it: in the worktree run `npm run build:core && npm run dev:site`, open `http://localhost:5180/mikedown/developers/`, any demo, gear, AI tab, Add engine. The stub host's discovery always returns its one canned model, so Popular and auto-pick only show with a real or richer host. I reviewed with a scratch harness (realistic Anthropic and LM Studio lists, failure modes) that is not committed. No screenshots saved (T3b owns them).
