import * as V from '.'
import {
  ballots as burlington,
  candidates as burlingtonCandidates,
} from './test/burlington-2009'

// Published results: worked examples from Wikipedia and real elections.

type Ranking = readonly (readonly string[])[]
const top = (ranking: Ranking) =>
  (ranking[0] ?? []).toSorted((a, b) => a.localeCompare(b)).join('=')
// The largest distance between a round's scores and the published ones.
const maxGap = (scores: Record<string, number>, want: Record<string, number>) =>
  Math.max(
    ...Object.entries(want).map(([name, n]) => Math.abs(scores[name]! - n)),
  )
const order = (s: string, weight: number) => ({
  ranking: s.split('').map((c) => [c]),
  weight,
})

// Wikipedia's Tennessee capital example, used across its method articles.
const M = 'Memphis'
const N = 'Nashville'
const C = 'Chattanooga'
const K = 'Knoxville'
const tennessee = {
  candidates: [M, N, C, K],
  ballots: [
    { ranking: [[M], [N], [C], [K]], weight: 42 },
    { ranking: [[N], [C], [K], [M]], weight: 26 },
    { ranking: [[C], [K], [N], [M]], weight: 15 },
    { ranking: [[K], [C], [N], [M]], weight: 17 },
  ],
}

describe('Wikipedia’s Tennessee example', () => {
  it.each([
    ['FirstPastThePost', M],
    ['TwoRoundRunoff', N],
    ['InstantRunoff', K],
    ['Borda', N],
    ['Bucklin', N],
    ['Coombs', N],
    ['Copeland', N],
    ['Minimax', N],
    ['Schulze', N],
    ['RankedPairs', N],
    ['Kemeny', N],
    ['Black', N],
    ['Baldwin', N],
    ['Nanson', N],
    ['SmithInstantRunoff', N],
    ['Benham', N],
    ['TidemanAlternative', N],
    ['Woodall', N],
    ['SplitCycle', N],
    ['StableVoting', N],
    ['MinimaxTD', N],
  ] as const)('%s elects the published winner', (method, winner) => {
    expect(top(new V[method](tennessee).ranking())).toBe(winner)
  })

  it('Borda points', () => {
    const points = new V.Borda(tennessee).scores()
    // Wikipedia's points run 3 to 0, votes' 4 to 1: each of the 100 voters adds one.
    expect([M, N, C, K].map((c) => points[c]! - 100)).toEqual([
      126, 194, 173, 107,
    ])
  })

  it.each(['Kemeny', 'Schulze', 'RankedPairs'] as const)(
    '%s ranking',
    (method) => {
      expect(new V[method](tennessee).ranking()).toEqual([[N], [C], [K], [M]])
    },
  )
})

describe('Wikipedia’s Schulze example, 45 voters', () => {
  const schulze = {
    candidates: ['A', 'B', 'C', 'D', 'E'],
    ballots: [
      order('ACBED', 5),
      order('ADECB', 5),
      order('BEDAC', 8),
      order('CABED', 3),
      order('CAEBD', 7),
      order('CBADE', 2),
      order('DCEBA', 7),
      order('EBADC', 8),
    ],
  }

  it('pairwise counts', () => {
    expect(
      V.matrixFromBallots(schulze.ballots, schulze.candidates).array,
    ).toEqual([
      [0, 20, 26, 30, 22],
      [25, 0, 16, 33, 18],
      [19, 29, 0, 17, 24],
      [15, 12, 28, 0, 14],
      [23, 27, 21, 31, 0],
    ])
  })

  it('strongest paths', () => {
    expect(new V.Schulze(schulze).strengths().array).toEqual([
      [0, 28, 28, 30, 24],
      [25, 0, 28, 33, 24],
      [25, 29, 0, 29, 24],
      [25, 28, 28, 0, 24],
      [25, 28, 28, 31, 0],
    ])
  })

  it('ranking', () => {
    expect(new V.Schulze(schulze).ranking()).toEqual([
      ['E'],
      ['A'],
      ['C'],
      ['B'],
      ['D'],
    ])
  })
})

