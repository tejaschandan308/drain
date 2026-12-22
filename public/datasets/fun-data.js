// Pop culture categories. Facts are hand entered. '?' marks a judgement call or
// a disputed fact, and the rules always settle those in the player's favour.
const flag = c => (c === '?' ? null : c === '1')
const rows = text => text.trim().split('\n').map(line => {
  const [names, ...rest] = line.split('|').map(s => s.trim())
  const [name, ...aliases] = names.split(';').map(s => s.trim())
  return {name, aliases, rest}
})

// title;aliases | year | studio | animal is the star | sequel | character's name in title | well known
export const TOONS = rows(`
Snow White and the Seven Dwarfs;Snow White|1937|D|0|0|1|1
Pinocchio|1940|D|0|0|1|1
Fantasia|1940|D|?|0|0|1
Dumbo|1941|D|1|0|1|1
Bambi|1942|D|1|0|1|1
Saludos Amigos|1943|D|?|0|0|0
The Three Caballeros;Three Caballeros|1945|D|1|0|0|0
Make Mine Music|1946|D|0|0|0|0
Fun and Fancy Free|1947|D|?|0|0|0
Melody Time|1948|D|0|0|0|0
The Adventures of Ichabod and Mr. Toad;Ichabod and Mr Toad|1949|D|?|0|1|0
Cinderella|1950|D|0|0|1|1
Alice in Wonderland|1951|D|0|0|1|1
Peter Pan|1953|D|0|0|1|1
Lady and the Tramp|1955|D|1|0|1|1
Sleeping Beauty|1959|D|0|0|?|1
One Hundred and One Dalmatians;101 Dalmatians;A Hundred and One Dalmatians|1961|D|1|0|0|1
The Sword in the Stone|1963|D|0|0|0|1
The Jungle Book|1967|D|?|0|0|1
The Aristocats;Aristocats|1970|D|1|0|0|1
Robin Hood|1973|D|1|0|1|1
The Many Adventures of Winnie the Pooh|1977|D|?|0|1|0
The Rescuers|1977|D|1|0|0|0
The Fox and the Hound|1981|D|1|0|0|1
The Black Cauldron|1985|D|0|0|0|0
The Great Mouse Detective;Basil the Great Mouse Detective|1986|D|1|0|0|0
Oliver & Company|1988|D|1|0|1|0
The Little Mermaid|1989|D|?|0|0|1
The Rescuers Down Under|1990|D|1|1|0|0
Beauty and the Beast|1991|D|0|0|?|1
Aladdin|1992|D|0|0|1|1
The Lion King;Lion King|1994|D|1|0|0|1
Pocahontas|1995|D|0|0|1|1
The Hunchback of Notre Dame|1996|D|0|0|0|1
Hercules|1997|D|0|0|1|1
Mulan|1998|D|0|0|1|1
Tarzan|1999|D|0|0|1|1
Fantasia 2000|1999|D|0|1|0|0
Dinosaur|2000|D|1|0|0|0
The Emperor's New Groove|2000|D|?|0|0|1
Atlantis: The Lost Empire;Atlantis|2001|D|0|0|0|1
Lilo & Stitch|2002|D|0|0|1|1
Treasure Planet|2002|D|0|0|0|1
Brother Bear|2003|D|?|0|0|1
Home on the Range|2004|D|1|0|0|0
Chicken Little|2005|D|1|0|1|1
Meet the Robinsons|2007|D|0|0|?|0
Bolt|2008|D|1|0|1|1
The Princess and the Frog;Princess and the Frog|2009|D|?|0|0|1
Tangled|2010|D|0|0|0|1
Winnie the Pooh|2011|D|?|?|1|0
Wreck-It Ralph|2012|D|0|0|1|1
Frozen|2013|D|0|0|0|1
Big Hero 6|2014|D|0|0|0|1
Zootopia;Zootropolis|2016|D|1|0|0|1
Moana;Vaiana|2016|D|0|0|1|1
Ralph Breaks the Internet;Wreck-It Ralph 2|2018|D|0|1|1|1
Frozen II;Frozen 2|2019|D|0|1|0|1
Raya and the Last Dragon;Raya|2021|D|0|0|1|1
Encanto|2021|D|0|0|0|1
Strange World|2022|D|0|0|0|0
Wish|2023|D|0|0|0|1
Moana 2|2024|D|0|1|1|1
Zootopia 2;Zootropolis 2|2025|D|1|1|0|1
Hexed|2026|D|0|0|0|0
Toy Story|1995|P|0|0|0|1
A Bug's Life|1998|P|1|0|0|1
Toy Story 2|1999|P|0|1|0|1
Monsters, Inc.;Monsters Inc|2001|P|0|0|0|1
Finding Nemo|2003|P|1|0|1|1
The Incredibles;Incredibles|2004|P|0|0|?|1
Cars|2006|P|0|0|0|1
Ratatouille|2007|P|1|0|0|1
WALL-E;Wall E|2008|P|0|0|1|1
Up|2009|P|0|0|0|1
Toy Story 3|2010|P|0|1|0|1
Cars 2|2011|P|0|1|0|1
Brave|2012|P|0|0|0|1
Monsters University|2013|P|0|1|0|1
Inside Out|2015|P|0|0|0|1
The Good Dinosaur|2015|P|1|0|0|0
Finding Dory|2016|P|1|1|1|1
Cars 3|2017|P|0|1|0|1
Coco|2017|P|0|0|1|1
Incredibles 2;The Incredibles 2|2018|P|0|1|?|1
Toy Story 4|2019|P|0|1|0|1
Onward|2020|P|0|0|0|0
Soul|2020|P|0|0|0|1
Luca|2021|P|?|0|1|0
Turning Red|2022|P|?|0|0|1
Lightyear|2022|P|0|?|1|0
Elemental|2023|P|0|0|0|1
Inside Out 2|2024|P|0|1|0|1
Elio|2025|P|0|0|1|0
Hoppers|2026|P|?|0|0|0
Toy Story 5|2026|P|0|1|0|1
`).map(({name, aliases, rest: [year, studio, animal, sequel, named, fame]}) => ({
  name, aliases, year: +year, pixar: studio === 'P', animal: flag(animal), sequel: flag(sequel), named: flag(named), fame: +fame,
}))

