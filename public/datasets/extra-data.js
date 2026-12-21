// Structured datasets for THE VISE: Best Picture winners, Periodic Elements, U.S. States, and Animals.

const rawFilms = `Wings
The Broadway Melody|Broadway Melody of 1929
All Quiet on the Western Front
Cimarron
Grand Hotel
Cavalcade
It Happened One Night
Mutiny on the Bounty
The Great Ziegfeld
The Life of Emile Zola
You Can't Take It with You
Gone with the Wind
Rebecca
How Green Was My Valley
Mrs. Miniver
Casablanca
Going My Way
The Lost Weekend
The Best Years of Our Lives
Gentleman's Agreement
Hamlet
All the King's Men
All About Eve
An American in Paris
The Greatest Show on Earth
From Here to Eternity
On the Waterfront
Marty
Around the World in 80 Days|Around the World in Eighty Days
The Bridge on the River Kwai|Bridge over the River Kwai
Gigi
Ben-Hur
The Apartment
West Side Story
Lawrence of Arabia
Tom Jones
My Fair Lady
The Sound of Music
A Man for All Seasons
In the Heat of the Night
Oliver!
Midnight Cowboy
Patton
The French Connection
The Godfather|Godfather 1|Godfather part 1
The Sting
The Godfather Part II|Godfather 2|Godfather II|Godfather part 2|Godfather two|Godfather part two
One Flew Over the Cuckoo's Nest
Rocky
Annie Hall
The Deer Hunter
Kramer vs. Kramer|Kramer v Kramer
Ordinary People
Chariots of Fire
Gandhi
Terms of Endearment
Amadeus
Out of Africa
Platoon
The Last Emperor
Rain Man
Driving Miss Daisy
Dances with Wolves
The Silence of the Lambs
Unforgiven
Schindler's List
Forrest Gump
Braveheart
The English Patient
Titanic
Shakespeare in Love
American Beauty
Gladiator
A Beautiful Mind
Chicago
The Lord of the Rings: The Return of the King|Return of the King|LOTR Return of the King|LOTR 3|Lord of the Rings 3|ROTK
Million Dollar Baby
Crash
The Departed
No Country for Old Men
Slumdog Millionaire
The Hurt Locker
The King's Speech
The Artist
Argo
12 Years a Slave|Twelve Years a Slave
Birdman|Birdman or the Unexpected Virtue of Ignorance
Spotlight
Moonlight
The Shape of Water
Green Book
Parasite
Nomadland
CODA
Everything Everywhere All at Once|EEAAO|Everything Everywhere
Oppenheimer
Anora
One Battle After Another|OBAA`

const FAMOUS_FILMS = new Set([
  'All Quiet on the Western Front', 'Gone with the Wind', 'Rebecca', 'Casablanca', 'All About Eve',
  'An American in Paris', 'On the Waterfront', 'Around the World in 80 Days', 'The Bridge on the River Kwai',
  'Ben-Hur', 'The Apartment', 'West Side Story', 'Lawrence of Arabia', 'My Fair Lady', 'The Sound of Music',
  'In the Heat of the Night', 'Midnight Cowboy', 'Patton', 'The French Connection', 'The Godfather',
  'The Sting', 'The Godfather Part II', "One Flew Over the Cuckoo's Nest", 'Rocky', 'Annie Hall',
  'The Deer Hunter', 'Kramer vs. Kramer', 'Chariots of Fire', 'Gandhi', 'Amadeus', 'Platoon',
  'The Last Emperor', 'Rain Man', 'Driving Miss Daisy', 'Dances with Wolves', 'The Silence of the Lambs',
  'Unforgiven', "Schindler's List", 'Forrest Gump', 'Braveheart', 'The English Patient', 'Titanic',
  'Shakespeare in Love', 'American Beauty', 'Gladiator', 'A Beautiful Mind', 'Chicago',
  'The Lord of the Rings: The Return of the King', 'Million Dollar Baby', 'Crash', 'The Departed',
  'No Country for Old Men', 'Slumdog Millionaire', 'The Hurt Locker', "The King's Speech", 'The Artist',
  'Argo', '12 Years a Slave', 'Birdman', 'Spotlight', 'Moonlight', 'The Shape of Water', 'Green Book',
  'Parasite', 'Nomadland', 'CODA', 'Everything Everywhere All at Once', 'Oppenheimer', 'Anora',
  'One Battle After Another',
])

