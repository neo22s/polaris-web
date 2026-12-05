---
title: "API and MCP"
description: "Authentication, endpoints, schemas, pagination, errors and the JSON-RPC surface: everything needed to integrate with Polaris."
lang: en
slug: api
section: learn
order: 4
---

Polaris describes each operation **once**. That declaration becomes a REST
endpoint, an MCP tool and an OpenAPI entry at the same time. There is no second
schema and no hand-written tool to drift.

```
app/Api/UserApi.php
        │
        └── Operation::both('list', 'List active accounts.', 'GET', '/api/v1/users', schema, handler)
                 │
                 ├── REST        GET /api/v1/users
                 ├── MCP         users.list
                 └── OpenAPI     /api/v1/openapi.json
```

The starter ships two read-only examples, `users.list` and `users.get`, so the
API is not empty on first run. Replace them with your own groups.

## Base URLs and authentication

| Surface | URL | Header | Method |
|---|---|---|---|
| REST | `https://your-site.example/api/v1` | `X-API-KEY` | any declared method |
| MCP | `https://your-site.example/api/mcp` | `X-MCP-API-KEY` | `POST` only |

Keys live in the environment, never in the database. A REST key cannot reach the
MCP surface: the two surfaces use different settings (`API_KEY` and
`MCP_API_KEY`), different headers and different middleware modes.

- **Minimum length.** A key shorter than 32 characters is treated as not
  configured: `503 API is not enabled`.
- **Disabled.** `API_ENABLED=false` or `MCP_ENABLED=false` returns the same
  `503`. A disabled surface does not parse the request.
- **Wrong key.** `401` with `{"error":{"status":401,"message":"Invalid API key"}}`
  and `WWW-Authenticate: ApiKey` for REST. MCP keeps its JSON-RPC envelope.
- **Rate limit.** REST defaults to 120 requests per 60 seconds per key and IP;
  MCP to 60 per 60. Exceeding it returns `429 Too many requests`.
- **Timing.** Keys are compared with `hash_equals`, not `===`.

## The starter operations

### `users.list`

`GET /api/v1/users`

| Argument | Type | Default | Notes |
|---|---|---|---|
| `limit` | integer | 50 | 1 to 200; clamped |
| `offset` | integer | 0 | rows to skip |

```bash
curl "https://your-site.example/api/v1/users?limit=2" \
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

The handler strips columns a client must never receive (`password`, token
hashes) in one place, so every surface inherits the fix.

### `users.get`

`GET /api/v1/users/{id}`

| Argument | Type | Required | Notes |
|---|---|---|---|
| `id` | integer | yes | path placeholder |

```json
{"user": {"id": 7, "email": "jane@example.com", "role": "member", "handle": "jane", "status": "active"}}
```

The starter throws `User not found` as an `InvalidArgumentException`; the REST
router maps that to `400`. A site that needs a different status code maps its own
domain exception in the router, or keeps the operation read-only and uses a page.

## Pagination

Declare `Pagination::schema()` and use `Pagination::fromArgs()` and `apply()` in
the handler:

```php
static function (array $args) use ($repository): array {
    $pagination = Pagination::fromArgs($args);
    $rows = $repository->page($pagination->offset, $pagination->fetchLimit());
    $page = $pagination->apply($rows);

    return ['users' => $page['rows'], 'pagination' => $page['pagination']];
}
```

- `limit` is clamped to **200**. Asking for 100 000 rows returns the maximum, not
  a timeout.
- The query asks for one row more than the page. If the extra row exists,
  `has_more` is true. There is no `COUNT(*)` on every request.
- Offset paging cannot see rows inserted between requests. A client that needs a
  stable walk uses the id it last saw.
- `next_offset` is `null` on the last page.

## Errors

REST errors use one envelope:

```json
{"error": {"status": 400, "message": "Unknown argument(s) for users.list: foo"}}
```

| Status | When |
|---|---|
| `400` | missing required argument, undeclared argument, domain `InvalidArgumentException` |
| `401` | missing or wrong API key |
| `429` | rate limit |
| `500` | uncaught handler error; the response says `Internal error` |
| `503` | API/MCP disabled, or key shorter than 32 characters |

MCP errors keep JSON-RPC:

```json
{"jsonrpc": "2.0", "id": 1, "error": {"code": -32602, "message": "Unknown argument(s) for users.list: foo"}}
```

| Code | Meaning |
|---|---|
| `-32700` | parse error |
| `-32600` | invalid request |
| `-32601` | method not found |
| `-32602` | invalid params / unknown argument |
| `-32603` | internal error |
| `-32000` | surface disabled |
| `-32001` | invalid key |
| `-32002` | too many requests |
| `-32003` | method not allowed (MCP requires POST) |

## MCP

The MCP endpoint is JSON-RPC 2.0 at `POST /api/mcp` with
`X-MCP-API-KEY`. It supports:

- `initialize`: protocol version `2024-11-05`, tools capability, server info.
- `ping`: an empty result.
- `tools/list`: the qualified tools and their JSON Schema.
- `tools/call`: `{name, arguments}`; the result is a text content block.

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

`tools/list` returns `users.list` and `users.get` on the starter, each with the
same properties as the REST operation:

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

`tools/call` wraps the JSON result in a text block:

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

## OpenAPI and the readable docs

- `/api/v1/openapi.json`: OpenAPI 3.1, generated from the registry on every
  request, so it cannot be stale.
- `/api/v1/docs`: a readable table of the same data, no CDN and no build step.

Both list every operation, so they are **behind the same API key** and disabled
unless the site sets `API_DOCS=true`. When disabled, both return `404`.

## Declaring an operation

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

Register the group once in `app/Api/Groups.php`:

```php
return new Registry([
    UserApi::group($container->get(UserRepository::class)),
]);
```

`RestRouter::mount($app, $registry, '/api/v1', [ApiKeyMiddleware::class])` builds
the routes. The group name qualifies the MCP tool: `users.list`, not `list`, so
two groups can both have a `list` operation.

### Argument rules

The same rules apply to both surfaces because there is one implementation:

- Path placeholders (`{id}`) come from the route.
- **GET** reads the rest from the query string and casts it to the schema type.
  `?limit=10` reaches the handler as `10`, not `"10"`.
- **POST/PUT/PATCH** read the parsed body, so JSON and form posts both work.
- Undeclared arguments are rejected: `400` for REST, `-32602` for MCP. An
  argument nobody declared is a caller bug; ignoring it hides the bug until
  production.
- A missing required argument is rejected before the handler runs.
- The handler receives a plain array. No DTO, no annotations, no reflection.

## What stays out

A handler is business logic plus a call to a service. If an endpoint needs a
redirect, a file download, an HTML page or a different status code, it is a page,
not an API operation, and it belongs in a controller. Keeping that line sharp is
what stops the "API" from becoming a second web app.

## Add an operation: the checklist

1. Add an `Operation::both(...)` to the group, with its JSON Schema.
2. Write the handler as a closure over a service or repository.
3. Add a test that calls it through **both** surfaces and compares the payload.
4. Run `composer check`.

If you are tempted to write an MCP tool by hand, don't: it will drift.

## Scaffolding

```bash
php bin/make.php crud Invoice --fields="number:string!,client:belongs_to(clients),total:decimal,status:enum(draft|sent|paid)"
```

It writes the repository, the API group (five operations, REST + MCP), the admin
controller, two templates and an idempotent migration. `--diff` prints without
writing; `--force` overwrites; it refuses to write inside `kernel/`.

The full reference is in
[`docs/API.md`](https://github.com/neo22s/polaris/blob/main/docs/API.md).
