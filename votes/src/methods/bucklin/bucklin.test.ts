import { Bucklin } from '.'

describe(Bucklin, () => {
  it('does not take exactly half the votes for a majority', () => {
    const bucklin = new Bucklin({
      candidates: ['a', 'b', 'c'],
      ballots: [
        { ranking: [['a'], ['c'], ['b']], weight: 2 },
        { ranking: [['b'], ['a'], ['c']] },
        { ranking: [['c'], ['a'], ['b']] },
      ],
    })
    expect(bucklin.counts()).toStrictEqual([
      { a: 2, b: 1, c: 1 },
      { a: 4, b: 1, c: 3 },
    ])
  })
})
