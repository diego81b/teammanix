import { describe, expect, it } from 'vitest'
import { clubNameValid } from '../../app/utils/club'

describe('clubNameValid', () => {
  it.each(['ab', 'a'.repeat(200), '  ab  ', ` ${'a'.repeat(200)} `])('accepts %j', (name) => {
    expect(clubNameValid(name)).toBe(true)
  })

  it.each(['', 'a', '   ', ' a ', 'a'.repeat(201)])('rejects %j', (name) => {
    expect(clubNameValid(name)).toBe(false)
  })
})