// name;aliases | main food | year started | started in California | person's name in it | well known
export const CHAINS = rows(`
McDonald's;Maccas;Mickey D's|burger|1940|1|1|1
Burger King;Hungry Jack's|burger|1953|0|0|1
Wendy's|burger|1969|0|1|1
Taco Bell|mexican|1962|1|?|1
KFC;Kentucky Fried Chicken|chicken|1952|0|0|1
Subway|sandwich|1965|0|0|1
Chick-fil-A|chicken|1946|0|0|1
Popeyes;Popeyes Louisiana Kitchen|chicken|1972|0|?|1
Arby's|sandwich|1964|0|0|1
Sonic;Sonic Drive-In|burger|1953|0|0|1
Dairy Queen;DQ|sweet|1940|0|0|1
Jack in the Box|burger|1951|1|1|1
Carl's Jr.;Carls Junior|burger|1941|1|1|1
Hardee's|burger|1960|0|1|1
White Castle|burger|1921|0|0|1
In-N-Out;In-N-Out Burger|burger|1948|1|0|1
Five Guys;5 Guys|burger|1986|0|0|1
Shake Shack|burger|2004|0|0|1
Whataburger|burger|1950|0|0|1
Culver's|burger|1984|0|1|0
Krystal|burger|1932|0|?|0
Checkers|burger|1985|0|0|0
Rally's|burger|1986|0|0|0
A&W|burger|1919|1|0|0
Steak 'n Shake;Steak and Shake|burger|1934|0|0|0
Freddy's;Freddy's Frozen Custard|burger|2002|0|1|0
Smashburger|burger|2007|0|0|0
Fatburger|burger|1947|1|0|0
Wingstop|chicken|1994|0|0|1
Raising Cane's;Canes;Raising Canes|chicken|1996|0|?|1
Zaxby's;Zaxbys|chicken|1990|0|?|0
Bojangles|chicken|1977|0|?|0
Church's;Church's Chicken;Church's Texas Chicken|chicken|1952|0|1|0
El Pollo Loco|chicken|1974|?|0|0
Dave's Hot Chicken|chicken|2017|1|1|0
Boston Market|chicken|1984|0|0|0
Jollibee|chicken|1978|0|0|0
Chipotle|mexican|1993|0|0|1
Qdoba|mexican|1995|0|0|0
Del Taco|mexican|1964|1|0|0
Moe's;Moe's Southwest Grill|mexican|2000|0|1|0
Domino's;Dominos Pizza|pizza|1960|0|0|1
Pizza Hut|pizza|1958|0|0|1
Papa John's;Papa Johns|pizza|1984|0|1|1
Little Caesars|pizza|1959|0|?|1
Papa Murphy's|pizza|?|0|1|0
Sbarro|pizza|1956|0|1|0
Jimmy John's|sandwich|1983|0|1|1
Jersey Mike's|sandwich|1956|0|1|1
Quiznos|sandwich|1981|0|0|0
Firehouse Subs|sandwich|1994|0|0|0
Panera Bread;Panera|sandwich|1987|0|0|1
Potbelly|sandwich|1977|0|0|0
Blimpie|sandwich|1964|0|0|0
Schlotzsky's|sandwich|1971|0|?|0
Panda Express|asian|1983|1|0|1
Starbucks|sweet|1971|0|?|1
Dunkin';Dunkin Donuts|sweet|1950|0|0|1
Krispy Kreme|sweet|1937|0|0|1
Tim Hortons|sweet|1964|0|1|1
Cinnabon|sweet|1985|0|0|1
Auntie Anne's|sweet|1988|0|1|1
Wetzel's Pretzels|sweet|1994|1|1|0
Baskin-Robbins|sweet|1945|1|1|1
Cold Stone Creamery;Cold Stone|sweet|1988|0|0|0
Dutch Bros|sweet|1992|0|0|0
Crumbl;Crumbl Cookies|sweet|2017|0|0|0
Long John Silver's|seafood|1969|0|1|0
Captain D's|seafood|1969|0|0|0
Wienerschnitzel|hot dog|1961|1|0|0
Nathan's Famous;Nathans|hot dog|1916|0|1|0
Cook Out|burger|1989|0|0|0
`).map(({name, aliases, rest: [food, year, cali, person, fame]}) => ({
  name, aliases, food, year: year === '?' ? null : +year, cali: flag(cali), person: flag(person), fame: +fame,
}))

