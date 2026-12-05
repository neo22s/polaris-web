---
title: "API y MCP"
description: "Autenticación, endpoints, esquemas, paginación, errores y la superficie JSON-RPC: todo lo necesario para integrarte con Polaris."
lang: es
slug: api
section: learn
order: 4
---

Polaris describe cada operación **una vez**. Esa declaración se convierte a la vez
en un endpoint REST, una herramienta MCP y una entrada OpenAPI. No hay un segundo
esquema ni una herramienta escrita a mano que pueda desincronizarse.

```
app/Api/UserApi.php
        │
        └── Operation::both('list', 'List active accounts.', 'GET', '/api/v1/users', schema, handler)
                 │
                 ├── REST        GET /api/v1/users
                 ├── MCP         users.list
                 └── OpenAPI     /api/v1/openapi.json
```

El starter trae dos ejemplos de solo lectura, `users.list` y `users.get`, para que
la API no esté vacía en la primera ejecución. Sustitúyelos por tus grupos.

## URLs base y autenticación

| Superficie | URL | Cabecera | Método |
|---|---|---|---|
| REST | `https://tu-sitio.example/api/v1` | `X-API-KEY` | el declarado |
| MCP | `https://tu-sitio.example/api/mcp` | `X-MCP-API-KEY` | solo `POST` |

Las claves viven en el entorno, nunca en la base de datos. Una clave REST no
puede llegar a la superficie MCP: son settings distintos (`API_KEY` y
`MCP_API_KEY`), cabeceras distintas y modos de middleware distintos.

- **Longitud mínima.** Una clave de menos de 32 caracteres se trata como no
  configurada: `503 API is not enabled`.
- **Deshabilitada.** `API_ENABLED=false` o `MCP_ENABLED=false` devuelve el mismo
  `503`. Una superficie deshabilitada no parsea la petición.
- **Clave incorrecta.** `401` con `{"error":{"status":401,"message":"Invalid API key"}}`
  y `WWW-Authenticate: ApiKey` en REST. MCP conserva su envelope JSON-RPC.
- **Rate limit.** REST: 120 peticiones por 60 segundos por clave e IP; MCP: 60
  por 60. Al superarlo, `429 Too many requests`.
- **Timing.** Las claves se comparan con `hash_equals`, no con `===`.

## Las operaciones del starter

### `users.list`

`GET /api/v1/users`

| Argumento | Tipo | Default | Notas |
|---|---|---|---|
| `limit` | integer | 50 | 1 a 200; se recorta |
| `offset` | integer | 0 | filas a saltar |

```bash
curl "https://tu-sitio.example/api/v1/users?limit=2" \
  -H "X-API-KEY: $API_KEY"
```

```json
{
  "users": [
    {"id": 7, "email": "jane@example.com", "role": "member", "handle": "jane", "status": "active"},
    {"id": 8, "email": "sam@example.com", "role": "member", "handle": "sam", "status": "active"}
  ],
  "pagination": {
    "limit": 2,
    "offset": 0,
    "has_more": true,
    "next_offset": 2
  }
}
```

El handler quita en un solo sitio las columnas que un cliente nunca debe recibir
(`password`, hashes de tokens), así que todas las superficies heredan el arreglo.

### `users.get`

`GET /api/v1/users/{id}`

| Argumento | Tipo | Requerido | Notas |
|---|---|---|---|
| `id` | integer | sí | placeholder de ruta |

```json
{"user": {"id": 7, "email": "jane@example.com", "role": "member", "handle": "jane", "status": "active"}}
```

El starter lanza `User not found` como `InvalidArgumentException`; el router REST
lo convierte en `400`. Un sitio que necesite otro código mapea su propia excepción
de dominio en el router, o deja la operación de solo lectura y usa una página.

## Paginación

Declara `Pagination::schema()` y usa `Pagination::fromArgs()` y `apply()` en el
handler:

```php
static function (array $args) use ($repository): array {
    $pagination = Pagination::fromArgs($args);
    $rows = $repository->page($pagination->offset, $pagination->fetchLimit());
    $page = $pagination->apply($rows);

    return ['users' => $page['rows'], 'pagination' => $page['pagination']];
}
```

- `limit` se recorta a **200**. Pedir 100 000 filas devuelve el máximo, no un
  timeout.
- La consulta pide una fila más que la página. Si la fila extra existe,
  `has_more` es true. No hay `COUNT(*)` en cada petición.
- El offset no ve filas insertadas entre peticiones. Un cliente que necesite un
  recorrido estable usa el id que vio por última vez.
- `next_offset` es `null` en la última página.

## Errores

Los errores REST usan un solo envelope:

```json
{"error": {"status": 400, "message": "Unknown argument(s) for users.list: foo"}}
```

| Código | Cuándo |
|---|---|
| `400` | falta un argumento requerido, argumento no declarado, `InvalidArgumentException` de dominio |
| `401` | clave ausente o incorrecta |
| `429` | rate limit |
| `500` | error no capturado del handler; la respuesta dice `Internal error` |
| `503` | API/MCP deshabilitada, o clave de menos de 32 caracteres |

Los errores MCP conservan JSON-RPC:

