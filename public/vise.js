import {COUNTRIES, CAPITALS} from './datasets/geo-data.js'
import {FILMS, ELEMENTS, STATES, ANIMALS} from './datasets/extra-data.js'

// Normalize for letter-based constraints (diacritics folded, A-Z only).
export function lettersOnly(str) {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '')
}

// Normalize for fuzzy/alias answer matching.
export function clean(str) {
  return str
    .toLowerCase()
    .replaceAll('.', '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/\b(the|a|an)\b/g, '')
    .replace(/\bsaint\b/g, 'st')
    .replace(/[^a-z0-9]/g, '')
}

// Optimal string alignment (Damerau-Levenshtein) distance.
function distance(a, b) {
  let prev, row = Array.from({length: b.length + 1}, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        next[j] = Math.min(next[j], prev[j - 2] + 1)
      }
    }
    prev = row
    row = next
  }
  return row[b.length]
}

export function createMatcher(items) {
  const index = new Map()
  for (const item of items) {
    for (const s of [item.name, ...(item.aliases || [])]) {
      const k = clean(s)
      if (k && !index.has(k)) index.set(k, item)
    }
  }
  return value => {
    const query = clean(value)
    if (!query) return null
    if (index.has(query)) return index.get(query)
    if (query.length < 4 || query.startsWith('godfather')) return null
    let best = 3
    let result = null
    for (const [key, item] of index) {
      const limit = key.length >= 10 ? 2 : key.length >= 5 ? 1 : 0
      if (/\d/.test(query + key) || !limit || Math.abs(query.length - key.length) > limit) continue
      const edits = distance(query, key)
      if (edits > limit || edits > best) continue
      if (edits < best) {
        best = edits
        result = item
      } else if (item !== result) {
        result = null
      }
    }
    return result
  }
}

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U'])
const hasDouble = letters => /(.)\1/.test(letters)
const wordCount = name => name.trim().split(/\s+/).length

function makeLexicalRules({allowWords = true} = {}) {
  const rules = []
  for (const ch of ['A', 'E', 'I', 'O', 'S', 'R']) {
    rules.push({
      id: `no-${ch}`,
      group: `no-${ch}`,
      kind: 'lexical',
      label: `No letter "${ch}"`,
      shortLabel: `NO "${ch}"`,
      test: item => !lettersOnly(item.name).includes(ch),
      failReason: item => `${item.name} contains the letter "${ch}"`,
    })
  }
  for (const ch of ['R', 'L', 'N', 'C', 'T', 'M', 'U']) {
    rules.push({
      id: `has-${ch}`,
      group: `has-${ch}`,
      kind: 'lexical',
      label: `Contains the letter "${ch}"`,
      shortLabel: `HAS "${ch}"`,
      test: item => lettersOnly(item.name).includes(ch),
      failReason: item => `${item.name} has no letter "${ch}"`,
    })
  }
  // Prevent pairing "no-X" and "has-X" on the same letter via distinct check in generator too.
  rules.push(
    {
      id: 'len-7plus',
      group: 'length',
      kind: 'lexical',
      label: '7 or more letters',
      shortLabel: '7+ LETTERS',
      test: item => lettersOnly(item.name).length >= 7,
      failReason: item => `${item.name} has ${lettersOnly(item.name).length} letters (need 7+)`,
    },
    {
      id: 'len-8plus',
      group: 'length',
      kind: 'lexical',
      label: '8 or more letters',
      shortLabel: '8+ LETTERS',
      test: item => lettersOnly(item.name).length >= 8,
      failReason: item => `${item.name} has ${lettersOnly(item.name).length} letters (need 8+)`,
    },
    {
      id: 'len-6max',
      group: 'length',
      kind: 'lexical',
      label: '6 letters or fewer',
      shortLabel: '≤6 LETTERS',
      test: item => lettersOnly(item.name).length <= 6,
      failReason: item => `${item.name} has ${lettersOnly(item.name).length} letters (max 6)`,
    },
    {
      id: 'len-5max',
      group: 'length',
      kind: 'lexical',
      label: '5 letters or fewer',
      shortLabel: '≤5 LETTERS',
      test: item => lettersOnly(item.name).length <= 5,
      failReason: item => `${item.name} has ${lettersOnly(item.name).length} letters (max 5)`,
    },
    {
      id: 'start-am',
      group: 'start',
      kind: 'lexical',
      label: 'Starts with A–M',
      shortLabel: 'START A–M',
      test: item => {
        const c = lettersOnly(item.name)[0]
        return c >= 'A' && c <= 'M'
      },
      failReason: item => `${item.name} starts with "${lettersOnly(item.name)[0]}" (need A–M)`,
    },
    {
      id: 'start-nz',
      group: 'start',
      kind: 'lexical',
      label: 'Starts with N–Z',
      shortLabel: 'START N–Z',
      test: item => {
        const c = lettersOnly(item.name)[0]
        return c >= 'N' && c <= 'Z'
      },
      failReason: item => `${item.name} starts with "${lettersOnly(item.name)[0]}" (need N–Z)`,
    },
    {
      id: 'start-vowel',
      group: 'start',
      kind: 'lexical',
      label: 'Starts with a vowel',
      shortLabel: 'VOWEL START',
      test: item => VOWELS.has(lettersOnly(item.name)[0]),
      failReason: item => `${item.name} starts with "${lettersOnly(item.name)[0]}", a consonant`,
    },
    {
      id: 'start-cons',
      group: 'start',
      kind: 'lexical',
      label: 'Starts with a consonant',
      shortLabel: 'CONS. START',
      test: item => !VOWELS.has(lettersOnly(item.name)[0]),
      failReason: item => `${item.name} starts with "${lettersOnly(item.name)[0]}", a vowel`,
    },
    {
      id: 'end-vowel',
      group: 'end',
      kind: 'lexical',
      label: 'Ends in a vowel',
      shortLabel: 'VOWEL END',
      test: item => VOWELS.has(lettersOnly(item.name).at(-1)),
      failReason: item => `${item.name} ends in "${lettersOnly(item.name).at(-1)}", a consonant`,
    },
    {
      id: 'end-cons',
      group: 'end',
      kind: 'lexical',
      label: 'Ends in a consonant',
      shortLabel: 'CONS. END',
      test: item => !VOWELS.has(lettersOnly(item.name).at(-1)),
      failReason: item => `${item.name} ends in "${lettersOnly(item.name).at(-1)}", a vowel`,
    },
    {
      id: 'end-a',
      group: 'end',
      kind: 'lexical',
      label: 'Ends in "A"',
      shortLabel: 'ENDS IN "A"',
      test: item => lettersOnly(item.name).at(-1) === 'A',
      failReason: item => `${item.name} ends in "${lettersOnly(item.name).at(-1)}", not "A"`,
    },
    {
      id: 'end-n',
      group: 'end',
      kind: 'lexical',
      label: 'Ends in "N"',
      shortLabel: 'ENDS IN "N"',
      test: item => lettersOnly(item.name).at(-1) === 'N',
      failReason: item => `${item.name} ends in "${lettersOnly(item.name).at(-1)}", not "N"`,
    },
    {
      id: 'double',
      group: 'double',
      kind: 'lexical',
      label: 'Has consecutive double letters',
      shortLabel: 'DOUBLE LETTER',
      test: item => hasDouble(lettersOnly(item.name)),
      failReason: item => `${item.name} has no double letters`,
    },
  )
  if (allowWords) {
    rules.push({
      id: 'one-word',
      group: 'words',
      kind: 'lexical',
      label: 'One word only',
      shortLabel: '1 WORD',
      test: item => wordCount(item.name) === 1,
      failReason: item => `${item.name} has ${wordCount(item.name)} words`,
    })
  }
  return rules
}