// name;aliases | chocolate | nuts or peanut butter | caramel | fruity | sold as a bar | Hershey (US) | well known
export const CANDIES = rows(`
Snickers|1|1|1|0|1|0|1
M&M's;MMs;M&M|1|?|?|0|0|0|1
Twix|1|0|1|0|1|0|1
Milky Way|1|0|1|0|1|0|1
3 Musketeers;Three Musketeers|1|0|0|0|1|0|1
Kit Kat|1|0|0|0|1|1|1
Reese's Peanut Butter Cups;Reese's;Reeses Cups|1|1|0|0|0|1|1
Reese's Pieces|?|1|0|0|0|1|1
Hershey's Bar;Hershey's;Hershey Bar;Hershey's Milk Chocolate|1|0|0|0|1|1|1
Hershey's Kisses;Kisses;Hershey Kisses|1|?|0|0|0|1|1
Butterfinger|1|1|0|0|1|0|1
Baby Ruth|1|1|1|0|1|0|1
Almond Joy|1|1|0|0|1|1|1
Mounds|1|0|0|0|1|1|0
Heath;Heath Bar|1|1|?|0|1|1|0
Skor|1|?|?|0|1|1|0
PayDay;Pay Day|0|1|?|0|1|1|0
100 Grand;Hundred Grand|1|0|1|0|1|0|0
Take 5|1|1|1|0|1|1|0
Mr. Goodbar|1|1|0|0|1|1|0
Krackel|1|0|0|0|1|1|0
5th Avenue;Fifth Avenue|1|1|0|0|1|1|0
Whatchamacallit|1|1|1|0|1|1|0
Crunch;Nestle Crunch;Crunch Bar|1|0|0|0|1|0|1
Dove;Dove Chocolate|1|?|?|0|?|0|0
Toblerone|1|1|0|0|1|0|1
Ferrero Rocher|1|1|0|0|0|0|1
Lindor;Lindt;Lindor Truffles|1|?|?|0|0|0|1
Cadbury Creme Egg;Creme Egg|1|0|?|0|0|1|1
Rolo;Rolos|1|0|1|0|0|1|1
Caramello|1|0|1|0|1|1|0
Milk Duds|1|0|1|0|0|1|1
Whoppers|1|0|0|0|0|1|1
Junior Mints|1|0|0|0|0|0|1
York Peppermint Pattie;York;Peppermint Patty|1|0|0|0|0|1|1
Andes;Andes Mints|1|0|0|0|0|0|0
Raisinets|1|0|0|?|0|0|1
Goobers|1|1|0|0|0|0|0
Sno-Caps;Snowcaps|1|0|0|0|0|0|0
Charleston Chew|1|0|0|?|1|0|0
Tootsie Roll;Tootsie Rolls|?|0|0|0|?|0|1
Tootsie Pop;Tootsie Pops|?|0|0|1|0|0|1
Skittles|0|0|0|1|0|0|1
Starburst|0|0|0|1|0|0|1
Sour Patch Kids|0|0|0|1|0|0|1
Swedish Fish|0|0|0|1|0|0|1
Gummy Bears;Haribo;Goldbears;Haribo Gummy Bears|0|0|0|1|0|0|1
Gummy Worms|0|0|0|1|0|0|1
Twizzlers|0|0|0|1|0|1|1
Red Vines|0|0|0|1|0|0|0
Jolly Rancher;Jolly Ranchers|0|0|0|1|0|1|1
Nerds|0|0|0|1|0|0|1
SweeTarts;Sweet Tarts|0|0|0|1|0|0|1
Airheads|0|0|0|1|?|0|1
Laffy Taffy|0|0|0|1|?|0|1
Smarties|?|0|0|?|0|0|1
Runts|0|0|0|1|0|0|0
Dum Dums;Dum Dum Pops|0|0|0|1|0|0|1
Blow Pops;Blow Pop|0|0|0|1|0|0|1
Ring Pop;Ring Pops|0|0|0|1|0|0|1
Life Savers;Lifesavers|0|0|0|1|0|0|1
Mike and Ike|0|0|0|1|0|0|1
Hot Tamales|0|0|0|0|0|0|0
Red Hots|0|0|0|0|0|0|0
Dots|0|0|0|1|0|0|0
Lemonhead;Lemonheads|0|0|0|1|0|0|0
Warheads|0|0|0|1|0|0|1
Trolli|0|0|0|1|0|0|0
Jawbreaker;Jawbreakers;Gobstopper;Everlasting Gobstopper|0|0|0|1|0|0|1
Pez|0|0|0|1|0|0|1
Fun Dip|0|0|0|1|0|0|0
Pixy Stix|0|0|0|1|0|0|0
Now and Later|0|0|0|1|?|0|0
Peeps|0|0|0|0|0|0|1
Candy Corn|0|0|0|0|0|0|1
Werther's Original;Werther's|0|0|?|0|0|0|1
Sugar Babies|0|0|1|0|0|0|0
Cow Tales|0|0|1|0|?|0|0
Bit-O-Honey|0|1|0|0|?|0|0
Mary Jane|0|1|0|0|0|0|0
Big Hunk|0|1|0|0|1|0|0
Good & Plenty|0|0|0|0|0|1|0
`).map(({name, aliases, rest: [choc, nuts, caramel, fruity, bar, hershey, fame]}) => ({
  name, aliases, choc: flag(choc), nuts: flag(nuts), caramel: flag(caramel), fruity: flag(fruity), bar: flag(bar), hershey: flag(hershey), fame: +fame,
}))