export const FILMS = rawFilms.split('\n').map((line, i) => {
  const [name, ...aliases] = line.split('|')
  const words = name.trim().split(/\s+/).length
  const year = name === 'Wings' ? 1927 : name === 'Casablanca' ? 1942 : 1928 + i
  return {
    name,
    aliases,
    year, // Theatrical release year (Wings 1927 .. One Battle After Another 2025)
    words,
    startsThe: /^The\s+/i.test(name),
    fame: FAMOUS_FILMS.has(name) ? 1 : 0,
  }
})

// [num, symbol, name, state, group, fame, ...aliases]
// state: 'gas' | 'liquid' | 'solid' at STP
// group: 'metal' | 'nonmetal' | 'noble' | 'metalloid'
const rawElements = [
  [1, 'H', 'Hydrogen', 'gas', 'nonmetal', 1],
  [2, 'He', 'Helium', 'gas', 'noble', 1],
  [3, 'Li', 'Lithium', 'solid', 'metal', 1],
  [4, 'Be', 'Beryllium', 'solid', 'metal', 0],
  [5, 'B', 'Boron', 'solid', 'metalloid', 1],
  [6, 'C', 'Carbon', 'solid', 'nonmetal', 1],
  [7, 'N', 'Nitrogen', 'gas', 'nonmetal', 1],
  [8, 'O', 'Oxygen', 'gas', 'nonmetal', 1],
  [9, 'F', 'Fluorine', 'gas', 'nonmetal', 1],
  [10, 'Ne', 'Neon', 'gas', 'noble', 1],
  [11, 'Na', 'Sodium', 'solid', 'metal', 1],
  [12, 'Mg', 'Magnesium', 'solid', 'metal', 1],
  [13, 'Al', 'Aluminum', 'solid', 'metal', 1, 'Aluminium'],
  [14, 'Si', 'Silicon', 'solid', 'metalloid', 1],
  [15, 'P', 'Phosphorus', 'solid', 'nonmetal', 1],
  [16, 'S', 'Sulfur', 'solid', 'nonmetal', 1, 'Sulphur'],
  [17, 'Cl', 'Chlorine', 'gas', 'nonmetal', 1],
  [18, 'Ar', 'Argon', 'gas', 'noble', 1],
  [19, 'K', 'Potassium', 'solid', 'metal', 1],
  [20, 'Ca', 'Calcium', 'solid', 'metal', 1],
  [21, 'Sc', 'Scandium', 'solid', 'metal', 0],
  [22, 'Ti', 'Titanium', 'solid', 'metal', 1],
  [23, 'V', 'Vanadium', 'solid', 'metal', 0],
  [24, 'Cr', 'Chromium', 'solid', 'metal', 1],
  [25, 'Mn', 'Manganese', 'solid', 'metal', 1],
  [26, 'Fe', 'Iron', 'solid', 'metal', 1],
  [27, 'Co', 'Cobalt', 'solid', 'metal', 1],
  [28, 'Ni', 'Nickel', 'solid', 'metal', 1],
  [29, 'Cu', 'Copper', 'solid', 'metal', 1],
  [30, 'Zn', 'Zinc', 'solid', 'metal', 1],
  [31, 'Ga', 'Gallium', 'solid', 'metal', 1],
  [32, 'Ge', 'Germanium', 'solid', 'metalloid', 0],
  [33, 'As', 'Arsenic', 'solid', 'metalloid', 1],
  [34, 'Se', 'Selenium', 'solid', 'nonmetal', 0],
  [35, 'Br', 'Bromine', 'liquid', 'nonmetal', 1],
  [36, 'Kr', 'Krypton', 'gas', 'noble', 1],
  [37, 'Rb', 'Rubidium', 'solid', 'metal', 0],
  [38, 'Sr', 'Strontium', 'solid', 'metal', 0],
  [39, 'Y', 'Yttrium', 'solid', 'metal', 0],
  [40, 'Zr', 'Zirconium', 'solid', 'metal', 0],
  [41, 'Nb', 'Niobium', 'solid', 'metal', 0],
  [42, 'Mo', 'Molybdenum', 'solid', 'metal', 0],
  [43, 'Tc', 'Technetium', 'solid', 'metal', 0],
  [44, 'Ru', 'Ruthenium', 'solid', 'metal', 0],
  [45, 'Rh', 'Rhodium', 'solid', 'metal', 0],
  [46, 'Pd', 'Palladium', 'solid', 'metal', 1],
  [47, 'Ag', 'Silver', 'solid', 'metal', 1],
  [48, 'Cd', 'Cadmium', 'solid', 'metal', 0],
  [49, 'In', 'Indium', 'solid', 'metal', 0],
  [50, 'Sn', 'Tin', 'solid', 'metal', 1],
  [51, 'Sb', 'Antimony', 'solid', 'metalloid', 0],
  [52, 'Te', 'Tellurium', 'solid', 'metalloid', 0],
  [53, 'I', 'Iodine', 'solid', 'nonmetal', 1],
  [54, 'Xe', 'Xenon', 'gas', 'noble', 1],
  [55, 'Cs', 'Cesium', 'solid', 'metal', 1, 'Caesium'],
  [56, 'Ba', 'Barium', 'solid', 'metal', 1],
  [57, 'La', 'Lanthanum', 'solid', 'metal', 0],
  [58, 'Ce', 'Cerium', 'solid', 'metal', 0],
  [59, 'Pr', 'Praseodymium', 'solid', 'metal', 0],
  [60, 'Nd', 'Neodymium', 'solid', 'metal', 1],
  [61, 'Pm', 'Promethium', 'solid', 'metal', 0],
  [62, 'Sm', 'Samarium', 'solid', 'metal', 0],
  [63, 'Eu', 'Europium', 'solid', 'metal', 0],
  [64, 'Gd', 'Gadolinium', 'solid', 'metal', 0],
  [65, 'Tb', 'Terbium', 'solid', 'metal', 0],
  [66, 'Dy', 'Dysprosium', 'solid', 'metal', 0],
  [67, 'Ho', 'Holmium', 'solid', 'metal', 0],
  [68, 'Er', 'Erbium', 'solid', 'metal', 0],
  [69, 'Tm', 'Thulium', 'solid', 'metal', 0],
  [70, 'Yb', 'Ytterbium', 'solid', 'metal', 0],
  [71, 'Lu', 'Lutetium', 'solid', 'metal', 0],
  [72, 'Hf', 'Hafnium', 'solid', 'metal', 0],
  [73, 'Ta', 'Tantalum', 'solid', 'metal', 0],
  [74, 'W', 'Tungsten', 'solid', 'metal', 1, 'Wolfram'],
  [75, 'Re', 'Rhenium', 'solid', 'metal', 0],
  [76, 'Os', 'Osmium', 'solid', 'metal', 0],
  [77, 'Ir', 'Iridium', 'solid', 'metal', 0],
  [78, 'Pt', 'Platinum', 'solid', 'metal', 1],
  [79, 'Au', 'Gold', 'solid', 'metal', 1],
  [80, 'Hg', 'Mercury', 'liquid', 'metal', 1],
  [81, 'Tl', 'Thallium', 'solid', 'metal', 0],
  [82, 'Pb', 'Lead', 'solid', 'metal', 1],
  [83, 'Bi', 'Bismuth', 'solid', 'metal', 1],
  [84, 'Po', 'Polonium', 'solid', 'metal', 0],
  [85, 'At', 'Astatine', 'solid', 'metalloid', 0],
  [86, 'Rn', 'Radon', 'gas', 'noble', 1],
  [87, 'Fr', 'Francium', 'solid', 'metal', 0],
  [88, 'Ra', 'Radium', 'solid', 'metal', 1],
  [89, 'Ac', 'Actinium', 'solid', 'metal', 0],
  [90, 'Th', 'Thorium', 'solid', 'metal', 1],
  [91, 'Pa', 'Protactinium', 'solid', 'metal', 0],
  [92, 'U', 'Uranium', 'solid', 'metal', 1],
  [93, 'Np', 'Neptunium', 'solid', 'metal', 0],
  [94, 'Pu', 'Plutonium', 'solid', 'metal', 1],
  [95, 'Am', 'Americium', 'solid', 'metal', 0],
  [96, 'Cm', 'Curium', 'solid', 'metal', 0],
  [97, 'Bk', 'Berkelium', 'solid', 'metal', 0],
  [98, 'Cf', 'Californium', 'solid', 'metal', 0],
  [99, 'Es', 'Einsteinium', 'solid', 'metal', 0],
  [100, 'Fm', 'Fermium', 'solid', 'metal', 0],
  [101, 'Md', 'Mendelevium', 'solid', 'metal', 0],
  [102, 'No', 'Nobelium', 'solid', 'metal', 0],
  [103, 'Lr', 'Lawrencium', 'solid', 'metal', 0],
  [104, 'Rf', 'Rutherfordium', 'solid', 'metal', 0],
  [105, 'Db', 'Dubnium', 'solid', 'metal', 0],
  [106, 'Sg', 'Seaborgium', 'solid', 'metal', 0],
  [107, 'Bh', 'Bohrium', 'solid', 'metal', 0],
  [108, 'Hs', 'Hassium', 'solid', 'metal', 0],
  [109, 'Mt', 'Meitnerium', 'solid', 'metal', 0],
  [110, 'Ds', 'Darmstadtium', 'solid', 'metal', 0],
  [111, 'Rg', 'Roentgenium', 'solid', 'metal', 0],
  [112, 'Cn', 'Copernicium', 'solid', 'metal', 0],
  [113, 'Nh', 'Nihonium', 'solid', 'metal', 0],
  [114, 'Fl', 'Flerovium', 'solid', 'metal', 0],
  [115, 'Mc', 'Moscovium', 'solid', 'metal', 0],
  [116, 'Lv', 'Livermorium', 'solid', 'metal', 0],
  [117, 'Ts', 'Tennessine', 'solid', 'metalloid', 0],
  [118, 'Og', 'Oganesson', 'solid', 'noble', 0],
]

