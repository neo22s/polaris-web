---
title: "Architecture"
description: "Kernel and site, the request lifecycle, the four layers and the extension points you can use without touching the kernel."
lang: en
slug: architecture
section: learn
order: 3
---

Polaris has two halves and one rule: the framework lives in `kernel/`, your
product lives in `app/`, and they are never merged.

```
kernel/   read-only, replaceable, domain-free   → Polaris\
app/      your product                         → App\
```

One `composer.json` maps both namespaces. There is no class shadowing: dropping
a file with the same name does not override a kernel class. To change behaviour
you use an extension point, override a config value or copy a template. That is
why an upgrade is "replace a directory", not "resolve forty conflicts".

## Standards

Typed PHP 8.1+ with `declare(strict_types=1)`, PSR-12, DRY and the four layers
below. Lint, PHPStan level 6 and PHPUnit are part of `composer check`; the
conventions, recipes and `AGENTS.md` document the rules. A change is done when
`composer check` passes.

## The request lifecycle

Every request boots the same way:

1. **Environment.** `.env` is read; a real environment variable wins.
2. **Configuration.** Kernel defaults are merged with `config/settings.php`;
   the site wins at the leaf level, lists are replaced.
3. **Container.** PHP-DI builds the application container with autowiring and
   the site's definitions.
4. **Twig.** The environment is created with the theme, app and kernel view
   paths, in that order.
5. **Slim.** The app and the routes are built.
6. **Middleware.** The effective order is:

   ```
   SecurityHeaders → ErrorPage → Session → TemplateData
   → BodyParsing → CSRF → Routing → controller
   ```

The order is deliberate. Security headers wrap errors; the error page can render
before the session; CSRF runs before a state-changing route; routing is
innermost.

## The four layers

| Layer | Responsibility | Never does |
|---|---|---|
| Controller | parse, validate, call a service, render | SQL, business rules |
| Service | rules, orchestration, transactions | HTML |
| Repository | SQL for one area, prepared statements | business rules |
| Support | pure helpers, clock, URLs, validation | container access |

A controller returns a PSR-7 response. A service returns data or throws. A
repository returns rows. The boundaries are boring on purpose: they are what
makes a test fast and a change local.

## Data

`Polaris\Support\Database` is a thin PDO wrapper. It uses native prepared
statements with typed binds, so a named placeholder cannot be reused in one
statement; `select()`, `selectOne()`, `execute()`, `insert()`, `update()` and
`transaction()` are the whole API. There is no ORM. A query you cannot read is a
query you cannot index.

## Extension points

- **Config:** add a key in `config/settings.php`; the kernel defaults are merged
  underneath. Writable settings are declared under `writable_settings`.
- **Bindings:** `config/definitions.php` maps interfaces to your classes. The
  kernel owns the HTTP, auth, mail and deploy wiring; you supply the domain.
- **Routes:** `app/routes.php`. Public, guest, auth and admin groups; the
  catch-all page route goes last.
- **Views:** `resources/views` and `themes/<name>/views`. The cascade is theme,
  app, kernel; the first file wins.
- **Twig helpers:** `config/twig.php` adds functions after the kernel helpers.
- **API:** declare an `Operation::both(...)` in `app/Api`; the REST route, MCP
  tool and OpenAPI entry are generated. See the [API page](../api/).

## Tests are the contract

```bash
composer check
```

Lint, PHPStan level 6 and PHPUnit. New behaviour gets a test; a bug fix gets the
test that fails first. The kernel suite runs without an application installed,
and the purity test forbids `App\` references inside `src/`.

## Where to add a feature

Use the recipes in `docs/RECIPES.md` for a page, an email, a theme or a setting.
For a new entity, `php bin/make.php crud` writes the repository, API group,
admin controller, views and migration; you paste the routes and add the
translations. The generated files are a starting point, not a cage.

The full reference is in
[`docs/ARCHITECTURE.md`](https://github.com/neo22s/polaris/blob/main/docs/ARCHITECTURE.md).
