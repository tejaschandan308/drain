// Editor-assigned rarity. These tiers are a judgement call about how quickly an
// answer comes to mind. They are not measured from what players typed.
const list = s => new Set(s.split(',').map(x => x.trim()))

const OBVIOUS = {
  countries: list("United States,Canada,Mexico,Brazil,Argentina,United Kingdom,France,Germany,Italy,Spain,Portugal,Netherlands,Greece,Russia,China,Japan,India,Australia,Egypt,South Africa,Nigeria,Kenya,Turkey,Switzerland,Sweden,Norway,Ireland,South Korea,Thailand,Saudi Arabia,Pakistan,Indonesia,Poland,New Zealand,Vietnam"),
  capitals: list("London,Paris,Berlin,Rome,Madrid,Lisbon,Amsterdam,Athens,Moscow,Beijing,Tokyo,New Delhi,Canberra,Cairo,Washington, D.C.,Washington D.C.,Ottawa,Mexico City,Dublin,Bangkok,Seoul,Stockholm,Oslo,Vienna,Brussels,Buenos Aires,Copenhagen"),
  candy: list("Snickers,M&M's,Twix,Kit Kat,Reese's Peanut Butter Cups,Skittles,Starburst,Hershey's Bar,Sour Patch Kids,Twizzlers,Milky Way"),
  food: list("McDonald's,Burger King,Wendy's,Taco Bell,KFC,Subway,Chick-fil-A,Starbucks,Domino's,Pizza Hut,Chipotle,Dunkin'"),
  toons: list("Frozen,The Lion King,Toy Story,Moana,Finding Nemo,Cinderella,Aladdin,Snow White and the Seven Dwarfs,Cars,The Little Mermaid,Beauty and the Beast,Up,Encanto"),
  nba: list("Lakers,Celtics,Warriors,Bulls,Knicks,Heat"),
  cars: list("Ford,Toyota,Honda,BMW,Tesla,Chevrolet,Mercedes-Benz,Audi,Volkswagen,Ferrari,Nissan,Lamborghini,Porsche"),
  sports: list("Soccer,Basketball,Baseball,Tennis,American Football,Golf,Swimming,Ice Hockey,Volleyball,Running,Boxing,Cricket"),
  produce: list("Apple,Banana,Orange,Carrot,Potato,Tomato,Strawberry,Grape,Onion,Lemon,Broccoli,Lettuce,Watermelon"),
  marvel: list("Iron Man,Captain America,Thor,Hulk,Spider-Man,Black Widow,Thanos,Wolverine,Deadpool,Loki,Black Panther"),
  pokemon: list("Pikachu,Charizard,Bulbasaur,Squirtle,Charmander,Mewtwo,Mew,Eevee,Snorlax,Jigglypuff,Gengar,Meowth,Psyduck,Blastoise,Magikarp"),
  dogs: list("Labrador Retriever,Golden Retriever,German Shepherd,Poodle,Bulldog,Beagle,Chihuahua,Pug,Dachshund,Siberian Husky,Dalmatian,Rottweiler"),
  presidents: list("George Washington,Abraham Lincoln,Barack Obama,Donald Trump,Joe Biden,John F. Kennedy,Bill Clinton,George W. Bush,Ronald Reagan,Thomas Jefferson,Richard Nixon"),
  ipl: list("Virat Kohli,MS Dhoni,Rohit Sharma,Sachin Tendulkar,Jasprit Bumrah,Chris Gayle,AB de Villiers,Hardik Pandya,Ravindra Jadeja,Rishabh Pant,Shubman Gill"),
  states: list("California,Texas,Florida,New York,Alaska,Hawaii,Washington,Illinois,Georgia,Arizona,Colorado,Nevada"),
  animals: list("Lion,Tiger,Elephant,Giraffe,Zebra,Cheetah,Wolf,Fox,Bear,Panda,Koala,Kangaroo,Gorilla,Horse,Deer,Goat,Sheep,Cow,Pig,Dog,Cat,Rabbit,Squirrel,Mouse,Rat,Dolphin,Whale,Seal,Bat,Eagle,Owl,Crow,Parrot,Duck,Goose,Chicken,Penguin,Pigeon,Crocodile,Snail,Turtle,Frog,Shark,Salmon,Octopus,Ant,Bee,Butterfly,Mosquito,Cobra"),
}
// Added to the datasets' own "less known" flag, which is thin for these two.
const RARE = {
  states: list("Delaware,Rhode Island,Vermont,New Hampshire,Nebraska,Idaho,North Dakota,South Dakota,Wyoming,Iowa,Arkansas,West Virginia,Connecticut,Maryland"),
  animals: list("Wombat,Baboon,Yak,Hare,Badger,Mongoose,Jackal,Narwhal,Beluga,Manatee,Anteater,Wolverine,Ferret,Pangolin,Capybara,Albatross,Stork,Heron,Kingfisher,Magpie,Mamba,Viper,Gecko,Newt,Axolotl,Salamander,Trout,Barracuda,Eel,Manta Ray,Slug,Moth,Komodo Dragon,Puffin,Emu,Platypus"),
}

// Tone only. The tier picks the joke and the sound, and tier 2 earns a gem.
export const LINES = [
  ['Everyone said that one.', 'Bold. No, wait. The other one.', 'Your aunt got that too.', 'Safe. Very safe.'],
  ['Respectable.', 'Now we are getting somewhere.', 'He felt that one.', 'Good hands.'],
  ['Who even knows that?', 'Show-off.', 'Say that one at parties.', 'Where did that come from?'],
]

export function tierOf(categoryId, item) {
  if (OBVIOUS[categoryId]?.has(item.name)) return 0
  if (item.fame !== 1 || RARE[categoryId]?.has(item.name)) return 2
  return 1
}

// Six rounds add up to 100. Mistakes cost lives, not points. Only the hint does.
export const POINTS = [5, 10, 15, 20, 25, 25]
export const HINT_COST = 5

export const RANKS = [
  {name: 'Dust', roast: 'He never stood a chance.'},
  {name: 'Soot', roast: 'You wipe this off a window.'},
  {name: 'Charcoal', roast: 'Useful at a barbecue. That is about it.'},
  {name: 'Coal', roast: 'Started as coal. Ended as coal.'},
  {name: 'Anthracite', roast: 'That is posh coal. It is still coal.'},
  {name: 'Graphite', roast: 'One round off a diamond. You are a pencil.'},
  {name: 'Rough diamond', roast: 'You made it out. You also skipped a bit.'},
  {name: 'Diamond', roast: 'Pressure looks good on you.'},
  {name: 'Flawless diamond', roast: 'Not a single slip. Send this to someone.'},
]
// answered: rounds with a right answer. reached: rounds got through, skips included.
export function rankOf({answered, reached, livesLeft, hintsUsed}) {
  if (reached < 6) return answered
  if (answered < 6) return 6
  return livesLeft === 3 && !hintsUsed ? 8 : 7
}