const countryRules = [
  {
    id: 'reg-eu', group: 'region', kind: 'thematic',
    label: 'In Europe', shortLabel: 'EUROPE',
    test: x => x.region === 'Europe',
    failReason: x => `${x.name} is in ${x.region}, not Europe`,
  },
  {
    id: 'reg-as', group: 'region', kind: 'thematic',
    label: 'In Asia', shortLabel: 'ASIA',
    test: x => x.region === 'Asia',
    failReason: x => `${x.name} is in ${x.region}, not Asia`,
  },
  {
    id: 'reg-af', group: 'region', kind: 'thematic',
    label: 'In Africa', shortLabel: 'AFRICA',
    test: x => x.region === 'Africa',
    failReason: x => `${x.name} is in ${x.region}, not Africa`,
  },
  {
    id: 'reg-am', group: 'region', kind: 'thematic',
    label: 'In the Americas', shortLabel: 'AMERICAS',
    test: x => x.region === 'Americas',
    failReason: x => `${x.name} is in ${x.region}, not the Americas`,
  },
  {
    id: 'reg-euas', group: 'region', kind: 'thematic',
    label: 'In Europe or Asia', shortLabel: 'EUR / ASIA',
    test: x => x.region === 'Europe' || x.region === 'Asia',
    failReason: x => `${x.name} is in ${x.region}, not Europe or Asia`,
  },
  {
    id: 'reg-noteu', group: 'region', kind: 'thematic',
    label: 'Not in Europe', shortLabel: 'NOT EUROPE',
    test: x => x.region !== 'Europe',
    failReason: x => `${x.name} is in Europe`,
  },
  {
    id: 'landlocked', group: 'coast', kind: 'thematic',
    label: 'Landlocked', shortLabel: 'LANDLOCKED',
    test: x => x.landlocked,
    failReason: x => `${x.name} has a coastline`,
  },
  {
    id: 'coastal', group: 'coast', kind: 'thematic',
    label: 'Has a coastline', shortLabel: 'COASTLINE',
    test: x => !x.landlocked,
    failReason: x => `${x.name} is landlocked`,
  },
  {
    id: 'island', group: 'borders', kind: 'thematic',
    label: 'Island nation (0 land borders)', shortLabel: 'ISLAND',
    test: x => x.borders === 0,
    failReason: x => `${x.name} has ${x.borders} land border${x.borders === 1 ? '' : 's'}`,
  },
  {
    id: 'borders-3', group: 'borders', kind: 'thematic',
    label: 'Borders 3+ countries', shortLabel: '3+ BORDERS',
    test: x => x.borders >= 3,
    failReason: x => `${x.name} borders only ${x.borders} countr${x.borders === 1 ? 'y' : 'ies'}`,
  },
  {
    id: 'hemi-n', group: 'hemi', kind: 'thematic',
    label: 'Northern Hemisphere', shortLabel: 'NORTH HEMI',
    test: x => x.hemisphere === 'N',
    failReason: x => `${x.name} is in the Southern Hemisphere`,
  },
  {
    id: 'hemi-s', group: 'hemi', kind: 'thematic',
    label: 'Southern Hemisphere', shortLabel: 'SOUTH HEMI',
    test: x => x.hemisphere === 'S',
    failReason: x => `${x.name} is in the Northern Hemisphere`,
  },
  ...makeLexicalRules(),
]

