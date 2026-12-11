import { describe, expect, it } from 'vitest'
import { normalizeCatalogQuery } from '../../server/utils/catalogQuery.ts'

describe('normalizeCatalogQuery', () => {
  it('should_drop_a_blank_q', () => {
    expect(normalizeCatalogQuery({ q: '   ' })).toEqual({ ok: true, query: {} })
  })

  it('should_trim_q', () => {
    expect(normalizeCatalogQuery({ q: '  Ciguanaba ' })).toEqual({ ok: true, query: { q: 'Ciguanaba' } })
  })

  it('should_send_wildcard_characters_in_q_as_typed', () => {
    expect(normalizeCatalogQuery({ q: '100%_' })).toEqual({ ok: true, query: { q: '100%_' } })
  })

  it('should_accept_q_of_exactly_200_characters', () => {
    const q = 'a'.repeat(200)

    expect(normalizeCatalogQuery({ q })).toEqual({ ok: true, query: { q } })
  })

  it('should_reject_q_over_200_characters_as_a_validation_failure_on_q', () => {
    const result = normalizeCatalogQuery({ q: 'a'.repeat(201) })

    expect(result).toMatchObject({
      ok: false,
      failure: { status: 422, body: { detail: [{ loc: ['query', 'q'] }] } },
    })
  })

  it('should_measure_q_after_trimming', () => {
    const q = 'a'.repeat(200)

    expect(normalizeCatalogQuery({ q: `  ${q}  ` })).toEqual({ ok: true, query: { q } })
  })

  it('should_cap_size_at_100', () => {
    expect(normalizeCatalogQuery({ size: 500 })).toEqual({ ok: true, query: { size: 100 } })
  })

  it('should_pass_the_filters_sort_and_page_through', () => {
    const input = { entity_type: 'CHARACTER', category: 'LEGEND', sort: 'name', order: 'desc', page: 2, size: 20 } as const

    expect(normalizeCatalogQuery(input)).toEqual({ ok: true, query: input })
  })

  it('should_never_set_is_active', () => {
    const result = normalizeCatalogQuery({ is_active: false } as never)

    expect(result).toEqual({ ok: true, query: {} })
  })
})
