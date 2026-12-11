# Implementation Plan: Web frontend, session 2.3 (public catalog), data layer first

**Branch**: `feat/public-catalog` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

**Input**: `specs/001-web-frontend/spec.md`. This pass covers only the data layer of roadmap session 2.3
(FR-001, FR-002 and the BFF route behind them). Catalog screens, entity detail and the axe gate are the next
pass; the axe deadline in `plan.md` (before 2.3 merges) still stands.

## Summary

Add the server side of the public catalog: a typed `listEntities` operation on the API wrapper, a pure
query normalizer, and a thin `GET /api/entities` route. Search uses the optional `q` of `GET /entities/`
(API v0.2.1), never `/entities/search`.

## Decisions taken with Carlos (2026-12-11)

| Topic | Decision | Why |
|---|---|---|
| Search endpoint | `q` on the list endpoint | `/entities/search` is deprecated, unpaginated and returns inactive entities |
| `%` and `_` in `q` (API risk 10) | **Ignore**: sent as typed | They only widen results and the value is a bound parameter. Escaping would rely on Postgres's default backslash escape, which the API does not promise, and would double-escape if the API fixes risk 10 |
| `q` over 200 characters | **Block with a plain message**, never sent | Spec scenario 4: an explanation instead of an error screen; truncating would search for something the visitor did not type |
| Where this plan lives | Extends `specs/001-web-frontend/` | 001 already covers the whole site |
| Scope of this pass | Data layer only | A reviewable PR; UI follows |
| Duplicated MOTHER_CHILD relation (API risk 20) | **No client workaround** | It is seed data; the API fixes it in its own session. Detail pages will show Ciguanaba/Cipitillo's relation twice until then |

## Behavior of the normalizer (`server/utils/catalogQuery.ts`)

- `q`: trimmed; omitted when empty after trimming; more than 200 characters is a validation failure.
- `size`: capped at 100 (API maximum). `page`, `sort`, `order`, `entity_type`, `category` pass through.
- `is_active` is never sent, so the API default (`true`) applies.

## Constitution Check

| Principle | Status |
|---|---|
| I. Test-First | Every task below has its test first, seen failing for the right reason |
| II. Security-First | `q` is validated at the boundary; errors go through `toUserFacingError`, no raw API payload reaches the page |
| III. Minimalism | One operation, one normalizer, one route; no escaping layer, no search-endpoint fallback |
| Generated client | `listEntitiesApiV1EntitiesGet` from the v0.2.1 snapshot; nothing hand-edited |

## Tasks

- [ ] T101 Test then implement `server/utils/catalogQuery.ts` (`should_drop_a_blank_q`, `should_trim_q`, `should_reject_q_over_200_characters`, `should_accept_q_of_exactly_200_characters`, `should_cap_size_at_100`, `should_never_set_is_active`)
- [ ] T102 Test then add `ApiClient.listEntities` (fake fetch asserts `q` and the filters reach `/api/v1/entities/`, and that `/entities/search` is never called; failures map through the existing wrapper)
- [ ] T103 Test then add `server/api/entities.get.ts` (valid query returns the paginated body; over-200 `q` returns the `validation` user-facing error without calling the API; API 422 and network failure map through the single error layer)
- [ ] T104 Run lint, typecheck, tests and the client-drift check; one commit per task, conventional commits