```json
{"jsonrpc": "2.0", "id": 1, "error": {"code": -32602, "message": "Unknown argument(s) for users.list: foo"}}
```

| Código | Significado |
|---|---|
| `-32700` | parse error |
| `-32600` | invalid request |
| `-32601` | method not found |
| `-32602` | invalid params / argumento desconocido |
| `-32603` | error interno |
| `-32000` | superficie deshabilitada |
| `-32001` | clave inválida |
| `-32002` | demasiadas peticiones |
| `-32003` | método no permitido (MCP exige POST) |

## MCP

El endpoint MCP es JSON-RPC 2.0 en `POST /api/mcp` con `X-MCP-API-KEY`.
Soporta:

- `initialize`: versión de protocolo `2024-11-05`, capability de tools, info del
  servidor.
- `ping`: resultado vacío.
- `tools/list`: las herramientas cualificadas y su JSON Schema.
- `tools/call`: `{name, arguments}`; el resultado es un bloque de contenido de
  texto.

```json
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}
```

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2024-11-05",
    "capabilities": {"tools": {}},
    "serverInfo": {"name": "My site MCP", "version": "0.2.6"}
  }
}
```

`tools/list` devuelve `users.list` y `users.get` en el starter, cada uno con las
mismas propiedades que la operación REST:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "tools": [
      {
        "name": "users.list",
        "description": "List active accounts.",
        "inputSchema": {
          "type": "object",
          "properties": {
            "limit": {"type": "integer", "minimum": 1, "maximum": 200, "default": 50},
            "offset": {"type": "integer", "minimum": 0, "default": 0}
          },
          "required": []
        }
      }
    ]
  }
}
```

`tools/call` envuelve el resultado JSON en un bloque de texto:

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [{"type": "text", "text": "{\"users\":[],\"pagination\":{\"limit\":50,\"offset\":0,\"has_more\":false,\"next_offset\":null}}"}],
    "isError": false
  }
}
```

## OpenAPI y la documentación legible

- `/api/v1/openapi.json`: OpenAPI 3.1, generado desde el registro en cada
  petición, así que no puede quedar obsoleto.
- `/api/v1/docs`: una tabla legible de los mismos datos, sin CDN y sin build.

Los dos listan todas las operaciones, así que están **detrás de la misma clave
API** y deshabilitados salvo que el sitio ponga `API_DOCS=true`. Cuando están
deshabilitados, devuelven `404`.

## Declarar una operación

```php
final class UserApi
{
    public static function group(UserRepository $users): ApiGroup
    {
        return new ApiGroup('users', [
            Operation::both(
                'list',
                'List active accounts.',
                'GET',
                '/api/v1/users',
                Pagination::schema(),
                [],
                static fn (array $args): array => ['users' => $users->page($args)],
            ),
        ]);
    }
}
```

Registra el grupo una vez en `app/Api/Groups.php`:

```php
return new Registry([
    UserApi::group($container->get(UserRepository::class)),
]);
```

`RestRouter::mount($app, $registry, '/api/v1', [ApiKeyMiddleware::class])` construye
las rutas. El nombre del grupo cualifica la herramienta MCP: `users.list`, no
`list`, para que dos grupos puedan tener un `list` cada uno.

### Reglas de argumentos

Las mismas reglas valen para las dos superficies porque hay una sola
implementación:

- Los placeholders de ruta (`{id}`) vienen de la ruta.
- **GET** lee el resto de la query string y lo castea al tipo del esquema.
  `?limit=10` llega al handler como `10`, no como `"10"`.
- **POST/PUT/PATCH** leen el body parseado, así que JSON y form funcionan.
- Los argumentos no declarados se rechazan: `400` en REST, `-32602` en MCP. Un
  argumento que nadie declaró es un bug del cliente; ignorarlo lo esconde hasta
  producción.
- Un argumento requerido que falta se rechaza antes de ejecutar el handler.
- El handler recibe un array plano. Sin DTO, sin anotaciones, sin reflexión.

## Qué queda fuera

Un handler es lógica de negocio más una llamada a un servicio. Si un endpoint
necesita un redirect, una descarga, una página HTML o un código de estado
distinto, es una página, no una operación de API, y va en un controlador. Mantener
esa línea nítida es lo que evita que la "API" se convierta en una segunda web.

## Añadir una operación: checklist

1. Añade un `Operation::both(...)` al grupo, con su JSON Schema.
2. Escribe el handler como closure sobre un servicio o repositorio.
3. Añade un test que la llame por **las dos** superficies y compare el payload.
4. Pasa `composer check`.

Si te tienta escribir una herramienta MCP a mano, no: se desincroniza.

## Scaffolding

```bash
php bin/make.php crud Invoice --fields="number:string!,client:belongs_to(clients),total:decimal,status:enum(draft|sent|paid)"
```

Escribe el repositorio, el grupo de API (cinco operaciones, REST + MCP), el
controlador de admin, dos plantillas y una migración idempotente. `--diff` imprime
sin escribir; `--force` sobrescribe; se niega a escribir dentro de `kernel/`.

La referencia completa está en
[`docs/API.md`](https://github.com/neo22s/polaris/blob/main/docs/API.md).