const capitalRules = [
  {
    id: 'reg-eu', group: 'region', kind: 'thematic',
    label: 'In Europe', shortLabel: 'EUROPE',
    test: x => x.region === 'Europe',
    failReason: x => `${x.name} (${x.country}) is in ${x.region}, not Europe`,
  },
  {
    id: 'reg-as', group: 'region', kind: 'thematic',
    label: 'In Asia', shortLabel: 'ASIA',
    test: x => x.region === 'Asia',
    failReason: x => `${x.name} (${x.country}) is in ${x.region}, not Asia`,
  },
  {
    id: 'reg-af', group: 'region', kind: 'thematic',
    label: 'In Africa', shortLabel: 'AFRICA',
    test: x => x.region === 'Africa',
    failReason: x => `${x.name} (${x.country}) is in ${x.region}, not Africa`,
  },
  {
    id: 'reg-am', group: 'region', kind: 'thematic',
    label: 'In the Americas', shortLabel: 'AMERICAS',
    test: x => x.region === 'Americas',
    failReason: x => `${x.name} (${x.country}) is in ${x.region}, not the Americas`,
  },
  {
    id: 'reg-euas', group: 'region', kind: 'thematic',
    label: 'In Europe or Asia', shortLabel: 'EUR / ASIA',
    test: x => x.region === 'Europe' || x.region === 'Asia',
    failReason: x => `${x.name} (${x.country}) is in ${x.region}`,
  },
  {
    id: 'cap-ll', group: 'coast', kind: 'thematic',
    label: 'Capital of a landlocked nation', shortLabel: 'LANDLOCKED',
    test: x => x.landlocked,
    failReason: x => `${x.country} has a coastline`,
  },
  {
    id: 'cap-coast', group: 'coast', kind: 'thematic',
    label: 'Capital of a coastal nation', shortLabel: 'COASTAL',
    test: x => !x.landlocked,
    failReason: x => `${x.country} is landlocked`,
  },
  {
    id: 'hemi-n', group: 'hemi', kind: 'thematic',
    label: 'Northern Hemisphere', shortLabel: 'NORTH HEMI',
    test: x => x.hemisphere === 'N',
    failReason: x => `${x.name} (${x.country}) is in the Southern Hemisphere`,
  },
  {
    id: 'hemi-s', group: 'hemi', kind: 'thematic',
    label: 'Southern Hemisphere', shortLabel: 'SOUTH HEMI',
    test: x => x.hemisphere === 'S',
    failReason: x => `${x.name} (${x.country}) is in the Northern Hemisphere`,
  },
  {
    id: 'match-letter', group: 'country-letter', kind: 'thematic',
    label: 'Shares first letter with its country', shortLabel: 'SAME INITIAL',
    test: x => lettersOnly(x.name)[0] === lettersOnly(x.country)[0],
    failReason: x => `${x.name} doesn't match ${x.country}'s initial`,
  },
  {
    id: 'diff-letter', group: 'country-letter', kind: 'thematic',
    label: "Doesn't share first letter with country", shortLabel: 'DIFF INITIAL',
    test: x => lettersOnly(x.name)[0] !== lettersOnly(x.country)[0],
    failReason: x => `${x.name} shares "${lettersOnly(x.name)[0]}" with ${x.country}`,
  },
  ...makeLexicalRules(),
]

