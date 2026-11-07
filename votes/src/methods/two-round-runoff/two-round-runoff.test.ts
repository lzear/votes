import { firstRun } from '../../test/test-utils'
import { Borda } from '../borda'
import { TwoRoundRunoff } from '.'

describe(TwoRoundRunoff, () => {
  it('skips empty votes', () => {
    expect(
      new TwoRoundRunoff({
        candidates: ['a'],
        ballots: [{ weight: 1, ranking: [] }],
      }).ranking(),
    ).toStrictEqual([['a']])
  })

  it('does not solve absolute ties', () => {
    expect(
      new TwoRoundRunoff({
        candidates: ['a', 'b', 'c'],
        ballots: [{ weight: 1, ranking: [['a', 'b', 'c']] }],
      }).ranking(),
    ).toStrictEqual([['a', 'b', 'c']])
  })

  it('breaks a tie for the second qualifying spot', () => {
    // Firsts: a=5, b=3, c=3 — b and c tied for the 2nd runoff spot.
    const { ranking, rounds } = firstRun({
      candidates: ['a', 'b', 'c', 'd'],
      ballots: [
        { ranking: [['a'], ['b'], ['c'], ['d']], weight: 5 },
        { ranking: [['b'], ['c'], ['a'], ['d']], weight: 3 },
        { ranking: [['c'], ['b'], ['a'], ['d']], weight: 3 },
      ],
      methods: [TwoRoundRunoff, Borda],
    })

    // Borda on the restricted {b, c} ballots promotes b.
    expect(rounds[0]?.qualified).toStrictEqual(['a', 'b'])
    expect(rounds[0]?.tieBreakSteps?.[0]?.name).toBe('Borda')
    // Runoff: c-voters transfer to b — b overtakes a 6 to 5.
    expect(ranking).toStrictEqual([['b'], ['a'], ['c', 'd']])
  })

  it('sends everyone tied at the cut to the runoff', () => {
    // a, b and c tie for first; d trails and must stay below them.
    const ballots = [
      { ranking: [['a']], weight: 3 },
      { ranking: [['b']], weight: 3 },
      { ranking: [['c']], weight: 3 },
      { ranking: [['d']], weight: 1 },
    ]
    const trr = new TwoRoundRunoff<string>({
      candidates: ['a', 'b', 'c', 'd'],
      ballots,
    })
    expect(trr.rounds()[0]?.qualified).toStrictEqual(['a', 'b', 'c'])
    expect(trr.ranking()).toStrictEqual([['a', 'b', 'c'], ['d']])
  })

  it('narrows a wide tie at the cut down to two finalists', () => {
    const ballots = [
      { ranking: [['a'], ['b'], ['c'], ['d']], weight: 2 },
      { ranking: [['b'], ['a'], ['c'], ['d']], weight: 2 },
      { ranking: [['c'], ['a'], ['b'], ['d']], weight: 2 },
      { ranking: [['d'], ['a'], ['b'], ['c']], weight: 2 },
    ]
    const { rounds } = firstRun<string>({
      candidates: ['a', 'b', 'c', 'd'],
      ballots,
      methods: [TwoRoundRunoff, Borda],
    })
    expect(rounds[0]?.qualified).toStrictEqual(['a', 'b'])
  })

  it('keeps who a tiebreaker sends through while the rest stay tied', () => {
    // a, b and c tie on first choices. Borda puts a first and ties b and c,
    // so a meets b or c in the runoff, and beats both.
    const { ranking, rounds } = firstRun<string>({
      candidates: ['a', 'b', 'c'],
      ballots: [
        { ranking: [['a'], ['b'], ['c']] },
        { ranking: [['a'], ['c'], ['b']] },
        { ranking: [['b'], ['a'], ['c']], weight: 2 },
        { ranking: [['c'], ['a'], ['b']], weight: 2 },
      ],
      methods: [TwoRoundRunoff, Borda],
    })
    expect(rounds[0]?.qualified).toStrictEqual(['a', 'b', 'c'])
    expect(ranking).toStrictEqual([['a'], ['b', 'c']])
  })

  it('eliminates everyone on out-of-range round index (safety fallback)', () => {
    class Exposed<C extends string> extends TwoRoundRunoff<C> {
      public roundAt(candidates: C[], index: number) {
        return this.round(candidates, index)
      }
    }
    const exposed = new Exposed({
      candidates: ['a', 'b'],
      ballots: [{ ranking: [['a'], ['b']], weight: 1 }],
    })
    expect(exposed.roundAt(['a', 'b'], 2)).toStrictEqual({
      qualified: [],
      eliminated: ['a', 'b'],
      scores: { a: 0, b: 0 },
    })
  })
})
