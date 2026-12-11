import type { ListEntitiesApiV1EntitiesGetData } from '../../app/api-client'
import type { ApiFailure } from './errors.ts'

const Q_MAX_LENGTH = 200
const SIZE_MAX = 100

// is_active is left out on purpose: the API default (active only) is what the public catalog shows.
export type CatalogQuery = Omit<NonNullable<ListEntitiesApiV1EntitiesGetData['query']>, 'is_active'>

export type CatalogQueryResult = { ok: true, query: CatalogQuery } | { ok: false, failure: ApiFailure }

// Same shape the API uses for a 422, so the single error layer reports it next to the search field.
const qTooLong: ApiFailure = {
  status: 422,
  body: { detail: [{ loc: ['query', 'q'], msg: `Use ${Q_MAX_LENGTH} characters or fewer.` }] },
}

/**
 * Turns what the browser sent into what the API list accepts.
 * `%` and `_` in q are sent as typed: they only widen results (API roadmap risk 10, decision in plan-2.3.md).
 */
export function normalizeCatalogQuery(input: CatalogQuery): CatalogQueryResult {
  const { entity_type, category, sort, order, page, size, q } = input
  const term = q?.trim()

  if (term !== undefined && term.length > Q_MAX_LENGTH) return { ok: false, failure: qTooLong }

  const query: CatalogQuery = { entity_type, category, sort, order, page, size: size === undefined ? undefined : Math.min(size, SIZE_MAX), q: term || undefined }

  // Drop unset keys so the API never receives an empty parameter.
  return { ok: true, query: Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined)) }
}