// name | place | conference | state | state has a sea coast | animal | started 1980 or later | well known
export const NBA = rows(`
Hawks|Atlanta|E|Georgia|1|1|0|1
Celtics|Boston|E|Massachusetts|1|0|0|1
Nets|Brooklyn|E|New York|1|0|0|1
Hornets|Charlotte|E|North Carolina|1|1|1|0
Bulls|Chicago|E|Illinois|0|1|0|1
Cavaliers;Cavs|Cleveland|E|Ohio|0|0|0|1
Pistons|Detroit|E|Michigan|0|0|0|0
Pacers|Indiana|E|Indiana|0|0|0|0
Heat|Miami|E|Florida|1|0|1|1
Bucks|Milwaukee|E|Wisconsin|0|1|0|1
Knicks|New York|E|New York|1|0|0|1
Magic|Orlando|E|Florida|1|0|1|0
76ers;Sixers;Seventy Sixers|Philadelphia|E|Pennsylvania|?|0|0|1
Raptors|Toronto|E|Ontario|?|1|1|1
Wizards|Washington|E|Washington, D.C.|0|0|0|0
Mavericks;Mavs|Dallas|W|Texas|1|?|1|1
Nuggets|Denver|W|Colorado|0|0|0|1
Warriors|Golden State|W|California|1|0|0|1
Rockets|Houston|W|Texas|1|0|0|1
Clippers|Los Angeles|W|California|1|0|0|1
Lakers|Los Angeles|W|California|1|0|0|1
Grizzlies|Memphis|W|Tennessee|0|1|1|0
Timberwolves;Wolves|Minnesota|W|Minnesota|0|1|1|0
Pelicans|New Orleans|W|Louisiana|1|1|1|0
Thunder|Oklahoma City|W|Oklahoma|0|0|?|1
Suns|Phoenix|W|Arizona|0|0|0|1
Trail Blazers;Blazers|Portland|W|Oregon|1|0|0|0
Kings|Sacramento|W|California|1|0|0|0
Spurs|San Antonio|W|Texas|1|0|0|1
Jazz|Utah|W|Utah|0|0|0|0
`).map(({name, aliases, rest: [place, conf, state, coast, animal, late, fame]}) => ({
  name, aliases: [...aliases, `${place} ${name}`, ...(place === 'Los Angeles' ? [`LA ${name}`] : [])],
  place, east: conf === 'E', state, coast: flag(coast), animal: flag(animal), late: flag(late), fame: +fame,
}))