describe('Wikipedia’s Minimax example without a Condorcet winner', () => {
  const minimax = {
    candidates: ['A', 'B', 'C', 'D'],
    array: [
      [0, 30, 45, 36],
      [35, 0, 49, 36],
      [43, 50, 0, 36],
      [33, 33, 33, 0],
    ],
  }

  it.each([
    ['WinningVotes', 'A'],
    ['Margins', 'B'],
    ['PairwiseOpposition', 'D'],
  ] as const)('%s variant', (variant, winner) => {
    const ranking = new V.Minimax({
      ...minimax,
      variant: V.MinimaxVariant[variant],
    }).ranking()
    expect(top(ranking)).toBe(winner)
  })
})

// debian.org/vote/2006/vote_002. PrefLib's Debian files can't check this: they write a
// voter's tie as a strict order, which turns Towns' 190 to 184 win over McIntyre into a
// 190 to 213 loss.
describe('Debian leader election 2006, Debian’s pairwise table', () => {
  const debian = {
    candidates: [
      'Jeroen van Wolffelaar',
      'Ari Pollak',
      'Steve McIntyre',
      'Anthony Towns',
      'Andreas Schuldei',
      'Jonathan aka Ted Walther',
      'Bill Allombert',
      'None of the Above',
    ],
    array: [
      [0, 310, 123, 144, 166, 341, 228, 319],
      [40, 0, 34, 46, 45, 246, 48, 158],
      [230, 332, 0, 184, 233, 354, 278, 344],
      [230, 334, 190, 0, 242, 365, 281, 339],
      [166, 320, 124, 135, 0, 352, 240, 321],
      [20, 61, 16, 16, 16, 0, 21, 73],
      [119, 275, 68, 99, 117, 321, 0, 294],
      [75, 202, 53, 71, 75, 301, 87, 0],
    ],
  }

  it.each([
    'Schulze',
    'RankedPairs',
    'Copeland',
    'Minimax',
    'SplitCycle',
    'StableVoting',
    'Kemeny',
  ] as const)('%s elects Anthony Towns', (method) => {
    expect(top(new V[method](debian).ranking())).toBe('Anthony Towns')
  })
})

describe('Burlington 2009 mayoral election', () => {
  const election = { candidates: burlingtonCandidates, ballots: burlington }

  it('has the published number of ballots', () => {
    expect(burlington).toHaveLength(384)
    expect(burlington.reduce((sum, b) => sum + b.weight, 0)).toBe(8980)
  })

  it('plurality elects Kurt Wright', () => {
    expect(top(new V.FirstPastThePost(election).ranking())).toBe('Kurt Wright')
  })

  it('instant runoff elects Bob Kiss', () => {
    expect(top(new V.InstantRunoff(election).ranking())).toBe('Bob Kiss')
  })

  it('Andy Montroll is the Condorcet winner', () => {
    expect(V.condorcetWinner(election)).toBe('Andy Montroll')
  })

  // The official count ignores exhausted ballots, so it needs `unrankedLast: false`. The
  // file also holds 4 ballots tying first place, which votes splits and the count voided.
  describe('official rounds, within 4 votes', () => {
    const rounds = new V.InstantRunoff({
      ...election,
      unrankedLast: false,
    }).rounds()

    it.each([
      [
        'first round',
        0,
        {
          'Kurt Wright': 2951,
          'Bob Kiss': 2585,
          'Andy Montroll': 2063,
          'Dan Smith': 1306,
          'James Simpson': 35,
          'Write-In': 36,
        },
      ],
      [
        'next to last round',
        -2,
        { 'Kurt Wright': 3294, 'Bob Kiss': 2981, 'Andy Montroll': 2554 },
      ],
      ['last round', -1, { 'Bob Kiss': 4313, 'Kurt Wright': 4061 }],
    ])('%s', (_name, index, want) => {
      expect(maxGap(rounds.at(index)!.scores, want)).toBeLessThanOrEqual(4)
    })
  })
})