export const ELEMENTS = rawElements.map(([num, symbol, name, state, group, fame, ...aliases]) => ({
  name,
  aliases,
  symbol,
  num,
  state,
  group,
  fame,
}))

// [name, region, coastal, canada, mexico, orig13, westMiss, fame]
const rawStates = [
  ['Alabama', 'South', 1, 0, 0, 0, 0, 1],
  ['Alaska', 'West', 1, 1, 0, 0, 1, 1],
  ['Arizona', 'West', 0, 0, 1, 0, 1, 1],
  ['Arkansas', 'South', 0, 0, 0, 0, 1, 1],
  ['California', 'West', 1, 0, 1, 0, 1, 1],
  ['Colorado', 'West', 0, 0, 0, 0, 1, 1],
  ['Connecticut', 'Northeast', 1, 0, 0, 1, 0, 1],
  ['Delaware', 'South', 1, 0, 0, 1, 0, 1],
  ['Florida', 'South', 1, 0, 0, 0, 0, 1],
  ['Georgia', 'South', 1, 0, 0, 1, 0, 1],
  ['Hawaii', 'West', 1, 0, 0, 0, 1, 1],
  ['Idaho', 'West', 0, 1, 0, 0, 1, 1],
  ['Illinois', 'Midwest', 0, 0, 0, 0, 0, 1],
  ['Indiana', 'Midwest', 0, 0, 0, 0, 0, 1],
  ['Iowa', 'Midwest', 0, 0, 0, 0, 1, 1],
  ['Kansas', 'Midwest', 0, 0, 0, 0, 1, 1],
  ['Kentucky', 'South', 0, 0, 0, 0, 0, 1],
  ['Louisiana', 'South', 1, 0, 0, 0, 1, 1],
  ['Maine', 'Northeast', 1, 1, 0, 0, 0, 1],
  ['Maryland', 'South', 1, 0, 0, 1, 0, 1],
  ['Massachusetts', 'Northeast', 1, 0, 0, 1, 0, 1],
  ['Michigan', 'Midwest', 0, 1, 0, 0, 0, 1],
  ['Minnesota', 'Midwest', 0, 1, 0, 0, 1, 1],
  ['Mississippi', 'South', 1, 0, 0, 0, 0, 1],
  ['Missouri', 'Midwest', 0, 0, 0, 0, 1, 1],
  ['Montana', 'West', 0, 1, 0, 0, 1, 1],
  ['Nebraska', 'Midwest', 0, 0, 0, 0, 1, 1],
  ['Nevada', 'West', 0, 0, 0, 0, 1, 1],
  ['New Hampshire', 'Northeast', 1, 1, 0, 1, 0, 1],
  ['New Jersey', 'Northeast', 1, 0, 0, 1, 0, 1],
  ['New Mexico', 'West', 0, 0, 1, 0, 1, 1],
  ['New York', 'Northeast', 1, 1, 0, 1, 0, 1],
  ['North Carolina', 'South', 1, 0, 0, 1, 0, 1],
  ['North Dakota', 'Midwest', 0, 1, 0, 0, 1, 1],
  ['Ohio', 'Midwest', 0, 1, 0, 0, 0, 1],
  ['Oklahoma', 'South', 0, 0, 0, 0, 1, 1],
  ['Oregon', 'West', 1, 0, 0, 0, 1, 1],
  ['Pennsylvania', 'Northeast', 0, 1, 0, 1, 0, 1],
  ['Rhode Island', 'Northeast', 1, 0, 0, 1, 0, 1],
  ['South Carolina', 'South', 1, 0, 0, 1, 0, 1],
  ['South Dakota', 'Midwest', 0, 0, 0, 0, 1, 1],
  ['Tennessee', 'South', 0, 0, 0, 0, 0, 1],
  ['Texas', 'South', 1, 0, 1, 0, 1, 1],
  ['Utah', 'West', 0, 0, 0, 0, 1, 1],
  ['Vermont', 'Northeast', 0, 1, 0, 0, 0, 1],
  ['Virginia', 'South', 1, 0, 0, 1, 0, 1],
  ['Washington', 'West', 1, 1, 0, 0, 1, 1],
  ['West Virginia', 'South', 0, 0, 0, 0, 0, 1],
  ['Wisconsin', 'Midwest', 0, 0, 0, 0, 0, 1],
  ['Wyoming', 'West', 0, 0, 0, 0, 1, 1],
]