const filmRules = [
  {
    id: 'yr-2000', group: 'era', kind: 'thematic',
    label: 'Won in 2000 or later', shortLabel: '2000+',
    test: x => x.year >= 2000,
    failReason: x => `${x.name} won in ${x.year} (need 2000+)`,
  },
  {
    id: 'yr-1990', group: 'era', kind: 'thematic',
    label: 'Won in 1990 or later', shortLabel: '1990+',
    test: x => x.year >= 1990,
    failReason: x => `${x.name} won in ${x.year} (need 1990+)`,
  },
  {
    id: 'yr-pre2000', group: 'era', kind: 'thematic',
    label: 'Won before 2000', shortLabel: 'PRE-2000',
    test: x => x.year < 2000,
    failReason: x => `${x.name} won in ${x.year} (need before 2000)`,
  },
  {
    id: 'yr-pre1980', group: 'era', kind: 'thematic',
    label: 'Won before 1980', shortLabel: 'PRE-1980',
    test: x => x.year < 1980,
    failReason: x => `${x.name} won in ${x.year} (need before 1980)`,
  },
  {
    id: 'yr-7099', group: 'era', kind: 'thematic',
    label: 'Won 1970–1999', shortLabel: '1970–1999',
    test: x => x.year >= 1970 && x.year <= 1999,
    failReason: x => `${x.name} won in ${x.year} (need 1970–1999)`,
  },
  {
    id: 'w-1', group: 'words', kind: 'thematic',
    label: 'Single-word title', shortLabel: '1 WORD',
    test: x => x.words === 1,
    failReason: x => `${x.name} has ${x.words} words`,
  },
  {
    id: 'w-2plus', group: 'words', kind: 'thematic',
    label: '2+ word title', shortLabel: '2+ WORDS',
    test: x => x.words >= 2,
    failReason: x => `${x.name} is only 1 word`,
  },
  {
    id: 'w-3plus', group: 'words', kind: 'thematic',
    label: '3+ word title', shortLabel: '3+ WORDS',
    test: x => x.words >= 3,
    failReason: x => `${x.name} has only ${x.words} word${x.words === 1 ? '' : 's'}`,
  },
  {
    id: 'the-yes', group: 'the', kind: 'thematic',
    label: 'Starts with "The"', shortLabel: 'STARTS "THE"',
    test: x => x.startsThe,
    failReason: x => `${x.name} doesn't start with "The"`,
  },
  {
    id: 'the-no', group: 'the', kind: 'thematic',
    label: 'Does not start with "The"', shortLabel: 'NO "THE"',
    test: x => !x.startsThe,
    failReason: x => `${x.name} starts with "The"`,
  },
  ...makeLexicalRules({allowWords: false}),
]

const elementRules = [
  {
    id: 'el-metal', group: 'el-group', kind: 'thematic',
    label: 'Metal', shortLabel: 'METAL',
    test: x => x.group === 'metal',
    failReason: x => `${x.name} is a ${x.group}, not a metal`,
  },
  {
    id: 'el-nonmetal', group: 'el-group', kind: 'thematic',
    label: 'Not a metal', shortLabel: 'NON-METAL',
    test: x => x.group !== 'metal',
    failReason: x => `${x.name} is a metal`,
  },
  {
    id: 'el-gas', group: 'state', kind: 'thematic',
    label: 'Gas at room temp', shortLabel: 'GAS',
    test: x => x.state === 'gas',
    failReason: x => `${x.name} is a ${x.state} at room temp`,
  },
  {
    id: 'el-solid', group: 'state', kind: 'thematic',
    label: 'Solid at room temp', shortLabel: 'SOLID',
    test: x => x.state === 'solid',
    failReason: x => `${x.name} is a ${x.state} at room temp`,
  },
  {
    id: 'el-low', group: 'num', kind: 'thematic',
    label: 'Atomic # 1–36', shortLabel: '#1–36',
    test: x => x.num <= 36,
    failReason: x => `${x.name} is atomic #${x.num} (need 1–36)`,
  },
  {
    id: 'el-high', group: 'num', kind: 'thematic',
    label: 'Atomic # 37 or higher', shortLabel: '#37+',
    test: x => x.num >= 37,
    failReason: x => `${x.name} is atomic #${x.num} (need 37+)`,
  },
  {
    id: 'el-ium', group: 'ium', kind: 'thematic',
    label: 'Ends in "-ium"', shortLabel: 'ENDS -IUM',
    test: x => x.name.toLowerCase().endsWith('ium'),
    failReason: x => `${x.name} doesn't end in "-ium"`,
  },
  {
    id: 'el-noium', group: 'ium', kind: 'thematic',
    label: 'Does NOT end in "-ium"', shortLabel: 'NO -IUM',
    test: x => !x.name.toLowerCase().endsWith('ium'),
    failReason: x => `${x.name} ends in "-ium"`,
  },
  {
    id: 'el-sym1', group: 'symlen', kind: 'thematic',
    label: 'Single-letter symbol', shortLabel: '1-CHAR SYM',
    test: x => x.symbol.length === 1,
    failReason: x => `${x.name}'s symbol (${x.symbol}) has 2 letters`,
  },
  {
    id: 'el-sym2', group: 'symlen', kind: 'thematic',
    label: '2-letter symbol', shortLabel: '2-CHAR SYM',
    test: x => x.symbol.length === 2,
    failReason: x => `${x.name}'s symbol (${x.symbol}) has 1 letter`,
  },
  {
    id: 'el-symdiff', group: 'symmatch', kind: 'thematic',
    label: 'Symbol starts with a different letter', shortLabel: 'ODD SYMBOL',
    test: x => x.symbol[0].toUpperCase() !== lettersOnly(x.name)[0],
    failReason: x => `${x.name}'s symbol (${x.symbol}) starts with "${x.symbol[0]}"`,
  },
  {
    id: 'el-symsame', group: 'symmatch', kind: 'thematic',
    label: 'Symbol starts with same first letter', shortLabel: 'MATCH SYM',
    test: x => x.symbol[0].toUpperCase() === lettersOnly(x.name)[0],
    failReason: x => `${x.name}'s symbol (${x.symbol}) starts with "${x.symbol[0]}"`,
  },
  ...makeLexicalRules({allowWords: false}),
]

