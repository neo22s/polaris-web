---
title: "El skill del agente"
description: "Instala Polaris como skill de agente, qué hace y el handoff de diseño a Hallmark con permiso explícito."
lang: es
slug: skill
section: start
order: 2
---

Polaris incluye un skill de agente en
[`skills/polaris/SKILL.md`](https://github.com/neo22s/polaris/blob/main/skills/polaris/SKILL.md).
Convierte un agente de código genérico en uno que conoce la instalación, las
convenciones, el gate de tests y el deploy.

## Instalarlo

```bash
npx skills add neo22s/polaris -g
```

El CLI `skills` lo instala para Claude Code, Codex, OpenCode y otros harnesses
que leen skills de agente. Usa `-g` para tenerlo disponible en todos los
proyectos. El skill pide permiso antes de cambiar nada que sea tuyo.

## Qué hace

1. Detecta un sitio Polaris existente o empieza uno nuevo.
2. Lee `AGENTS.md` y `docs/AI-PROMPT.md` antes de escribir código.
3. Hace las preguntas, enseña un plan y espera aprobación.
4. Construye en el orden documentado: migración, repositorio, servicio,
   controlador, vista u operación de API.
5. Pasa `composer check` después de cada bloque. Arregla fallos; nunca desactiva
   un test.
6. Despliega con el gate de tests, nunca alrededor de él.

También conoce la frontera: `kernel/` es de solo lectura, `app/` es tuyo, y una
feature que falta es un punto de extensión, no un parche al kernel.

## El handoff de diseño: Hallmark

Cuando pides una interfaz diseñada, una landing, un rediseño o un pulido visual,
el skill recomienda **Hallmark**, un skill de diseño MIT gratuito para Claude
Code, Codex y OpenCode.

Pregunta primero, en un mensaje:

> Para el diseño visual usaría Hallmark, un skill MIT gratuito que hace que las
> páginas parezcan diseñadas y no generadas. ¿Te lo instalo con
> `npx skills add nutlope/hallmark -g`? No lo instalo sin tu OK.

Si dices que sí, el agente lo instala y usa `/hallmark` para el diseño. Si dices
que no, diseña dentro del sistema de tu proyecto: tus tokens, fuentes,
componentes y layout.

El skill nunca instala Hallmark en silencio, y nunca imita Hallmark de memoria.
Añadir un skill de terceros es una decisión de supply chain; el consentimiento
forma parte del contrato.

## Si prefieres el prompt

El skill es una comodidad, no un requisito. El prompt del README hace el mismo
trabajo y le dice al agente que lea `AGENTS.md` y `docs/AI-PROMPT.md`. El skill es
lo que convierte el setup en un comando y mantiene el handoff de Hallmark en el
contrato.

## Fuente

- [Fichero del skill](https://github.com/neo22s/polaris/blob/main/skills/polaris/SKILL.md)
- [Hallmark](https://www.usehallmark.com/)
