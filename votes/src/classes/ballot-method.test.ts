import { FirstPastThePost } from '../methods/first-past-the-post'

describe('restrict', () => {
  const candidates = ['a', 'b', 'c']

  it('counts afresh when only some ballots were already complete', () => {
    const ballots = [
      { ranking: [['a'], ['b'], ['c']] },
      // Blank once only a and b run, though it would rank them tied last.
      { ranking: [['c']] },
    ]
    expect(
      new FirstPastThePost<string>({ candidates, ballots })
        .restrict(['a', 'b'])
        .scores(),
    ).toStrictEqual({ a: 1, b: 0 })
  })

  it('counts afresh when a complete ballot comes after a partial one', () => {
    const ballots = [{ ranking: [['c']] }, { ranking: [['a'], ['b'], ['c']] }]
    expect(
      new FirstPastThePost<string>({ candidates, ballots })
        .restrict(['a', 'b'])
        .scores(),
    ).toStrictEqual({ a: 1, b: 0 })
  })

  it('does not take a dropped rank for the one after it', () => {
    // Without x, this ballot ranks as many tiers as with it: [a], [b].
    const ballots = [{ ranking: [['x'], ['a']] }]
    expect(
      new FirstPastThePost<string>({ candidates: ['a', 'b'], ballots })
        .restrict(['b'])
        .scores(),
    ).toStrictEqual({ b: 0 })
  })

  it('does not take a matching rank for the whole ballot', () => {
    // Without x, this ballot ranks as many tiers as with it: [a], [b].
    const ballots = [{ ranking: [['a'], ['x']] }]
    expect(
      new FirstPastThePost<string>({ candidates: ['a', 'b'], ballots })
        .restrict(['b'])
        .scores(),
    ).toStrictEqual({ b: 0 })
  })
})