const stateRules = [
  {
    id: 'st-west', group: 'region', kind: 'thematic',
    label: 'In the West', shortLabel: 'WEST',
    test: x => x.region === 'West',
    failReason: x => `${x.name} is in the ${x.region}`,
  },
  {
    id: 'st-south', group: 'region', kind: 'thematic',
    label: 'In the South', shortLabel: 'SOUTH',
    test: x => x.region === 'South',
    failReason: x => `${x.name} is in the ${x.region}`,
  },
  {
    id: 'st-midwest', group: 'region', kind: 'thematic',
    label: 'In the Midwest', shortLabel: 'MIDWEST',
    test: x => x.region === 'Midwest',
    failReason: x => `${x.name} is in the ${x.region}`,
  },
  {
    id: 'st-ne', group: 'region', kind: 'thematic',
    label: 'In the Northeast', shortLabel: 'NORTHEAST',
    test: x => x.region === 'Northeast',
    failReason: x => `${x.name} is in the ${x.region}`,
  },
  {
    id: 'st-wmiss', group: 'miss', kind: 'thematic',
    label: 'West of the Mississippi', shortLabel: 'W. OF MISS.',
    test: x => x.westMiss,
    failReason: x => `${x.name} is east of the Mississippi`,
  },
  {
    id: 'st-emiss', group: 'miss', kind: 'thematic',
    label: 'East of the Mississippi', shortLabel: 'E. OF MISS.',
    test: x => !x.westMiss,
    failReason: x => `${x.name} is west of the Mississippi`,
  },
  {
    id: 'st-coast', group: 'coast', kind: 'thematic',
    label: 'Has an ocean/Gulf coast', shortLabel: 'COASTAL',
    test: x => x.coastal,
    failReason: x => `${x.name} is landlocked`,
  },
  {
    id: 'st-ll', group: 'coast', kind: 'thematic',
    label: 'Landlocked state', shortLabel: 'LANDLOCKED',
    test: x => !x.coastal,
    failReason: x => `${x.name} has an ocean/Gulf coast`,
  },
  {
    id: 'st-orig', group: 'orig', kind: 'thematic',
    label: 'Original 13 colony', shortLabel: 'ORIG. 13',
    test: x => x.orig13,
    failReason: x => `${x.name} wasn't one of the original 13`,
  },
  {
    id: 'st-canada', group: 'border-ca', kind: 'thematic',
    label: 'Borders Canada', shortLabel: 'BORDERS CA',
    test: x => x.canada,
    failReason: x => `${x.name} doesn't border Canada`,
  },
  {
    id: 'st-2w', group: 'words', kind: 'thematic',
    label: 'Two-word state name', shortLabel: '2 WORDS',
    test: x => wordCount(x.name) === 2,
    failReason: x => `${x.name} is a single word`,
  },
  {
    id: 'st-1w', group: 'words', kind: 'thematic',
    label: 'Single-word state name', shortLabel: '1 WORD',
    test: x => wordCount(x.name) === 1,
    failReason: x => `${x.name} is two words`,
  },
  ...makeLexicalRules({allowWords: false}),
]

