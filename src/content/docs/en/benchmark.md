---
title: "Benchmark"
description: "The measured comparison against Laravel, Symfony, Slim and raw PHP, the method and the caveats."
lang: en
slug: benchmark
section: operate
order: 6
---

The benchmark is a development tool in the repository, not a marketing page.
It runs the same three routes on every app, with the same PHP-FPM, the same
MySQL and the same data.

| Route | What it does |
|---|---|
| `/health` | boot, routing, middleware, JSON |
| `/items` | the same plus one PDO query, 20 rows |
| `/page` | the query plus Twig or Blade rendering |

## Results

Median requests per second, 10 concurrent connections, 3 runs per point, on an
otherwise idle 3-vCPU host:

| App | `/health` | `/items` | `/page` |
|---|---:|---:|---:|
| raw PHP | 1,540 | 525 | 487 |
| Slim 4 | 968 | 521 | 287 |
| **Polaris 0.2.6** | **334** | **232** | **242** |
| Symfony 8.2 | 333 | 248 | 147 |
| Laravel 13.45 | 151 | 122 | 65 |

With Polaris as 1:

| App | `/health` | `/items` | `/page` |
|---|---:|---:|---:|
| raw | 4.6× | 2.3× | 2.0× |
| Slim | 2.9× | 2.3× | 1.19× |
| Symfony | 1.00× | 1.07× | 0.61× |
| Laravel | 0.45× | 0.53× | 0.27× |

In the other direction, Polaris is **2.2× faster than Laravel on `/health`, 1.9×
on `/items` and 3.7× on `/page`**. It is at parity with Symfony on JSON and 1.6×
faster on the rendered page. The page is where the kernel's fixed cost is
amortised: Polaris is within 16% of bare Slim there.

## What it measures

- **Closed model.** `wrk -t2 -c10` keeps ten requests in flight; the result is
  capacity with ten clients, not an arrival-rate curve.
- **Warm state.** OPcache is enabled with `validate_timestamps=0`; Twig and the
  translation cache are warm; the php-fpm pool has ten static children.
- **Production caches.** Laravel runs with `php artisan optimize`; Symfony with
  `APP_ENV=prod` and a warmed cache; Polaris with `APP_ENV=production`.
- **Same data.** One `bench_items` table, 1000 rows, the same `LIMIT 20` query.

## Caveats

- **Shared host.** The reference run was a 3-vCPU cgroup on a shared AMD EPYC
  host. Run-to-run spread reached 2–3×; use the ratios, not the absolutes.
- **Sessions.** `wrk` sends no cookies, so every request creates a new PHP
  session unless the app is sessionless. Polaris and Laravel start one; Symfony's
  session is lazy; raw and Slim have none. That is why `/health` is the least
  fair line in the table, and why the page scenario is the honest one.
- **Not a capacity promise.** Your hardware, PHP version and database change
  every absolute number. The benchmark answers "which is faster on the same
  box", not "how many users will my server take".
- **Not every feature is equal.** Slim has no auth, sessions, i18n, CSRF or
  security headers. It should be faster; the question is how much.
- **The fix that mattered.** Translation overrides used to load on every request
  with a new MySQL connection. The lazy + file-cached version removed 3.8 ms
  median (p90 ~10 ms) per request; a controlled A/B saw 258 → 452 req/s on
  `/health` (+75%). See the post-mortem in `bench/RESULTS.md`.

## Reproduce it

```bash
bench/setup.sh    # once: database + five apps under bench/.work/
bench/run.sh      # nginx + php-fpm + the matrix, then stop
```

Requirements: PHP 8.1+, Composer, nginx, php-fpm, `wrk`, MySQL and Python 3.
The full protocol, hardware and raw CSVs are in
[`bench/RESULTS.md`](https://github.com/neo22s/polaris/blob/main/bench/RESULTS.md).
The harness is in
[`bench/README.md`](https://github.com/neo22s/polaris/blob/main/bench/README.md).