const set = s => new Set(s.split(',').map(x => x.trim()))
export const DRIVES_LEFT = set("United Kingdom,Ireland,Malta,Cyprus,India,Pakistan,Bangladesh,Nepal,Bhutan,Sri Lanka,Maldives,Thailand,Malaysia,Singapore,Indonesia,Brunei,Timor-Leste,Japan,Australia,New Zealand,Papua New Guinea,Fiji,Kiribati,Nauru,Samoa,Solomon Islands,Tonga,Tuvalu,South Africa,Namibia,Botswana,Zimbabwe,Zambia,Malawi,Mozambique,Tanzania,Kenya,Uganda,Lesotho,Eswatini,Mauritius,Seychelles,Jamaica,Barbados,Trinidad and Tobago,Bahamas,Antigua and Barbuda,Dominica,Grenada,Saint Kitts and Nevis,Saint Lucia,Saint Vincent and the Grenadines,Guyana,Suriname")
// Includes the countries hovering around the line, so nobody loses a life to a census.
export const OVER_40M = set("China,India,United States,Indonesia,Pakistan,Nigeria,Brazil,Bangladesh,Russia,Mexico,Japan,Ethiopia,Philippines,Egypt,DR Congo,Vietnam,Iran,Türkiye,Turkey,Germany,Thailand,United Kingdom,Tanzania,France,South Africa,Italy,Kenya,Myanmar,Colombia,South Korea,Sudan,Uganda,Spain,Algeria,Iraq,Argentina,Afghanistan,Canada,Yemen,Poland,Morocco,Angola,Ukraine,Uzbekistan")
export const FARM = set("Horse,Donkey,Goat,Sheep,Cow,Pig,Dog,Cat,Rabbit,Duck,Goose,Chicken,Turkey,Llama,Alpaca,Mouse,Rat,Bee,Ostrich,Emu,Bison,Yak,Camel,Pigeon,Peacock,Deer,Boar,Salmon,Trout,Catfish")
export const NO_EGGS = set("Viper,Rattlesnake,Anaconda,Manta Ray,Stingray")
export const HARD = set("Jolly Rancher,Life Savers,Dum Dums,Blow Pops,Ring Pop,Jawbreaker,Werther's Original,Lemonhead,Warheads,Tootsie Pop")
export const HARDISH = set("Runts,SweeTarts,Smarties,Nerds,Pez,Red Hots,Fun Dip,Good & Plenty")