const animalRules = [
  {
    id: 'an-mammal', group: 'cls', kind: 'thematic',
    label: 'Mammal', shortLabel: 'MAMMAL',
    test: x => x.cls === 'mammal',
    failReason: x => `${x.name} is a ${x.cls}, not a mammal`,
  },
  {
    id: 'an-nomammal', group: 'cls', kind: 'thematic',
    label: 'Not a mammal', shortLabel: 'NOT MAMMAL',
    test: x => x.cls !== 'mammal',
    failReason: x => `${x.name} is a mammal`,
  },
  {
    id: 'an-bird', group: 'cls', kind: 'thematic',
    label: 'Bird', shortLabel: 'BIRD',
    test: x => x.cls === 'bird',
    failReason: x => `${x.name} is a ${x.cls}, not a bird`,
  },
  {
    id: 'an-repamp', group: 'cls', kind: 'thematic',
    label: 'Reptile or Amphibian', shortLabel: 'REP / AMPH',
    test: x => x.cls === 'reptile' || x.cls === 'amphibian',
    failReason: x => `${x.name} is a ${x.cls}`,
  },
  {
    id: 'an-water', group: 'hab', kind: 'thematic',
    label: 'Lives in water', shortLabel: 'AQUATIC',
    test: x => x.water,
    failReason: x => `${x.name} lives on land`,
  },
  {
    id: 'an-landonly', group: 'hab', kind: 'thematic',
    label: 'Land-only animal', shortLabel: 'LAND ONLY',
    test: x => !x.water && x.land,
    failReason: x => `${x.name} lives in water`,
  },
  {
    id: 'an-fly', group: 'fly', kind: 'thematic',
    label: 'Can fly', shortLabel: 'FLIES',
    test: x => x.fly,
    failReason: x => `${x.name} cannot fly`,
  },
  {
    id: 'an-nofly', group: 'fly', kind: 'thematic',
    label: 'Cannot fly', shortLabel: 'NO FLIGHT',
    test: x => !x.fly,
    failReason: x => `${x.name} can fly`,
  },
  {
    id: 'an-4legs', group: 'legs', kind: 'thematic',
    label: 'Has 4 legs', shortLabel: '4 LEGS',
    test: x => x.legs === 4,
    failReason: x => `${x.name} has ${x.legs} legs`,
  },
  {
    id: 'an-0legs', group: 'legs', kind: 'thematic',
    label: 'Has 0 legs', shortLabel: '0 LEGS',
    test: x => x.legs === 0,
    failReason: x => `${x.name} has ${x.legs} legs`,
  },
  {
    id: 'an-warm', group: 'blood', kind: 'thematic',
    label: 'Warm-blooded', shortLabel: 'WARM-BLOOD',
    test: x => x.warm,
    failReason: x => `${x.name} is cold-blooded`,
  },
  {
    id: 'an-cold', group: 'blood', kind: 'thematic',
    label: 'Cold-blooded', shortLabel: 'COLD-BLOOD',
    test: x => !x.warm,
    failReason: x => `${x.name} is warm-blooded`,
  },
  ...makeLexicalRules(),
]

export const CATEGORIES = [
  {
    id: 'countries',
    title: 'World Countries',
    short: 'Countries',
    baseLabel: 'Name a country',
    baseShort: 'COUNTRY',
    scope: 'UN members and observers, plus Kosovo and Taiwan.',
    placeholder: 'Type a country…',
    items: COUNTRIES,
    rules: countryRules,
    finalMin: 3,
    finalMax: 9,
    jaw5Min: 6,
  },
  {
    id: 'capitals',
    title: 'World Capitals',
    short: 'Capitals',
    baseLabel: 'Name a world capital',
    baseShort: 'CAPITAL',
    scope: 'National capitals and permanent seats of government.',
    placeholder: 'Type a capital city…',
    items: CAPITALS,
    rules: capitalRules,
    finalMin: 3,
    finalMax: 9,
    jaw5Min: 6,
  },
  {
    id: 'films',
    title: 'Best Picture',
    short: 'Best Picture',
    baseLabel: 'Name a Best Picture winner',
    baseShort: 'BEST PICTURE',
    scope: 'Academy Award Best Picture winners, 1929–2026 ceremony years.',
    placeholder: 'Type a movie title…',
    items: FILMS,
    rules: filmRules,
    finalMin: 3,
    finalMax: 9,
    jaw5Min: 6,
  },
  {
    id: 'elements',
    title: 'Periodic Elements',
    short: 'Elements',
    baseLabel: 'Name a chemical element',
    baseShort: 'ELEMENT',
    scope: 'All 118 elements on the Periodic Table. US/UK spellings accepted.',
    placeholder: 'Type an element…',
    items: ELEMENTS,
    rules: elementRules,
    finalMin: 3,
    finalMax: 9,
    jaw5Min: 6,
  },
  {
    id: 'states',
    title: 'U.S. States',
    short: 'U.S. States',
    baseLabel: 'Name a U.S. state',
    baseShort: 'U.S. STATE',
    scope: 'Full names of the 50 United States.',
    placeholder: 'Type a U.S. state…',
    items: STATES,
    rules: stateRules,
    finalMin: 2,
    finalMax: 7,
    jaw5Min: 4,
  },
  {
    id: 'animals',
    title: 'Animals',
    short: 'Animals',
    baseLabel: 'Name an animal',
    baseShort: 'ANIMAL',
    scope: '168 well-known mammals, birds, reptiles, amphibians, fish & invertebrates.',
    placeholder: 'Type an animal…',
    items: ANIMALS,
    rules: animalRules,
    finalMin: 3,
    finalMax: 9,
    jaw5Min: 6,
  },
]

// Mulberry32 deterministic PRNG seeded from string.
function hashSeed(str) {
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return (h >>> 0) || 1
}

