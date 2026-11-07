import { Nanson } from '.'

describe(Nanson, () => {
  it('eliminates a candidate exactly at the average', () => {
    const [round] = new Nanson({
      candidates: ['a', 'b', 'c'],
      ballots: [
        { ranking: [['a'], ['c'], ['b']], weight: 2 },
        { ranking: [['b'], ['a'], ['c']], weight: 2 },
        { ranking: [['c'], ['b'], ['a']] },
      ],
    }).rounds()
    expect(round).toMatchObject({
      scores: { a: 11, b: 10, c: 9 },
      info: { average: 10 },
      qualified: ['a'],
      eliminated: ['b', 'c'],
    })
  })
})
