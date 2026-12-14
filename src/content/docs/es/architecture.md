---
title: "Arquitectura"
description: "Kernel y sitio, el ciclo de petición, las cuatro capas y los puntos de extensión que puedes usar sin tocar el kernel."
lang: es
slug: architecture
section: learn
order: 3
---

Polaris tiene dos mitades y una regla: el framework vive en `kernel/`, tu
producto vive en `app/`, y nunca se mezclan.

```
kernel/   solo lectura, reemplazable, sin dominio   → Polaris\
app/      tu producto                              → App\
```

Un `composer.json` mapea los dos namespaces. No hay class shadowing: dejar un
fichero con el mismo nombre no sobrescribe una clase del kernel. Para cambiar el
comportamiento usas un punto de extensión, sobrescribes un valor de configuración
o copias una plantilla. Por eso actualizar es "reemplazar un directorio", no
"resolver cuarenta conflictos".

## Estándares

PHP 8.1+ tipado con `declare(strict_types=1)`, PSR-12, DRY y las cuatro capas de
abajo. Lint, PHPStan nivel 6 y PHPUnit forman parte de `composer check`; las
convenciones, recetas y `AGENTS.md` documentan las reglas. Un cambio está hecho
cuando `composer check` pasa.

## El ciclo de petición

Cada petición arranca igual:

1. **Entorno.** Se lee `.env`; una variable de entorno real gana.
2. **Configuración.** Los defaults del kernel se mezclan con
   `config/settings.php`; el sitio gana en la hoja, las listas se reemplazan.
3. **Contenedor.** PHP-DI construye el contenedor con autowiring y las
   definiciones del sitio.
4. **Twig.** Se crea el entorno con las rutas de vistas del tema, la app y el
   kernel, en ese orden.
5. **Slim.** Se construyen la app y las rutas.
6. **Middleware.** El orden efectivo es:

   ```
   SecurityHeaders → ErrorPage → Session → TemplateData
   → BodyParsing → CSRF → Routing → controlador
   ```

El orden es deliberado. Las cabeceras de seguridad envuelven los errores; la
página de error puede renderizar antes de la sesión; CSRF corre antes de una ruta
que cambia estado; el routing es la capa más interna.

## Las cuatro capas

| Capa | Responsabilidad | Nunca hace |
|---|---|---|
| Controlador | parsear, validar, llamar a un servicio, renderizar | SQL, reglas de negocio |
| Servicio | reglas, orquestación, transacciones | HTML |
| Repositorio | SQL de un área, sentencias preparadas | reglas de negocio |
| Support | helpers puros, reloj, URLs, validación | acceso al contenedor |

Un controlador devuelve una respuesta PSR-7. Un servicio devuelve datos o lanza.
Un repositorio devuelve filas. Las fronteras son aburridas a propósito: son lo
que hace rápido un test y local un cambio.

## Datos

`Polaris\Support\Database` es un wrapper fino de PDO. Usa sentencias preparadas
nativas con binds tipados, así que un placeholder con nombre no se puede repetir
en la misma sentencia; `select()`, `selectOne()`, `execute()`, `insert()`,
`update()` y `transaction()` son toda la API. No hay ORM. Una consulta que no
puedes leer es una consulta que no puedes indexar.

## Puntos de extensión

- **Config:** añade una clave en `config/settings.php`; los defaults del kernel
  se mezclan debajo. Los settings editables se declaran en `writable_settings`.
- **Bindings:** `config/definitions.php` mapea interfaces a tus clases. El kernel
  posee el wiring de HTTP, auth, mail y deploy; tú aportas el dominio.
- **Rutas:** `app/routes.php`. Grupos público, guest, auth y admin; la ruta
  catch-all va al final.
- **Vistas:** `resources/views` y `themes/<name>/views`. La cascada es tema, app,
  kernel; gana el primer fichero.
- **Helpers de Twig:** `config/twig.php` añade funciones después de las del
  kernel.
- **API:** declara `Operation::both(...)` en `app/Api`; la ruta REST, la
  herramienta MCP y la entrada OpenAPI se generan. Ver la [página de API](../api/).

## Los tests son el contrato

```bash
composer check
```

Lint, PHPStan nivel 6 y PHPUnit. El comportamiento nuevo lleva test; un bug fix
lleva el test que falla primero. La suite del kernel corre sin aplicación
instalada, y el test de pureza prohíbe referencias a `App\` dentro de `src/`.

## Dónde añadir una feature

Usa las recetas de `docs/RECIPES.md` para una página, un email, un tema o un
setting. Para una entidad nueva, `php bin/make.php crud` escribe el repositorio,
el grupo de API, el controlador de admin, las vistas y la migración; tú pegas las
rutas y añades las traducciones. Los ficheros generados son un punto de partida,
no una jaula.

La referencia completa está en
[`docs/ARCHITECTURE.md`](https://github.com/neo22s/polaris/blob/main/docs/ARCHITECTURE.md).