function mulberry32(a) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled(list, rng) {
  const arr = list.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

const RATIO_BOUNDS = [
  null,
  null,
  [0.30, 0.72], // Jaw 2
  [0.30, 0.68], // Jaw 3
  [0.28, 0.68], // Jaw 4
  [0.25, 0.68], // Jaw 5
]

function conflictsRule(rule, chosen) {
  for (const r of chosen) {
    if (r.group === rule.group) return true
    // Don't pair no-X and has-X on the same letter
    if (rule.id.startsWith('no-') && r.id === 'has-' + rule.id.slice(3)) return true
    if (rule.id.startsWith('has-') && r.id === 'no-' + rule.id.slice(4)) return true
    // Don't pair end-X with end-vowel / end-cons (already covered by group='end')
    // Don't pair no-A with end-a, or no-N with end-n
    if (rule.id === 'no-A' && r.id === 'end-a') return true
    if (rule.id === 'end-a' && r.id === 'no-A') return true
    if (rule.id === 'no-N' && r.id === 'end-n') return true
    if (rule.id === 'end-n' && r.id === 'no-N') return true
    // Avoid redundant "Starts with The" + start-letter rules (all "The ..." start with T)
    if (rule.id === 'the-yes' && r.group === 'start') return true
    if (r.id === 'the-yes' && rule.group === 'start') return true
    // Avoid redundant "Ends in -ium" + end/I/U/M rules
    if (rule.id === 'el-ium' && (r.group === 'end' || r.id === 'no-I' || r.id === 'has-U' || r.id === 'has-M')) return true
    if (r.id === 'el-ium' && (rule.group === 'end' || rule.id === 'no-I' || rule.id === 'has-U' || rule.id === 'has-M')) return true
    // Avoid odd redundant element rules: gas implies nonmetal/noble
    if (rule.id === 'el-gas' && r.id === 'el-metal') return true
    if (rule.id === 'el-metal' && r.id === 'el-gas') return true
    // Avoid animals contradictory combos
    if (rule.id === 'an-fly' && r.id === 'an-0legs') return true
  }
  // Keep variety high: at most 2 "No letter X" and at most 2 "Contains X" rules per vise
  if (rule.id.startsWith('no-') && chosen.filter(r => r.id.startsWith('no-')).length >= 2) return true
  if (rule.id.startsWith('has-') && chosen.filter(r => r.id.startsWith('has-')).length >= 2) return true
  return false
}

export function createVise(categoryIdx, seed) {
  const cat = CATEGORIES[categoryIdx]
  if (!cat) throw new Error('Invalid category index: ' + categoryIdx)
  const seedStr = String(seed)
  const baseRule = {
    id: 'base',
    group: 'base',
    kind: 'thematic',
    label: cat.baseLabel,
    shortLabel: cat.baseShort,
    test: () => true,
    failReason: () => '',
  }

  for (let attempt = 0; attempt < 250; attempt++) {
    const rng = mulberry32(hashSeed(`${cat.id}:${seedStr}:${attempt}`))
    const relaxation = attempt > 140 ? 1 : 0 // slight fallback margin only if a rare seed resists exact bounds

    function search(jawNum, pool, chosen, thematicCount, lexicalCount) {
      if (jawNum === 6) {
        const candidates = shuffled(cat.rules, rng).filter(r => {
          if (conflictsRule(r, chosen)) return false
          const nextThematic = thematicCount + (r.kind === 'thematic' ? 1 : 0)
          const nextLexical = lexicalCount + (r.kind === 'lexical' ? 1 : 0)
          if (nextThematic < 2 || nextLexical > 3) return false
          const next = pool.filter(r.test)
          if (next.length >= pool.length) return false
          if (next.length < cat.finalMin || next.length > cat.finalMax) return false
          return next.some(item => item.fame === 1)
        })
        if (!candidates.length) return null
        // Prefer slightly tighter final jaws with at least one famous survivor
        const pick = candidates[0]
        return [{rule: pick, survivors: pool.filter(pick.test)}]
      }

      const [minR, maxR] = RATIO_BOUNDS[jawNum]
      const lo = relaxation ? Math.max(0.20, minR - 0.08) : minR
      const hi = relaxation ? Math.min(0.82, maxR + 0.08) : maxR
      const minCount = jawNum === 5 ? cat.jaw5Min : cat.finalMin + 2

      let poolRules = shuffled(cat.rules, rng).filter(r => {
        if (conflictsRule(r, chosen)) return false
        const nextLex = lexicalCount + (r.kind === 'lexical' ? 1 : 0)
        if (nextLex > 3) return false
        const next = pool.filter(r.test)
        const ratio = next.length / pool.length
        return next.length < pool.length && next.length >= minCount && ratio >= lo && ratio <= hi
      })

      // Prefer thematic rules on Jaws 2–3
      if (jawNum <= 3) {
        poolRules = [
          ...poolRules.filter(r => r.kind === 'thematic'),
          ...poolRules.filter(r => r.kind === 'lexical'),
        ]
      }

      const limit = Math.min(poolRules.length, jawNum <= 3 ? 8 : 6)
      for (let i = 0; i < limit; i++) {
        const r = poolRules[i]
        const next = pool.filter(r.test)
        const rest = search(
          jawNum + 1,
          next,
          [...chosen, r],
          thematicCount + (r.kind === 'thematic' ? 1 : 0),
          lexicalCount + (r.kind === 'lexical' ? 1 : 0),
        )
        if (rest) return [{rule: r, survivors: next}, ...rest]
      }
      return null
    }

    const tail = search(2, cat.items, [], 0, 0)
    if (tail) {
      const jaws = [
        {number: 1, rule: baseRule, poolCount: cat.items.length, survivors: cat.items},
        ...tail.map((step, i) => ({
          number: i + 2,
          rule: step.rule,
          poolCount: step.survivors.length,
          survivors: step.survivors,
        })),
      ]
      return {categoryIdx, category: cat, seed: seedStr, jaws}
    }
  }
  throw new Error(`Could not generate valid Vise for ${cat.id} seed ${seedStr}`)
}

export function randomSeed() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export function dailyMeta(now = Date.now()) {
  const dayNum = Math.max(1, Math.floor(now / 86400000) - 20807) // Day #1 = 2026-12-21 UTC
  const categoryIdx = (dayNum - 1) % CATEGORIES.length
  const nextUtc = (Math.floor(now / 86400000) + 1) * 86400000
  return {dayNum, categoryIdx, seed: 'D' + dayNum, nextUtc}
}

export function evaluateGuess(raw, vise, jawIdx, matcher, usedMap) {
  const item = matcher(raw)
  if (!item) return {status: 'unknown', item: null, passedRules: [], failedRules: []}
  if (usedMap.has(item.name)) {
    return {status: 'repeat', item, usedOnJaw: usedMap.get(item.name), passedRules: [], failedRules: []}
  }
  const passedRules = []
  const failedRules = []
  for (let i = 0; i <= jawIdx; i++) {
    const rule = vise.jaws[i].rule
    if (rule.test(item)) passedRules.push(i)
    else failedRules.push({index: i, rule, reason: rule.failReason(item)})
  }
  if (failedRules.length) {
    return {status: 'violated', item, passedRules, failedRules}
  }
  return {status: 'ok', item, passedRules, failedRules: []}
}

export function scoreJaw(timeLeft, misses) {
  const base = 60
  const speed = Math.round((25 * Math.max(0, Math.min(20, timeLeft))) / 20)
  const clean = misses === 0 ? 15 : misses === 1 ? 5 : 0
  return {base, speed, clean, total: base + speed + clean}
}

export function gradeFor(cleared, score) {
  if (cleared <= 1) return 'FLATTENED'
  if (cleared <= 3) return 'BENT'
  if (cleared === 4) return 'TEMPERED'
  if (cleared === 5) return 'FORGED'
  if (score >= 540) return 'DIAMOND'
  if (score >= 480) return 'TITANIUM'
  return 'UNCRUSHED'
}

export function sanitizeHandle(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)
}

