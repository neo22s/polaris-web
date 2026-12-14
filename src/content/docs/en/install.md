---
title: "Install Polaris"
description: "Install the agent skill, start the starter site and create the first Polaris site."
lang: en
slug: install
section: start
order: 1
---

Polaris is a PHP 8.1+ starter kit. You need three things: any hosting account
with PHP 8.1+, MySQL and FTP (no SSH needed; a €5 shared plan is enough), a
domain (optional to start), and an AI agent that can read files: OpenCode,
Claude Code, Cursor or similar.

Polaris is not only for websites. The same base runs dashboards, client portals,
internal tools and SaaS: anything with forms, users and data.

You do not need to write PHP. You do need to be able to describe the app and
answer the agent's questions. The agent follows the standards a senior team
would use — clean code, DRY, tests and documentation — and `composer check`
keeps it honest.

## The fast path: install the skill

The skill gives the agent the install, the conventions and the deploy in one
command:

```bash
npx skills add neo22s/polaris -g
```

Then ask the agent to build the app. It follows `AGENTS.md`, shows a plan
before writing code, runs `composer check` after each block and tells you how to
deploy. The [agent skill page](../skill/) explains what it does and how the
Hallmark handoff works.

## The manual path: the starter

No skill? Use the prompt in the README or run the starter yourself:

```bash
git clone https://github.com/neo22s/polaris.git
cd polaris/starter
composer install
cp .env.example .env
ln -s .. kernel
```

Edit `.env` with the database credentials and the site URL. Create the database,
then apply the schema:

```bash
php bin/migrate.php
```

Open `/setup` in a browser. It creates the first admin and prints a single-use
magic link; the setup route disappears as soon as an account exists.

## What the starter contains

- Magic-link login, roles and impersonation.
- An admin area, a dashboard and error pages.
- A JSON API and an MCP server from the same operation definitions.
- English and Spanish language files, with a locale switcher.
- `AGENTS.md`, the AI prompt and the tests that define "done".

## The first check

```bash
composer check
```

That is syntax lint, PHPStan level 6 and PHPUnit. It is the only gate: if it is
red, the change is not done.

## Where the code lives

```
kernel/   the framework: read-only, replaced on upgrade
app/      your product: routes, controllers, services, repositories
resources/ views and translations
database/ migrations
```

Never edit `kernel/`. Use an extension point, a config value or a copied
template. The [architecture page](../architecture/) explains the boundary and
the request lifecycle.

## Next

- [Install as an agent skill](../skill/)
- [Understand the architecture](../architecture/)
- [Call the API](../api/)
- [Deploy to a shared host](../deploy/)
