---
title: "Deploy"
description: "Test gate, release zip, FTP, migrations and rollback on shared hosting."
lang: en
slug: deploy
section: operate
order: 5
---

Polaris deploys over FTP because the target is shared hosting: the cheapest plans
give an FTP account and a file manager, and nothing else. The deploy is
incremental, gated by the tests and safe to re-run.

## The two commands

```bash
php bin/package.php --site=../my-site   # release zip, runtime vendor only
php bin/deploy.php --upload             # tests → package → FTP → pending SQL
```

`bin/package.php` stages the site without dev dependencies and writes a release
zip. `bin/deploy.php` runs the suite first, aborts on failure, uploads only the
files whose hash changed, applies pending SQL through a one-use runner and only
then advances the baseline.

A deploy that skips the test gate is not a deploy. `--skip-tests` exists for the
recovery path, not for the normal path.

## Credentials

The site owns `.deploy.env`; the kernel never ships it and it is never committed.

| Key | Meaning |
|---|---|
| `FTP_HOST`, `FTP_PORT` | the account |
| `FTP_USER`, `FTP_PASS` | the login |
| `FTP_ROOT` | the directory of `index.php`, as the FTP account sees it |
| `FTP_PASSIVE`, `FTP_SSL` | connection mode |
| `SITE_URL` | the public URL, for the migration runner |
| `DEPLOY_TOKEN` | shared secret for the one-use SQL runner |

The first deploy is `--full --upload`: it uploads everything and writes the
baseline. Later deploys are incremental. If the baseline is lost, use `--full`
again; it is a resync, not a rollback.

## What goes up

- `app/`, `resources/`, `config/`, `database/`, `bin/`, `index.php`, `.htaccess`.
- `kernel/` materialised from the kernel release zip, not from the development
  symlink.
- the production autoloader from `composer install --no-dev`.
- pending SQL migrations, applied by a runner that removes itself.

`vendor/` source is runtime code: the release scripts that need a package update
must upload the changed packages, not just the lock. The site's deploy script
documents its own rule.

## Shared hosting checklist

- PHP 8.1+ with `pdo_mysql`, `mbstring` and `json`; `gd` and `intl` recommended.
- MySQL 5.7+ or MariaDB 10.2+.
- Apache or LiteSpeed with the bundled `.htaccess` (`mod_rewrite`), or nginx
  with the snippet in `docs/DEPLOY.md`.
- An FTP account; no SSH required.
- `var/`, `uploads/` and the sessions directory writable by PHP.
- HTTPS enabled; the session cookie is `Secure` when the request is secure.
- A cron entry for `bin/cron.php` if the site uses maintenance tasks.

## Updates and rollback

The kernel update is a directory replacement, never a merge:

1. Replace `kernel/` with the new kernel release.
2. Run `composer check`.
3. Deploy.

Migrations are forward-only. A rollback is a restore from the host's backup or
the site's `backups/` export, then a `--full` deploy of the previous release.
The deploy keeps a backup of the files it replaces; it is not a database
rollback.

## Security

- The test suite runs before the upload; a red suite stops the deploy.
- `.deploy.env` is in the site, git-ignored and never in a release archive.
- Private directories ship a deny-all `.htaccess`; the root rules deny `.sql`,
  `.env`, `.twig`, `.log`, `.lock`, `.neon` and `MANIFEST.json` even without
  `mod_rewrite`.
- The SQL runner is token-gated, single-use and deletes itself.

The full reference, including the FTP edge cases and the migration runner, is in
[`docs/DEPLOY.md`](https://github.com/neo22s/polaris/blob/main/docs/DEPLOY.md).