const ATLANTIC_STATES = new Set([
  'Maine', 'New Hampshire', 'Massachusetts', 'Rhode Island', 'Connecticut', 'New York', 'New Jersey',
  'Delaware', 'Maryland', 'Virginia', 'North Carolina', 'South Carolina', 'Georgia', 'Florida',
])
const GULF_STATES = new Set(['Florida', 'Alabama', 'Mississippi', 'Louisiana', 'Texas'])
const PACIFIC_STATES = new Set(['California', 'Oregon', 'Washington', 'Alaska', 'Hawaii'])

export const STATES = rawStates.map(([name, region, coastal, canada, mexico, orig13, westMiss, fame]) => ({
  name,
  aliases: [name + ' State'],
  region,
  coastal: !!coastal,
  atlantic: ATLANTIC_STATES.has(name),
  gulf: GULF_STATES.has(name),
  pacific: PACIFIC_STATES.has(name),
  canada: !!canada,
  mexico: !!mexico,
  orig13: !!orig13,
  westMiss: !!westMiss,
  fame,
}))

// [name, cls, water, land, fly, legs, warm, fame, ...aliases]
// cls: 'mammal' | 'bird' | 'reptile' | 'fish' | 'amphibian' | 'invertebrate'
const rawAnimals = [
  // Mammals
  ['Lion', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Tiger', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Elephant', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Giraffe', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Zebra', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Cheetah', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Leopard', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Jaguar', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Wolf', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Fox', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Bear', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Polar Bear', 'mammal', 1, 1, 0, 4, 1, 1],
  ['Panda', 'mammal', 0, 1, 0, 4, 1, 1, 'Giant Panda'],
  ['Koala', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Kangaroo', 'mammal', 0, 1, 0, 2, 1, 1],
  ['Wombat', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Gorilla', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Chimpanzee', 'mammal', 0, 1, 0, 4, 1, 1, 'Chimp'],
  ['Orangutan', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Baboon', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Lemur', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Sloth', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Hippopotamus', 'mammal', 1, 1, 0, 4, 1, 1, 'Hippo'],
  ['Rhinoceros', 'mammal', 0, 1, 0, 4, 1, 1, 'Rhino'],
  ['Horse', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Donkey', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Camel', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Llama', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Alpaca', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Deer', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Moose', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Elk', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Bison', 'mammal', 0, 1, 0, 4, 1, 1, 'Buffalo'],
  ['Yak', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Goat', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Sheep', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Cow', 'mammal', 0, 1, 0, 4, 1, 1, 'Cattle'],
  ['Pig', 'mammal', 0, 1, 0, 4, 1, 1, 'Hog'],
  ['Boar', 'mammal', 0, 1, 0, 4, 1, 1, 'Wild Boar'],
  ['Dog', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Cat', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Rabbit', 'mammal', 0, 1, 0, 4, 1, 1, 'Bunny'],
  ['Hare', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Squirrel', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Beaver', 'mammal', 1, 1, 0, 4, 1, 1],
  ['Otter', 'mammal', 1, 1, 0, 4, 1, 1],
  ['Badger', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Raccoon', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Skunk', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Hedgehog', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Porcupine', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Hamster', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Mouse', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Rat', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Mole', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Hyena', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Meerkat', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Mongoose', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Coyote', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Jackal', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Bat', 'mammal', 0, 1, 1, 2, 1, 1],
  ['Dolphin', 'mammal', 1, 0, 0, 0, 1, 1],
  ['Whale', 'mammal', 1, 0, 0, 0, 1, 1],
  ['Blue Whale', 'mammal', 1, 0, 0, 0, 1, 1],
  ['Orca', 'mammal', 1, 0, 0, 0, 1, 1, 'Killer Whale'],
  ['Narwhal', 'mammal', 1, 0, 0, 0, 1, 1],
  ['Beluga', 'mammal', 1, 0, 0, 0, 1, 1, 'Beluga Whale'],
  ['Manatee', 'mammal', 1, 0, 0, 0, 1, 1],
  ['Porpoise', 'mammal', 1, 0, 0, 0, 1, 0],
  ['Seal', 'mammal', 1, 1, 0, 0, 1, 1],
  ['Walrus', 'mammal', 1, 1, 0, 0, 1, 1],
  ['Sea Lion', 'mammal', 1, 1, 0, 0, 1, 1],
  ['Platypus', 'mammal', 1, 1, 0, 4, 1, 1],
  ['Armadillo', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Anteater', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Tapir', 'mammal', 1, 1, 0, 4, 1, 0],
  ['Capybara', 'mammal', 1, 1, 0, 4, 1, 1],
  ['Wolverine', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Ferret', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Mink', 'mammal', 1, 1, 0, 4, 1, 0],
  ['Okapi', 'mammal', 0, 1, 0, 4, 1, 0],
  ['Pangolin', 'mammal', 0, 1, 0, 4, 1, 1],
  ['Aardvark', 'mammal', 0, 1, 0, 4, 1, 0],
  // Birds
  ['Eagle', 'bird', 0, 1, 1, 2, 1, 1],
  ['Hawk', 'bird', 0, 1, 1, 2, 1, 1],
  ['Falcon', 'bird', 0, 1, 1, 2, 1, 1],
  ['Owl', 'bird', 0, 1, 1, 2, 1, 1],
  ['Crow', 'bird', 0, 1, 1, 2, 1, 1],
  ['Raven', 'bird', 0, 1, 1, 2, 1, 1],
  ['Parrot', 'bird', 0, 1, 1, 2, 1, 1],
  ['Toucan', 'bird', 0, 1, 1, 2, 1, 1],
  ['Flamingo', 'bird', 1, 1, 1, 2, 1, 1],
  ['Pelican', 'bird', 1, 1, 1, 2, 1, 1],
  ['Swan', 'bird', 1, 1, 1, 2, 1, 1],
  ['Duck', 'bird', 1, 1, 1, 2, 1, 1],
  ['Goose', 'bird', 1, 1, 1, 2, 1, 1],
  ['Seagull', 'bird', 1, 1, 1, 2, 1, 1, 'Gull'],
  ['Albatross', 'bird', 1, 1, 1, 2, 1, 1],
  ['Stork', 'bird', 1, 1, 1, 2, 1, 1],
  ['Heron', 'bird', 1, 1, 1, 2, 1, 1],
  ['Pigeon', 'bird', 0, 1, 1, 2, 1, 1, 'Dove'],
  ['Sparrow', 'bird', 0, 1, 1, 2, 1, 1],
  ['Robin', 'bird', 0, 1, 1, 2, 1, 1],
  ['Woodpecker', 'bird', 0, 1, 1, 2, 1, 1],
  ['Hummingbird', 'bird', 0, 1, 1, 2, 1, 1],
  ['Peacock', 'bird', 0, 1, 1, 2, 1, 1],
  ['Chicken', 'bird', 0, 1, 0, 2, 1, 1],
  ['Turkey', 'bird', 0, 1, 1, 2, 1, 1],
  ['Penguin', 'bird', 1, 1, 0, 2, 1, 1],
  ['Ostrich', 'bird', 0, 1, 0, 2, 1, 1],
  ['Emu', 'bird', 0, 1, 0, 2, 1, 1],
  ['Kiwi', 'bird', 0, 1, 0, 2, 1, 1],
  ['Cassowary', 'bird', 0, 1, 0, 2, 1, 0],
  ['Vulture', 'bird', 0, 1, 1, 2, 1, 1],
  ['Puffin', 'bird', 1, 1, 1, 2, 1, 1],
  ['Condor', 'bird', 0, 1, 1, 2, 1, 0],
  ['Magpie', 'bird', 0, 1, 1, 2, 1, 1],
  ['Kingfisher', 'bird', 1, 1, 1, 2, 1, 1],
  // Reptiles
  ['Crocodile', 'reptile', 1, 1, 0, 4, 0, 1, 'Croc'],
  ['Alligator', 'reptile', 1, 1, 0, 4, 0, 1, 'Gator'],
  ['Cobra', 'reptile', 0, 1, 0, 0, 0, 1],
  ['Python', 'reptile', 0, 1, 0, 0, 0, 1],
  ['Viper', 'reptile', 0, 1, 0, 0, 0, 1],
  ['Rattlesnake', 'reptile', 0, 1, 0, 0, 0, 1],
  ['Anaconda', 'reptile', 1, 1, 0, 0, 0, 1],
  ['Mamba', 'reptile', 0, 1, 0, 0, 0, 1, 'Black Mamba'],
  ['Gecko', 'reptile', 0, 1, 0, 4, 0, 1],
  ['Iguana', 'reptile', 0, 1, 0, 4, 0, 1],
  ['Chameleon', 'reptile', 0, 1, 0, 4, 0, 1],
  ['Komodo Dragon', 'reptile', 0, 1, 0, 4, 0, 1],
  ['Turtle', 'reptile', 1, 1, 0, 4, 0, 1],
  ['Tortoise', 'reptile', 0, 1, 0, 4, 0, 1],
  ['Sea Turtle', 'reptile', 1, 0, 0, 4, 0, 1],
  // Amphibians
  ['Frog', 'amphibian', 1, 1, 0, 4, 0, 1],
  ['Toad', 'amphibian', 0, 1, 0, 4, 0, 1],
  ['Salamander', 'amphibian', 1, 1, 0, 4, 0, 1],
  ['Newt', 'amphibian', 1, 1, 0, 4, 0, 1],
  ['Axolotl', 'amphibian', 1, 0, 0, 4, 0, 1],
  // Fish
  ['Shark', 'fish', 1, 0, 0, 0, 0, 1],
  ['Salmon', 'fish', 1, 0, 0, 0, 0, 1],
  ['Tuna', 'fish', 1, 0, 0, 0, 0, 1],
  ['Trout', 'fish', 1, 0, 0, 0, 0, 1],
  ['Clownfish', 'fish', 1, 0, 0, 0, 0, 1],
  ['Goldfish', 'fish', 1, 0, 0, 0, 0, 1],
  ['Swordfish', 'fish', 1, 0, 0, 0, 0, 1],
  ['Catfish', 'fish', 1, 0, 0, 0, 0, 1],
  ['Seahorse', 'fish', 1, 0, 0, 0, 0, 1],
  ['Stingray', 'fish', 1, 0, 0, 0, 0, 1],
  ['Piranha', 'fish', 1, 0, 0, 0, 0, 1],
  ['Eel', 'fish', 1, 0, 0, 0, 0, 1],
  ['Barracuda', 'fish', 1, 0, 0, 0, 0, 1],
  ['Manta Ray', 'fish', 1, 0, 0, 0, 0, 1],
  // Invertebrates
  ['Octopus', 'invertebrate', 1, 0, 0, 0, 0, 1],
  ['Squid', 'invertebrate', 1, 0, 0, 0, 0, 1],
  ['Jellyfish', 'invertebrate', 1, 0, 0, 0, 0, 1],
  ['Starfish', 'invertebrate', 1, 0, 0, 0, 0, 1, 'Sea Star'],
  ['Snail', 'invertebrate', 0, 1, 0, 0, 0, 1],
  ['Slug', 'invertebrate', 0, 1, 0, 0, 0, 1],
  ['Ant', 'invertebrate', 0, 1, 0, 6, 0, 1],
  ['Bee', 'invertebrate', 0, 1, 1, 6, 0, 1, 'Honeybee'],
  ['Wasp', 'invertebrate', 0, 1, 1, 6, 0, 1],
  ['Butterfly', 'invertebrate', 0, 1, 1, 6, 0, 1],
  ['Moth', 'invertebrate', 0, 1, 1, 6, 0, 1],
  ['Beetle', 'invertebrate', 0, 1, 1, 6, 0, 1],
  ['Mosquito', 'invertebrate', 0, 1, 1, 6, 0, 1],
  ['Dragonfly', 'invertebrate', 0, 1, 1, 6, 0, 1],
  ['Grasshopper', 'invertebrate', 0, 1, 1, 6, 0, 1],
  ['Ladybug', 'invertebrate', 0, 1, 1, 6, 0, 1, 'Ladybird'],
]

export const ANIMALS = rawAnimals.map(([name, cls, water, land, fly, legs, warm, fame, ...aliases]) => ({
  name,
  aliases,
  cls,
  water: !!water,
  land: !!land,
  fly: !!fly,
  legs,
  warm: !!warm,
  fame,
}))
