// Editor-assigned rarity. These tiers are a judgement call about how quickly an
// answer comes to mind. They are not measured from what players typed.
const list = s => new Set(s.split(',').map(x => x.trim()))

const OBVIOUS = {
  countries: list("United States,Canada,Mexico,Brazil,Argentina,United Kingdom,France,Germany,Italy,Spain,Portugal,Netherlands,Greece,Russia,China,Japan,India,Australia,Egypt,South Africa,Nigeria,Kenya,Turkey,Switzerland,Sweden,Norway,Ireland,South Korea,Thailand,Saudi Arabia,Pakistan,Indonesia,Poland,New Zealand,Vietnam"),
  capitals: list("London,Paris,Berlin,Rome,Madrid,Lisbon,Amsterdam,Athens,Moscow,Beijing,Tokyo,New Delhi,Canberra,Cairo,Washington, D.C.,Washington D.C.,Ottawa,Mexico City,Dublin,Bangkok,Seoul,Stockholm,Oslo,Vienna,Brussels,Buenos Aires,Copenhagen"),
  films: list("The Godfather,Titanic,Forrest Gump,Gladiator,Parasite,Oppenheimer,Rocky,Schindler's List,The Sound of Music,Gone with the Wind,Casablanca,Braveheart,Slumdog Millionaire,The Lord of the Rings: The Return of the King,The Silence of the Lambs,Moonlight,Everything Everywhere All at Once,Ben-Hur"),
  elements: list("Hydrogen,Helium,Carbon,Nitrogen,Oxygen,Sodium,Iron,Gold,Silver,Copper,Aluminum,Aluminium,Calcium,Potassium,Lead,Zinc,Uranium,Mercury,Neon,Chlorine"),
  states: list("California,Texas,Florida,New York,Alaska,Hawaii,Washington,Illinois,Georgia,Arizona,Colorado,Nevada"),
  animals: list("Lion,Tiger,Elephant,Giraffe,Zebra,Cheetah,Wolf,Fox,Bear,Panda,Koala,Kangaroo,Gorilla,Horse,Deer,Goat,Sheep,Cow,Pig,Dog,Cat,Rabbit,Squirrel,Mouse,Rat,Dolphin,Whale,Seal,Bat,Eagle,Owl,Crow,Parrot,Duck,Goose,Chicken,Penguin,Pigeon,Crocodile,Snail,Turtle,Frog,Shark,Salmon,Octopus,Ant,Bee,Butterfly,Mosquito,Cobra"),
}
// Added to the datasets' own "less known" flag, which is thin for these two.
const RARE = {
  states: list("Delaware,Rhode Island,Vermont,New Hampshire,Nebraska,Idaho,North Dakota,South Dakota,Wyoming,Iowa,Arkansas,West Virginia,Connecticut,Maryland"),
  animals: list("Wombat,Baboon,Yak,Hare,Badger,Mongoose,Jackal,Narwhal,Beluga,Manatee,Anteater,Wolverine,Ferret,Pangolin,Capybara,Albatross,Stork,Heron,Kingfisher,Magpie,Mamba,Viper,Gecko,Newt,Axolotl,Salamander,Trout,Barracuda,Eel,Manta Ray,Slug,Moth,Komodo Dragon,Puffin,Emu,Platypus"),
}

export const TIERS = [
  {id: 'obvious', label: 'Obvious', mult: 1, lines: ['Everyone said that one.', 'Bold. No, wait. The other one.', 'Your aunt got that too.', 'Safe. Very safe.']},
  {id: 'solid', label: 'Solid', mult: 2, lines: ['Respectable.', 'Now we are getting somewhere.', 'You have read a book.', 'He felt that one.']},
  {id: 'rare', label: 'Rare', mult: 3, lines: ['Who even knows that?', 'Show-off.', 'Say that one at parties.', 'Where did that come from?']},
]

export function tierOf(categoryId, item) {
  if (OBVIOUS[categoryId]?.has(item.name)) return 0
  if (item.fame !== 1 || RARE[categoryId]?.has(item.name)) return 2
  return 1
}

// Pressure in bar. Later rounds push harder, rarer answers multiply it.
export const barFor = (round, tier) => 1000 * round * TIERS[tier].mult
export const LIFE_BAR = 2000

// Best score this puzzle allows. Pools are nested, so filling the tightest round
// first with its rarest unused answer is optimal.
export function maxPressure(vise) {
  const used = new Set()
  let total = 3 * LIFE_BAR
  for (let i = vise.jaws.length - 1; i >= 0; i--) {
    let best = null
    let tier = -1
    for (const item of vise.jaws[i].survivors) {
      const t = tierOf(vise.category.id, item)
      if (!used.has(item) && t > tier) [best, tier] = [item, t]
    }
    used.add(best)
    total += barFor(i + 1, Math.max(0, tier))
  }
  return total
}

export const RANKS = [
  {name: 'Dust', roast: 'He never stood a chance.'},
  {name: 'Soot', roast: 'You wipe this off a window.'},
  {name: 'Charcoal', roast: 'Useful at a barbecue. That is about it.'},
  {name: 'Coal', roast: 'Started as coal. Ended as coal.'},
  {name: 'Anthracite', roast: 'That is posh coal. It is still coal.'},
  {name: 'Graphite', roast: 'One round off a diamond. You are a pencil.'},
  {name: 'Rough diamond', roast: 'You survived. The answers were a bit safe.'},
  {name: 'Diamond', roast: 'Pressure looks good on you.'},
  {name: 'Flawless diamond', roast: 'Not a scratch. Send this to someone.'},
]
export function rankOf({cleared, livesLeft, hintsUsed, pressure, best}) {
  if (cleared < 6) return cleared
  const share = pressure / best
  if (share >= 0.8 && livesLeft === 3 && !hintsUsed) return 8
  return share >= 0.6 ? 7 : 6
}

// Real pressures, so the number means something.
export const MARKS = [
  [1086, 'Deeper than the Mariana Trench'],
  [4000, 'Water this hard cuts steel'],
  [10000, 'Ten times the deepest ocean'],
  [50000, 'This is where diamonds form'],
]
