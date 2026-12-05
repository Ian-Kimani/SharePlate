# API conventions

## Base path

Versioned business endpoints use `/api/v1`. Operational health checks remain available at
`/health` and `/health/ready`. Interactive Swagger UI is available at `/docs` in the API
process; the generated OpenAPI document is the source of truth for the HTTP contract.

## Validation

Global NestJS validation uses class-validator/class-transformer with:

- `whitelist: true` to remove properties not declared by the DTO.
- `forbidNonWhitelisted: true` to reject unexpected properties.
- `transform: true` to convert supported query/body values into DTO types.

Pagination DTOs must use bounded values: page starts at 1 and page size is between 1 and 100.
Feature DTOs should declare explicit constraints and must not trust user IDs or roles from input.

## Error response

Errors use a stable JSON shape:

```json
{
  "statusCode": 400,
  "error": "BAD_REQUEST",
  "message": "Request validation failed",
  "details": ["email must be an email"],
  "path": "/api/v1/example",
  "requestId": "request-id"
}
```

The `details` array is included for validation errors. Common error codes include
`BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`,
`TOO_MANY_REQUESTS`, and `INTERNAL_SERVER_ERROR`. Unexpected exceptions always return a generic
message; stack traces, SQL text, and secrets are never returned.

Every response should preserve the `x-request-id` header added by request middleware. Error
responses include the same request ID for support/debug correlation.
