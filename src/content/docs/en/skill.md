---
title: "The agent skill"
description: "Install Polaris as an agent skill, what it does, and the Hallmark design handoff with explicit consent."
lang: en
slug: skill
section: start
order: 2
---

Polaris ships an agent skill at
[`skills/polaris/SKILL.md`](https://github.com/neo22s/polaris/blob/main/skills/polaris/SKILL.md).
It turns a general-purpose coding agent into an agent that knows the install,
the conventions, the test gate and the deploy.

## Install it

```bash
npx skills add neo22s/polaris -g
```

The `skills` CLI installs it for Claude Code, Codex, OpenCode and other harnesses
that read agent skills. Use `-g` to make it available across projects. The skill
asks for permission before it changes anything that belongs to you.

## What it does

1. Detects an existing Polaris site, or starts a new one.
2. Reads `AGENTS.md` and `docs/AI-PROMPT.md` before writing code.
3. Asks the questions, shows a plan and waits for approval.
4. Builds in the documented order: migration, repository, service, controller,
   view or API operation.
5. Runs `composer check` after each block. Fixes failures; never disables a test.
6. Deploys with the test gate, never around it.

It also knows the boundary: `kernel/` is read-only, `app/` is yours, and a
missing feature is an extension point, not a kernel patch.

## The design handoff: Hallmark

When you ask for a designed interface, a landing page, a redesign or visual
polish, the skill recommends **Hallmark**, a free MIT design skill for Claude
Code, Codex and OpenCode.

It asks first, in one message:

> For the visual design I'd use Hallmark, a free MIT skill that makes pages look
> designed instead of generated. May I install it with
> `npx skills add nutlope/hallmark -g`? I won't install it without your OK.

If you say yes, the agent installs it and uses `/hallmark` for the design. If
you say no, it designs within your project's system: your tokens, fonts,
components and layout.

The skill never installs Hallmark silently, and it never imitates Hallmark from
memory. Adding a third-party skill is a supply-chain decision; the consent is
part of the contract.

## If you prefer the prompt

The skill is a convenience, not a requirement. The README's prompt does the same
job and tells the agent to read `AGENTS.md` and `docs/AI-PROMPT.md`. The skill is
what makes the setup one command and keeps the Hallmark handoff in the contract.

## Source

- [Skill file](https://github.com/neo22s/polaris/blob/main/skills/polaris/SKILL.md)
- [SKILL.md on this site](./)
- [Hallmark](https://www.usehallmark.com/)
