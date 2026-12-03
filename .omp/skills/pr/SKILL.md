---
name: pr
description: "Use when opening a PR or writing a PR description."
---

Every PR body in this repo has exactly four sections, in this order: Summary, File changes, Why, Flow.

## Steps

1. **Read the diff.** Run `git log --oneline <base>..HEAD` and `git diff <base>...HEAD` (base is the default branch). Read every changed file. Done when you can name what each file's change does.
2. **Pick the flow scope** (see [Flow scope](#flow-scope)). Done when you have one entry point: a file plus the symbol where execution enters.
3. **Trace the flow** from that entry point through the code, following calls into the changed code and on to where the result lands. Done when every changed file on the path is a node.
4. **Write the body** from the [template](#template). Use the domain terms from `GLOSSARY.md`. Done when every file in `git diff --stat` has a row in File changes and every highlighted diagram node maps to one of those rows.
5. **Open the PR**: `gh pr create --title "<imperative, ≤70 chars>" --body-file <file>`.

## Template

````markdown
## Summary

<2–4 sentences: what the PR does, in user/domain terms.>

## File changes

| File | Change |
| --- | --- |
| `src/rules/board.ts` | Adds `dealNumbers()` to place number tokens on tiles |
| `src/rules/board.test.ts` | Covers dealing order and the desert skip |

## Why

<The problem or goal behind it, plus any decision a reviewer would question (tradeoff, rejected alternative). Link the issue: `Closes #N`.>

## Flow

**<App | Feature> flow**, entry: `<symbol>` in `<file>`

```mermaid
<diagram>
```
````

Keep prose terse; the table and diagram carry the detail.

## Flow scope

The diagram shows one flow, starting at one entry point:

- **Feature flow**: every changed file sits inside one feature. Start at the feature's entry point: the exported function, command, route, or component the rest of the app calls into.
- **App flow**: the PR touches the app's entry point, wiring between features, a module shared by two or more features, or adds a new feature. Start at the app's entry point (`package.json` `main`/`bin`/scripts, `src/index.*`, `main.*`), and show where the changed feature plugs in, collapsing untouched features to a single node each.

Changes spanning several features without touching shared wiring still get app flow: the reviewer needs to see how the features meet.

## Diagram style

Horizontal, modern, high-contrast:

- `flowchart LR`, with the `basis` curve. Use `subgraph` (with `direction LR`) for module or feature boundaries.
- Rounded nodes: `([...])` for the entry point and terminal results, `(...)` for steps, `{...}` for decisions. Labels are code symbols or ≤4 domain words; quote any label containing `()`: `B("dealNumbers()")`.
- Edge labels name the data that moves: `A -->|tiles| B`.
- Color every node with one of these classes: saturated fills, white text, darker stroke. Highlight what this PR adds or changes; everything else stays `base`. Give each subgraph `boundary` so it has no fill.

```mermaid
%%{init: {"flowchart": {"curve": "basis"}}}%%
flowchart LR
  classDef entry fill:#4F46E5,stroke:#312E81,color:#FFFFFF,stroke-width:2px
  classDef added fill:#16A34A,stroke:#14532D,color:#FFFFFF,stroke-width:2px
  classDef changed fill:#EA580C,stroke:#7C2D12,color:#FFFFFF,stroke-width:2px
  classDef base fill:#334155,stroke:#0F172A,color:#FFFFFF,stroke-width:1px
  classDef boundary fill:none,stroke:#64748B,stroke-width:2px,stroke-dasharray:6 4

  A(["setupBoard()"]):::entry -->|layout| B("placeTiles()"):::base
  subgraph rules [rules]
    direction LR
    B -->|tiles| C("dealNumbers()"):::added
    C --> D{"desert?"}:::changed
  end
  class rules boundary
  D -->|yes| E(["skip tile"]):::base
  D -->|no| F(["token placed"]):::base
```

Keep it to the path the PR matters on, about 12 nodes at most. Add a one-line legend under the diagram only for the classes used: 🟦 entry · 🟩 added · 🟧 changed · ⬛ unchanged.
