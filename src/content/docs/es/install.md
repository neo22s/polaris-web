---
title: "Instalar Polaris"
description: "Instala el skill del agente, arranca el starter y crea la primera web con Polaris."
lang: es
slug: install
section: start
order: 1
---

Polaris es un starter kit para PHP 8.1+. Necesitas tres cosas: cualquier
hosting con PHP 8.1+, MySQL y FTP (sin SSH; basta un plan compartido de 5 €), un
dominio (opcional para empezar) y un agente de IA que pueda leer ficheros:
OpenCode, Claude Code, Cursor o similar.

Polaris no es solo para webs. La misma base sirve para paneles, portales de
clientes, herramientas internas y SaaS: cualquier cosa con formularios, usuarios
y datos.

No necesitas escribir PHP. Sí necesitas saber describir la app y responder a las
preguntas del agente. El agente sigue los estándares de un equipo senior —código
limpio, DRY, tests y documentación— y `composer check` lo mantiene honesto.

## El camino rápido: instala el skill

El skill le da al agente la instalación, las convenciones y el deploy en un
comando:

```bash
npx skills add neo22s/polaris -g
```

Después pídele al agente que construya la app. Sigue `AGENTS.md`, enseña un plan
antes de escribir código, pasa `composer check` después de cada bloque y te dice
cómo desplegar. La [página del skill](../skill/) explica qué hace y cómo
funciona el handoff a Hallmark.

## El camino manual: el starter

¿Sin skill? Usa el prompt del README o arranca el starter tú mismo:

```bash
git clone https://github.com/neo22s/polaris.git
cd polaris/starter
composer install
cp .env.example .env
ln -s .. kernel
```

Edita `.env` con la base de datos y la URL del sitio. Crea la base de datos y
aplica el esquema:

```bash
php bin/migrate.php
```

Abre `/setup` en el navegador. Crea el primer admin y te imprime un magic link de
un solo uso; la ruta de setup desaparece en cuanto existe una cuenta.

## Qué trae el starter

- Login con magic links, roles e impersonation.
- Un área de admin, un dashboard y páginas de error.
- Una API JSON y un servidor MCP desde las mismas definiciones de operación.
- Ficheros de idioma en inglés y español, con selector de locale.
- `AGENTS.md`, el prompt de IA y los tests que definen "hecho".

## La primera comprobación

```bash
composer check
```

Es lint de sintaxis, PHPStan nivel 6 y PHPUnit. Es la única puerta: si está en
rojo, el cambio no está hecho.

## Dónde vive el código

```
kernel/   el framework: solo lectura, se reemplaza al actualizar
app/      tu producto: rutas, controladores, servicios, repositorios
resources/ vistas y traducciones
database/ migraciones
```

Nunca edites `kernel/`. Usa un punto de extensión, un valor de configuración o
una plantilla copiada. La [página de arquitectura](../architecture/)
explica la frontera y el ciclo de petición.

## Siguiente

- [Instalar como skill de agente](../skill/)
- [Entender la arquitectura](../architecture/)
- [Llamar a la API](../api/)
- [Desplegar en un hosting compartido](../deploy/)
