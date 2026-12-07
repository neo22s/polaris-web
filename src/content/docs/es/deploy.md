---
title: "Deploy"
description: "Gate de tests, zip de release, FTP, migraciones y rollback en hosting compartido."
lang: es
slug: deploy
section: operate
order: 5
---

Polaris despliega por FTP porque el objetivo es hosting compartido: los planes
más baratos dan una cuenta FTP y un gestor de ficheros, y nada más. El deploy es
incremental, está gateado por los tests y se puede repetir sin miedo.

## Los dos comandos

```bash
php bin/package.php --site=../mi-sitio   # zip de release, solo vendor de runtime
php bin/deploy.php --upload              # tests → paquete → FTP → SQL pendiente
```

`bin/package.php` prepara el sitio sin dependencias de desarrollo y escribe un zip
de release. `bin/deploy.php` pasa la suite primero, aborta si falla, sube solo los
ficheros cuyo hash cambió, aplica el SQL pendiente con un runner de un solo uso y
solo entonces avanza la baseline.

Un deploy que se salta el gate de tests no es un deploy. `--skip-tests` existe
para la ruta de recuperación, no para la normal.

## Credenciales

El sitio es dueño de `.deploy.env`; el kernel nunca lo incluye y nunca se commitea.

| Clave | Significado |
|---|---|
| `FTP_HOST`, `FTP_PORT` | la cuenta |
| `FTP_USER`, `FTP_PASS` | el login |
| `FTP_ROOT` | el directorio de `index.php` visto por la cuenta FTP |
| `FTP_PASSIVE`, `FTP_SSL` | modo de conexión |
| `SITE_URL` | la URL pública, para el runner de migraciones |
| `DEPLOY_TOKEN` | secreto compartido del runner SQL de un solo uso |

El primer deploy es `--full --upload`: sube todo y escribe la baseline. Los
siguientes son incrementales. Si se pierde la baseline, usa `--full` otra vez; es
un resync, no un rollback.

## Qué sube

- `app/`, `resources/`, `config/`, `database/`, `bin/`, `index.php`, `.htaccess`.
- `kernel/` materializado desde el zip de release, no desde el symlink de
  desarrollo.
- el autoloader de producción de `composer install --no-dev`.
- las migraciones SQL pendientes, aplicadas por un runner que se borra solo.

El código de `vendor/` es runtime: los scripts de release que necesiten actualizar
un paquete deben subir los paquetes cambiados, no solo el lock. El script de cada
sitio documenta su propia regla.

## Checklist de hosting compartido

- PHP 8.1+ con `pdo_mysql`, `mbstring` y `json`; `gd` e `intl` recomendados.
- MySQL 5.7+ o MariaDB 10.2+.
- Apache o LiteSpeed con el `.htaccess` incluido (`mod_rewrite`), o nginx con el
  snippet de `docs/DEPLOY.md`.
- Una cuenta FTP; no hace falta SSH.
- `var/`, `uploads/` y el directorio de sesiones escribibles por PHP.
- HTTPS activo; la cookie de sesión es `Secure` cuando la petición es segura.
- Una entrada de cron para `bin/cron.php` si el sitio usa tareas de
  mantenimiento.

## Actualizaciones y rollback

Actualizar el kernel es reemplazar un directorio, nunca un merge:

1. Reemplaza `kernel/` por el release nuevo.
2. Pasa `composer check`.
3. Despliega.

Las migraciones son forward-only. Un rollback es restaurar el backup del hosting o
el export de `backups/` del sitio, y desplegar el release anterior con `--full`.
El deploy guarda un backup de los ficheros que reemplaza; no es un rollback de
base de datos.

## Seguridad

- La suite corre antes de la subida; una suite en rojo detiene el deploy.
- `.deploy.env` vive en el sitio, está en `.gitignore` y nunca entra en un
  archivo de release.
- Los directorios privados llevan un `.htaccess` deny-all; las reglas raíz
  bloquean `.sql`, `.env`, `.twig`, `.log`, `.lock`, `.neon` y `MANIFEST.json`
  incluso sin `mod_rewrite`.
- El runner SQL está protegido por token, es de un solo uso y se borra a sí
  mismo.

La referencia completa, con los casos raros de FTP y el runner de migraciones,
está en [`docs/DEPLOY.md`](https://github.com/neo22s/polaris/blob/main/docs/DEPLOY.md).
