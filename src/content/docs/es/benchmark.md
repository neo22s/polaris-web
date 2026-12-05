---
title: "Benchmark"
description: "La comparación medida contra Laravel, Symfony, Slim y PHP puro, el método y las salvedades."
lang: es
slug: benchmark
section: operate
order: 6
---

El benchmark es una herramienta de desarrollo del repositorio, no una página de
marketing. Corre las mismas tres rutas en todas las apps, con el mismo PHP-FPM, el
mismo MySQL y los mismos datos.

| Ruta | Qué hace |
|---|---|
| `/health` | boot, routing, middleware, JSON |
| `/items` | lo mismo más una consulta PDO, 20 filas |
| `/page` | la consulta más render de Twig o Blade |

## Resultados

Peticiones por segundo (mediana), 10 conexiones concurrentes, 3 pasadas por punto,
en un host de 3 vCPU en reposo:

| App | `/health` | `/items` | `/page` |
|---|---:|---:|---:|
| PHP puro | 1.540 | 525 | 487 |
| Slim 4 | 968 | 521 | 287 |
| **Polaris 0.2.6** | **334** | **232** | **242** |
| Symfony 8.2 | 333 | 248 | 147 |
| Laravel 13.45 | 151 | 122 | 65 |

Con Polaris como 1:

| App | `/health` | `/items` | `/page` |
|---|---:|---:|---:|
| PHP puro | 4,6× | 2,3× | 2,0× |
| Slim | 2,9× | 2,3× | 1,19× |
| Symfony | 1,00× | 1,07× | 0,61× |
| Laravel | 0,45× | 0,53× | 0,27× |

En el otro sentido, Polaris es **2,2× más rápido que Laravel en `/health`, 1,9×
en `/items` y 3,7× en `/page`**. Está empatado con Symfony en JSON y es 1,6× más
rápido en la página renderizada. La página es donde el coste fijo del kernel se
amortiza: Polaris está a un 16 % de Slim pelado.

## Qué mide

- **Modelo cerrado.** `wrk -t2 -c10` mantiene diez peticiones en vuelo; el
  resultado es capacidad con diez clientes, no una curva de llegadas.
- **Estado caliente.** OPcache activo con `validate_timestamps=0`; Twig y la
  caché de traducciones calientes; el pool de php-fpm tiene diez hijos estáticos.
- **Cachés de producción.** Laravel con `php artisan optimize`; Symfony con
  `APP_ENV=prod` y caché caliente; Polaris con `APP_ENV=production`.
- **Los mismos datos.** Una tabla `bench_items`, 1000 filas, la misma consulta
  `LIMIT 20`.

## Salvedades

- **Host compartido.** La pasada de referencia fue un cgroup de 3 vCPU en un AMD
  EPYC compartido. La dispersión entre pasadas llegó a 2–3×; usa los ratios, no
  los absolutos.
- **Sesiones.** `wrk` no manda cookies, así que cada petición crea una sesión PHP
  nueva salvo que la app no tenga sesión. Polaris y Laravel arrancan una;
  Symfony la tiene perezosa; PHP puro y Slim no tienen. Por eso `/health` es la
  línea menos justa de la tabla, y por eso la página es la escena honesta.
- **No es una promesa de capacidad.** Tu hardware, versión de PHP y base de datos
  cambian todos los absolutos. El benchmark responde "qué es más rápido en la
  misma máquina", no "cuántos usuarios aguanta mi servidor".
- **No todas las features son iguales.** Slim no tiene auth, sesiones, i18n, CSRF
  ni cabeceras de seguridad. Debe ser más rápido; la pregunta es cuánto.
- **El fix que importó.** Los overrides de traducción se cargaban en cada petición
  con una conexión MySQL nueva. La versión perezosa + cacheada en fichero quitó
  3,8 ms de mediana (p90 ~10 ms) por petición; un A/B controlado vio 258 → 452
  req/s en `/health` (+75 %). El post-mortem está en `bench/RESULTS.md`.

## Reproducirlo

```bash
bench/setup.sh    # una vez: base de datos + cinco apps en bench/.work/
bench/run.sh      # nginx + php-fpm + la matriz, y para
```

Requisitos: PHP 8.1+, Composer, nginx, php-fpm, `wrk`, MySQL y Python 3. El
protocolo completo, el hardware y los CSV están en
[`bench/RESULTS.md`](https://github.com/neo22s/polaris/blob/main/bench/RESULTS.md).
El harness está en
[`bench/README.md`](https://github.com/neo22s/polaris/blob/main/bench/README.md).