export function encodeDuel(run, offline = false) {
  const handle = sanitizeHandle(run.handle)
  const payload = [
    1,
    run.categoryIdx,
    run.seed,
    run.cleared,
    run.score,
    Math.round(run.time * 10),
    ...(handle ? [handle] : []),
  ].join('-')
  return offline ? `VISE-${payload}` : `#duel=${payload}`
}

export function decodeDuel(str) {
  const s = String(str || '').trim()
  const m = s.match(/^(?:#duel=|VISE-)1-([0-5])-([A-Z0-9]{2,10})-([0-6])-(\d{1,3})-(\d{1,5})(?:-([A-Z0-9]{1,10}))?$/i)
  if (!m) return null
  return {
    categoryIdx: +m[1],
    seed: m[2].toUpperCase(),
    cleared: +m[3],
    score: +m[4],
    time: +m[5] / 10,
    handle: sanitizeHandle(m[6] || ''),
  }
}

export function shareText(run, url) {
  const header = run.daily
    ? `THE VISE #${run.daily} · ${run.categoryTitle}`
    : `THE VISE · ${run.categoryTitle}`
  const maxLog = Math.log(run.pools[0] || 100)
  const bars = run.pools.map((count, i) => {
    const jawNum = i + 1
    const filled = Math.max(1, Math.min(8, Math.round((Math.log(Math.max(1, count)) / maxLog) * 8)))
    const bar = '▓'.repeat(filled) + '░'.repeat(8 - filled)
    const num = String(count).padStart(3, ' ')
    const mark = jawNum <= run.cleared ? '✓' : jawNum === run.cleared + 1 && !run.won ? '✗' : '·'
    return `${num} ${bar} ${mark}`
  })
  return [
    header,
    `${run.cleared}/6 · ${run.score} pts · ${run.time.toFixed(1)}s · ${run.grade}`,
    ...bars,
    url,
  ].join('\n')
}
