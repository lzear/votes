import { abcde, balinski } from '../../test/test-utils'
import { matrixFromBallots } from '../../utils'
import { MinimaxTD } from '../minimax-td'
import { Minimax } from '.'

describe(Minimax, () => {
  it('scores', () => {
    const election = new Minimax(matrixFromBallots(balinski, abcde))
    expect(election.scores()).toStrictEqual({
      a: -34,
      b: -2,
      c: 2,
      d: -58,
      e: -40,
    })
  })

  it('scores with each strength', () => {
    const election1 = new Minimax({
      ...matrixFromBallots(balinski, abcde),
      strength: 'winning-votes',
    })
    expect(election1.scores()).toStrictEqual({
      a: -67,
      b: -51,
      c: -0,
      d: -79,
      e: -70,
    })
    const election2 = new Minimax({
      ...matrixFromBallots(balinski, abcde),
      strength: 'margins',
    })
    expect(election2.scores()).toStrictEqual({
      a: -34,
      b: -2,
      c: 2,
      d: -58,
      e: -40,
    })
    const election3 = new Minimax({
      ...matrixFromBallots(balinski, abcde),
      strength: 'pairwise-opposition',
    })
    expect(election3.scores()).toStrictEqual({
      a: -67,
      b: -51,
      c: -49,
      d: -79,
      e: -70,
    })
  })

  it('ranks', () => {
    const election = new Minimax(matrixFromBallots(balinski, abcde))
    expect(election.ranking()).toStrictEqual([
      ['c'],
      ['b'],
      ['a'],
      ['e'],
      ['d'],
    ])
  })

  it('ranks the same for every strength with Balinski', () => {
    const election1 = new Minimax({
      ...matrixFromBallots(balinski, abcde),
      strength: 'winning-votes',
    })
    expect(election1.ranking()).toStrictEqual([
      ['c'],
      ['b'],
      ['a'],
      ['e'],
      ['d'],
    ])
    const election2 = new Minimax({
      ...matrixFromBallots(balinski, abcde),
      strength: 'margins',
    })
    expect(election2.ranking()).toStrictEqual([
      ['c'],
      ['b'],
      ['a'],
      ['e'],
      ['d'],
    ])
    const election3 = new Minimax({
      ...matrixFromBallots(balinski, abcde),
      strength: 'pairwise-opposition',
    })
    expect(election3.ranking()).toStrictEqual([
      ['c'],
      ['b'],
      ['a'],
      ['e'],
      ['d'],
    ])
  })

  it('has candidates', () => {
    const election = new Minimax(matrixFromBallots(balinski, abcde))
    expect(election.candidates).toStrictEqual(abcde)
  })

  it('makes matrix', () => {
    const election = new Minimax(matrixFromBallots(balinski, abcde))
    expect(election.matrix).toStrictEqual({
      array: [
        [0, 33, 33, 33, 36],
        [67, 0, 49, 79, 52],
        [67, 51, 0, 66, 60],
        [67, 21, 34, 0, 70],
        [64, 48, 40, 30, 0],
      ],
      candidates: ['a', 'b', 'c', 'd', 'e'],
    })
    expect(election.matrix).toStrictEqual(election.matrix)
  })

  it('scores a candidate tied with everyone by its ties', () => {
    // a ties both; b beats c.
    const matrix = {
      candidates: ['a', 'b', 'c'],
      array: [
        [0, 1, 1],
        [1, 0, 2],
        [1, 0, 0],
      ],
    }
    const minimax = new Minimax({ ...matrix, excludeTies: true })
    expect(minimax.scores()).toStrictEqual({ a: -0, b: 2, c: -2 })
    expect(minimax.ranking()).toStrictEqual([['b'], ['a'], ['c']])
  })

  it('ties candidates with only excluded ties', () => {
    const matrix = {
      candidates: ['a', 'b'],
      array: [
        [0, 1],
        [1, 0],
      ],
    }
    expect(
      new Minimax({ ...matrix, excludeTies: true }).ranking(),
    ).toStrictEqual([['a', 'b']])
  })

  it('keeps its options on restrict', () => {
    for (const Ctor of [Minimax, MinimaxTD]) {
      const restricted = new Ctor({
        ...matrixFromBallots(balinski, abcde),
        strength: 'winning-votes',
        excludeTies: true,
      }).restrict(['a', 'b', 'c'])
      expect(restricted).toBeInstanceOf(Ctor)
      expect(restricted).toMatchObject({
        strength: 'winning-votes',
        excludeTies: true,
      })
    }
  })

  it('names each worst defeat, opponents tied for it', () => {
    const ballots = [
      { ranking: [['b'], ['c'], ['a']], weight: 1 },
      { ranking: [['c'], ['b'], ['a']], weight: 1 },
    ]
    const minimax = new Minimax(matrixFromBallots(ballots, ['a', 'b', 'c']))
    expect(minimax.worstDefeats()).toStrictEqual({
      a: { opponents: ['b', 'c'], defeat: 2 },
      b: { opponents: ['c'], defeat: 0 },
      c: { opponents: ['b'], defeat: 0 },
    })
    expect(minimax.scores()).toStrictEqual({ a: -2, b: -0, c: -0 })
  })
})
