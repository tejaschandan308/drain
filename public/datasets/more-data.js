// Cars, sports, fruit and veg, and Marvel. Facts are entered by hand.
// '?' marks a judgement call or a disputed fact. The rules always settle those
// in the player's favour, so nobody loses a life over an argument.
const flag = c => (c === '?' ? null : c === '1')
const rows = (text, fields) => text.trim().split('\n').map(line => {
  const [names, ...rest] = line.split('|').map(s => s.trim())
  const [name, ...aliases] = names.split(';').map(s => s.trim())
  if (rest.length !== fields.length) throw new Error(`${name}: expected ${fields.length} facts, got ${rest.length}`)
  const item = {name, aliases}
  fields.forEach((f, i) => {
    if (f === 'fame') item.fame = +rest[i]
    else if (f === 'year') item.year = rest[i] === '?' ? null : +rest[i]
    else if (f[0] === '$') item[f.slice(1)] = rest[i] === '?' ? null : rest[i]
    else item[f] = flag(rest[i])
  })
  return item
})

// country | founded | animal in the logo | named after a person | has sold a pickup | only makes electric cars | no longer makes cars | well known
export const CARS = rows(`
Ford|US|1903|0|1|1|0|0|1
Chevrolet;Chevy|US|1911|0|1|1|0|0|1
Tesla|US|2003|0|1|1|1|0|1
Jeep|US|1943|0|0|1|0|0|1
Dodge|US|1900|?|1|1|0|0|1
Ram;Ram Trucks|US|2010|1|0|1|0|0|1
GMC|US|1911|0|0|1|0|0|1
Cadillac|US|1902|?|1|1|0|0|1
Buick|US|1899|0|1|?|0|0|1
Lincoln|US|1917|0|1|1|0|0|1
Chrysler|US|1925|0|1|?|0|0|1
Rivian|US|2009|0|0|1|1|0|1
Lucid;Lucid Motors|US|2007|0|0|0|1|0|0
Fisker|US|2016|0|1|0|1|1|0
Hummer|US|1992|0|0|1|?|?|1
Pontiac|US|1926|0|1|?|0|1|1
Saturn|US|1985|0|0|0|0|1|1
Oldsmobile|US|1897|0|1|?|0|1|1
Plymouth|US|1928|0|0|1|0|1|0
Mercury|US|1938|0|?|1|0|1|0
Studebaker|US|1852|0|1|1|0|1|0
DeLorean|US|1975|0|1|0|0|?|1
Shelby|US|1962|1|1|?|0|0|0
Toyota|JP|1937|0|?|1|0|0|1
Honda|JP|1948|0|1|1|0|0|1
Nissan|JP|1933|0|0|1|0|0|1
Mazda|JP|1920|0|?|1|0|0|1
Subaru|JP|1953|0|0|1|0|0|1
Mitsubishi|JP|1917|0|0|1|0|0|1
Suzuki|JP|1909|0|1|1|0|0|1
Lexus|JP|1989|0|0|0|0|0|1
Acura|JP|1986|0|0|0|0|0|1
Infiniti|JP|1989|0|0|0|0|0|1
Isuzu|JP|1916|0|0|1|0|?|0
Datsun|JP|1931|0|0|1|0|1|0
Daihatsu|JP|1907|0|0|1|0|0|0
Scion|JP|2003|0|0|0|0|1|0
Hyundai|KR|1967|0|0|1|0|0|1
Kia|KR|1944|0|0|1|0|0|1
Genesis|KR|2015|0|0|0|0|0|1
Daewoo|KR|1982|0|0|?|0|1|0
BMW|DE|1916|0|0|0|0|0|1
Mercedes-Benz;Mercedes;Merc|DE|1926|0|1|1|0|0|1
Audi|DE|1909|0|?|0|0|0|1
Volkswagen;VW|DE|1937|0|0|1|0|0|1
Porsche|DE|1931|1|1|0|0|0|1
Opel|DE|1862|0|1|1|0|0|0
Smart|DE|1994|0|0|?|?|0|1
Maybach|DE|1909|0|1|0|0|?|0
Ferrari|IT|1939|1|1|0|0|0|1
Lamborghini;Lambo|IT|1963|1|1|?|0|0|1
Fiat|IT|1899|0|0|1|0|0|1
Alfa Romeo|IT|1910|1|1|0|0|0|1
Maserati|IT|1914|0|1|0|0|0|1
Lancia|IT|1906|0|1|0|0|0|0
Pagani|IT|1992|0|1|0|0|0|0
Abarth|IT|1949|1|1|0|0|0|0
Jaguar;Jag|UK|1922|1|0|0|?|0|1
Land Rover;Range Rover|UK|1948|0|0|1|0|0|1
Mini;Mini Cooper|UK|1959|0|?|1|0|0|1
Bentley|UK|1919|0|1|0|0|0|1
Rolls-Royce|UK|1906|0|1|?|0|0|1
Aston Martin|UK|1913|0|1|0|0|0|1
McLaren|UK|1985|0|1|0|0|0|1
Lotus|UK|1948|0|0|0|0|0|1
Vauxhall|UK|1903|?|0|1|0|0|0
MG|UK|1924|0|?|1|0|0|0
Morgan|UK|1910|0|1|0|0|0|0
Triumph|UK|1885|0|0|?|0|1|0
Volvo|SE|1927|0|0|?|0|0|1
Saab|SE|1945|?|0|0|0|1|1
Polestar|SE|2017|0|0|0|?|0|0
Koenigsegg|SE|1994|0|1|0|0|0|0
Renault|FR|1899|0|1|1|0|0|1
Peugeot|FR|1889|1|1|1|0|0|1
Citroën;Citroen|FR|1919|0|1|?|0|0|0
Bugatti|FR|1909|0|1|0|0|0|1
Alpine|FR|1955|0|0|0|0|0|0
SEAT|ES|1950|0|0|0|0|0|0
Škoda;Skoda|CZ|1895|0|1|1|0|0|0
Dacia|RO|1966|0|0|1|0|0|0
Lada|RU|1973|0|0|1|0|0|0
BYD|CN|2003|0|0|1|?|0|1
Nio|CN|2014|0|0|0|1|0|0
Geely|CN|1997|0|0|?|0|0|0
Tata;Tata Motors|IN|1945|0|1|1|0|0|0
Mahindra|IN|1945|0|1|1|0|0|0
Rimac|HR|2009|0|1|0|1|0|0
Holden|AU|1856|1|1|1|0|1|0
VinFast|VN|2017|0|0|?|?|0|0
`, ['$country', 'year', 'animal', 'person', 'pickup', 'electric', 'gone', 'fame'])

// uses a ball | team sport | in the Olympics | on ice or snow | in or on water | bat, racket, stick or club | fighting | scored by judges | has goals or a goal line | well known
export const SPORTS = rows(`
Soccer;Football;Association Football|1|1|1|0|0|0|0|0|1|1
American Football;NFL;Gridiron|1|1|?|0|0|0|0|0|1|1
Flag Football|1|1|?|0|0|0|0|0|1|0
Basketball|1|1|1|0|0|0|0|0|?|1
Baseball|1|1|?|0|0|1|0|0|0|1
Softball|1|1|?|0|0|1|0|0|0|1
Cricket|1|1|?|0|0|1|0|0|0|1
Tennis|1|?|1|0|0|1|0|0|0|1
Table Tennis;Ping Pong|1|?|1|0|0|1|0|0|0|1
Badminton|0|?|1|0|0|1|0|0|0|1
Squash|1|0|?|0|0|1|0|0|0|1
Racquetball|1|0|0|0|0|1|0|0|0|0
Pickleball|1|?|0|0|0|1|0|0|0|1
Padel|1|1|0|0|0|1|0|0|0|0
Volleyball|1|1|1|0|0|0|0|0|0|1
Beach Volleyball|1|1|1|0|0|0|0|0|0|1
Rugby;Rugby Union;Rugby League;Rugby Sevens|1|1|1|0|0|0|0|0|1|1
Handball|1|1|1|0|0|0|0|0|1|1
Water Polo|1|1|1|0|1|0|0|0|1|1
Field Hockey|1|1|1|0|0|1|0|0|1|1
Ice Hockey;Hockey|0|1|1|1|0|1|0|0|1|1
Lacrosse|1|1|?|0|0|1|0|0|1|1
Netball|1|1|0|0|0|0|0|0|1|0
Dodgeball|1|1|0|0|0|0|0|0|0|1
Kickball|1|1|0|0|0|0|0|0|0|0
Golf|1|0|1|0|0|1|0|0|0|1
Mini Golf|1|0|0|0|0|1|0|0|0|0
Bowling;Ten-pin Bowling|1|?|0|0|0|0|0|0|0|1
Pool;Billiards;Snooker|1|0|0|0|0|1|0|0|0|1
Polo|1|1|0|0|0|1|0|0|1|1
Croquet|1|?|0|0|0|1|0|0|0|0
Bocce|1|?|0|0|0|0|0|0|0|0
Australian Rules Football;Aussie Rules;AFL|1|1|0|0|0|0|0|0|1|0
Gaelic Football|1|1|0|0|0|0|0|0|1|0
Hurling|1|1|0|0|0|1|0|0|1|0
Ultimate Frisbee;Ultimate|0|1|0|0|0|0|0|0|1|1
Disc Golf|0|0|0|0|0|0|0|0|0|0
Quidditch;Quadball|1|1|0|0|0|?|0|0|1|0
Kabaddi|0|1|0|0|0|0|?|0|0|0
Tug of War|0|1|0|0|0|0|0|0|0|0
Boxing|0|0|1|0|0|0|1|?|0|1
Wrestling|0|0|1|0|0|0|1|0|0|1
Judo|0|0|1|0|0|0|1|0|0|1
Taekwondo|0|0|1|0|0|0|1|?|0|1
Karate|0|0|?|0|0|0|1|?|0|1
Fencing|0|?|1|0|0|0|1|0|0|1
Mixed Martial Arts;MMA;UFC|0|0|0|0|0|0|1|?|0|1
Kickboxing;Muay Thai|0|0|0|0|0|0|1|?|0|0
Sumo;Sumo Wrestling|0|0|0|0|0|0|1|0|0|1
Jiu-Jitsu;Brazilian Jiu-Jitsu;BJJ|0|0|0|0|0|0|1|0|0|0
Swimming|0|?|1|0|1|0|0|0|0|1
Diving|0|?|1|0|1|0|0|1|0|1
Artistic Swimming;Synchronized Swimming|0|1|1|0|1|0|0|1|0|1
Surfing|0|0|1|0|1|0|0|1|0|1
Rowing|0|1|1|0|1|0|0|0|0|1
Canoeing;Kayaking;Canoe|0|?|1|0|1|0|0|0|0|1
Sailing|0|?|1|0|1|0|0|0|0|1
Water Skiing|0|0|0|0|1|0|0|?|0|0
Wakeboarding|0|0|0|0|1|0|0|1|0|0
Skiing;Alpine Skiing;Cross-country Skiing;Downhill Skiing|0|0|1|1|0|?|0|0|0|1
Snowboarding|0|0|1|1|0|0|0|1|0|1
Ski Jumping|0|?|1|1|0|0|0|?|0|1
Biathlon|0|?|1|1|0|0|0|0|0|1
Figure Skating;Ice Skating;Ice Dancing|0|?|1|1|0|0|0|1|0|1
Speed Skating|0|?|1|1|0|0|0|0|0|1
Bobsled;Bobsleigh|0|1|1|1|0|0|0|0|0|1
Luge|0|?|1|1|0|0|0|0|0|1
Skeleton|0|0|1|1|0|0|0|0|0|1
Curling|0|1|1|1|0|?|0|0|0|1
Gymnastics|?|?|1|0|0|0|0|1|0|1
Trampoline;Trampolining|0|0|1|0|0|0|0|1|0|0
Cheerleading|0|1|0|0|0|0|0|1|0|1
Skateboarding|0|0|1|0|0|0|0|1|0|1
Breaking;Breakdancing|0|0|?|0|0|0|0|1|0|0
Running;Track;Track and Field;Athletics;Sprinting|0|?|1|0|0|0|0|0|0|1
Marathon|0|0|1|0|0|0|0|0|0|1
Triathlon|0|?|1|0|?|0|0|0|0|1
Cycling;Road Cycling;Mountain Biking;BMX|0|?|1|0|0|0|0|?|0|1
Archery|0|?|1|0|0|0|0|0|0|1
Shooting|0|?|1|0|0|0|0|0|0|1
Weightlifting|0|0|1|0|0|0|0|?|0|1
Powerlifting|0|0|0|0|0|0|0|?|0|0
Rock Climbing;Climbing;Sport Climbing|0|0|1|0|0|0|0|0|0|1
Horse Riding;Equestrian;Show Jumping;Dressage|0|?|1|0|0|0|0|?|0|1
Horse Racing|0|0|0|0|0|0|0|0|0|1
Formula 1;F1;Motor Racing|0|?|0|0|0|0|0|0|0|1
NASCAR;Stock Car Racing|0|?|0|0|0|0|0|0|0|1
Darts|0|0|0|0|0|0|0|0|0|1
Bodybuilding|0|0|0|0|0|0|0|1|0|0
Rodeo|0|0|0|0|0|0|0|1|0|0
Javelin|0|0|1|0|0|0|0|0|0|0
Pole Vault|0|0|1|0|0|0|0|0|0|0
Long Jump|0|0|1|0|0|0|0|0|0|0
High Jump|0|0|1|0|0|0|0|0|0|0
Hurdles|0|0|1|0|0|0|0|0|0|0
Shot Put|1|0|1|0|0|0|0|0|0|0
`, ['ball', 'team', 'olympic', 'cold', 'water', 'stick', 'fight', 'judged', 'goals', 'fame'])

// fruit or veg (as a cook sees it) | grows on a tree | grows underground | has a stone or pit | citrus | can be red | can be green | can be yellow or orange | often eaten raw | you peel it | well known
export const PRODUCE = rows(`
Apple|F|1|0|0|0|1|1|1|1|?|1
Banana|F|?|0|0|0|?|?|1|1|1|1
Orange|F|1|0|0|1|0|?|1|1|1|1
Lemon|F|1|0|0|1|0|?|1|?|?|1
Lime|F|1|0|0|1|0|1|?|?|?|1
Grapefruit|F|1|0|0|1|?|0|1|1|1|1
Tangerine;Mandarin;Clementine;Satsuma|F|1|0|0|1|0|0|1|1|1|1
Kumquat|F|1|0|0|1|0|0|1|1|0|0
Pomelo|F|1|0|0|1|0|1|1|1|1|0
Strawberry|F|0|0|0|0|1|0|0|1|0|1
Blueberry|F|0|0|0|0|0|0|0|1|0|1
Raspberry|F|0|0|0|0|1|0|?|1|0|1
Blackberry|F|0|0|0|0|?|0|0|1|0|1
Cranberry|F|0|0|0|0|1|0|0|?|0|1
Gooseberry|F|0|0|0|0|1|1|1|1|0|0
Mulberry|F|1|0|0|0|1|0|0|1|0|0
Elderberry|F|?|0|0|0|0|0|0|0|0|0
Blackcurrant|F|0|0|0|0|0|0|0|1|0|0
Redcurrant|F|0|0|0|0|1|0|0|1|0|0
Grape|F|0|0|0|0|1|1|?|1|0|1
Cherry|F|1|0|1|0|1|0|1|1|0|1
Peach|F|1|0|1|0|1|0|1|1|?|1
Nectarine|F|1|0|1|0|1|0|1|1|0|1
Plum|F|1|0|1|0|1|1|1|1|0|1
Apricot|F|1|0|1|0|?|0|1|1|0|1
Mango|F|1|0|1|0|1|1|1|1|1|1
Pear|F|1|0|0|0|1|1|1|1|?|1
Pineapple|F|0|0|0|0|0|?|1|1|1|1
Watermelon|F|0|0|0|0|?|1|?|1|?|1
Cantaloupe|F|0|0|0|0|0|?|1|1|?|1
Honeydew;Honeydew Melon|F|0|0|0|0|0|1|1|1|?|1
Kiwi;Kiwifruit|F|0|0|0|0|?|1|1|1|1|1
Papaya|F|1|0|0|0|?|1|1|1|1|1
Passion Fruit|F|0|0|0|0|?|0|1|1|0|1
Pomegranate|F|1|0|0|0|1|0|?|1|1|1
Fig|F|1|0|0|0|?|1|?|1|?|1
Date|F|1|0|1|0|?|0|1|1|0|1
Coconut|F|1|0|?|0|0|1|?|1|?|1
Avocado|?|1|0|1|0|0|1|0|1|1|1
Olive|?|1|0|1|0|0|1|0|?|0|1
Guava|F|1|0|0|0|?|1|1|1|?|0
Lychee|F|1|0|1|0|1|0|0|1|1|0
Dragon Fruit|F|0|0|0|0|1|0|1|1|1|1
Persimmon|F|1|0|0|0|?|0|1|1|?|0
Star Fruit|F|1|0|0|0|0|?|1|1|0|0
Jackfruit|F|1|0|0|0|0|1|1|1|1|0
Durian|F|1|0|0|0|0|1|1|1|1|0
Quince|F|1|0|0|0|0|?|1|0|?|0
Rambutan|F|1|0|1|0|1|0|1|1|1|0
Plantain|?|?|0|0|0|0|1|1|0|1|0
Rhubarb|?|0|0|0|0|1|1|0|0|?|0
Tomato|?|0|0|0|0|1|1|1|1|0|1
Cucumber|?|0|0|0|0|0|1|?|1|?|1
Bell Pepper;Pepper;Capsicum|?|0|0|0|0|1|1|1|1|0|1
Chili Pepper;Chili;Jalapeño;Jalapeno|?|0|0|0|0|1|1|1|1|0|1
Eggplant;Aubergine|?|0|0|0|0|0|?|?|0|0|1
Pumpkin|?|0|0|0|0|?|1|1|0|?|1
Zucchini;Courgette|?|0|0|0|0|0|1|1|?|0|1
Squash;Butternut Squash|?|0|0|0|0|?|1|1|0|1|1
Okra|?|0|0|0|0|1|1|0|0|0|0
Carrot|V|0|1|0|0|?|0|1|1|1|1
Potato|V|0|1|0|0|1|0|1|0|1|1
Sweet Potato;Yam|V|0|1|0|0|1|0|1|0|1|1
Onion|V|0|1|0|0|1|0|1|1|1|1
Garlic|V|0|1|0|0|0|0|0|?|1|1
Ginger|V|0|1|0|0|0|0|1|?|1|1
Radish|V|0|1|0|0|1|?|?|1|0|1
Beet;Beetroot|V|0|1|0|0|1|0|1|?|1|1
Turnip|V|0|1|0|0|0|?|?|0|1|1
Parsnip|V|0|1|0|0|0|0|?|0|1|0
Rutabaga;Swede|V|0|1|0|0|0|0|1|0|1|0
Cassava;Yuca|V|0|1|0|0|0|0|0|0|1|0
Celery Root;Celeriac|V|0|1|0|0|0|0|0|?|1|0
Shallot|V|0|1|0|0|1|0|?|?|1|0
Broccoli|V|0|0|0|0|0|1|0|?|0|1
Cauliflower|V|0|0|0|0|0|1|1|?|0|1
Cabbage|V|0|0|0|0|1|1|0|1|0|1
Lettuce|V|0|0|0|0|1|1|0|1|0|1
Spinach|V|0|0|0|0|0|1|0|1|0|1
Kale|V|0|0|0|0|1|1|0|1|0|1
Arugula;Rocket|V|0|0|0|0|0|1|0|1|0|0
Celery|V|0|0|0|0|?|1|0|1|0|1
Asparagus|V|0|0|0|0|0|1|0|0|?|1
Artichoke|V|0|0|0|0|0|1|0|0|?|1
Brussels Sprout;Brussels Sprouts|V|0|0|0|0|0|1|0|0|?|1
Leek|V|0|?|0|0|0|1|0|0|0|0
Scallion;Green Onion;Spring Onion|V|0|?|0|0|?|1|0|1|0|1
Pea;Peas;Green Pea|V|0|0|0|0|0|1|?|?|0|1
Green Bean;Green Beans;String Bean|V|0|0|0|0|0|1|?|0|0|1
Corn;Sweetcorn;Sweet Corn|V|0|0|0|0|?|0|1|?|?|1
Swiss Chard;Chard|V|0|0|0|0|1|1|1|0|0|0
Bok Choy;Pak Choi|V|0|0|0|0|0|1|0|0|0|0
Fennel|V|0|0|0|0|0|1|0|1|0|0
Mushroom|?|0|0|0|0|0|0|?|?|0|1
`, ['$kind', 'tree', 'under', 'stone', 'citrus', 'red', 'green', 'yellow', 'raw', 'peel', 'fame'])

// Characters from Marvel films. Avenger is '?' for anyone the newest films leave open, which also keeps spoilers out.
// has been an Avenger | villain | covers their face | woman | can fly | not from Earth | name is in a film title | X-Men films | well known
export const MARVEL = rows(`
Iron Man;Tony Stark|1|0|1|0|1|0|1|0|1
Captain America;Steve Rogers|1|0|1|0|0|0|1|0|1
Thor|1|0|0|0|1|1|1|0|1
Hulk;Bruce Banner;The Hulk;The Incredible Hulk|1|0|0|0|0|0|1|0|1
Black Widow;Natasha Romanoff|1|0|0|1|0|0|1|0|1
Hawkeye;Clint Barton|1|0|?|0|0|0|0|0|1
Spider-Man;Peter Parker;Spiderman|1|0|1|0|0|0|1|0|1
Black Panther;T'Challa|?|0|1|0|0|0|1|0|1
Doctor Strange;Stephen Strange;Dr Strange|?|0|0|0|1|0|1|0|1
Ant-Man;Scott Lang;Antman|1|0|1|0|?|0|1|0|1
Wasp;Hope van Dyne;The Wasp|?|0|1|1|1|0|1|0|1
Captain Marvel;Carol Danvers|1|0|?|1|1|0|1|0|1
Scarlet Witch;Wanda;Wanda Maximoff|1|?|0|1|1|0|0|0|1
Vision|1|0|0|0|1|?|0|0|1
Falcon;Sam Wilson|1|0|?|0|1|0|0|0|1
War Machine;James Rhodes;Rhodey|1|0|1|0|1|0|0|0|1
Winter Soldier;Bucky;Bucky Barnes|?|?|?|0|0|0|1|0|1
Quicksilver;Pietro Maximoff|?|0|0|0|0|0|0|?|1
Nick Fury|?|0|0|0|0|0|0|0|1
Maria Hill|0|0|0|1|0|0|0|0|0
Phil Coulson;Agent Coulson|0|0|0|0|0|0|0|0|1
Peggy Carter|?|0|0|1|0|0|0|0|1
Pepper Potts|?|0|?|1|?|0|0|0|1
Happy Hogan|0|0|0|0|0|0|0|0|0
Star-Lord;Peter Quill;Star Lord|?|0|1|0|1|?|0|0|1
Gamora|?|?|0|1|0|1|0|0|1
Drax;Drax the Destroyer|?|0|0|0|0|1|0|0|1
Rocket;Rocket Raccoon|1|0|0|0|?|1|0|0|1
Groot|?|0|0|0|0|1|0|0|1
Nebula|1|?|0|1|0|1|0|0|1
Mantis|?|0|0|1|0|1|0|0|1
Yondu|0|?|0|0|?|1|0|0|1
Cosmo|0|0|?|1|?|0|0|0|0
Loki|?|1|0|0|0|1|0|0|1
Thanos|0|1|0|0|0|1|0|0|1
Ultron|0|1|?|0|1|0|1|0|1
Hela|0|1|0|1|0|1|0|0|1
Red Skull|0|1|?|0|0|0|0|0|1
Killmonger;Erik Killmonger|0|1|1|0|0|0|0|0|1
Green Goblin;Norman Osborn|0|1|1|0|1|0|0|0|1
Doctor Octopus;Doc Ock;Otto Octavius|0|1|0|0|0|0|0|0|1
Vulture;Adrian Toomes|0|1|1|0|1|0|0|0|1
Mysterio;Quentin Beck|0|1|1|0|1|0|0|0|1
Sandman;Flint Marko|0|1|0|0|?|0|0|0|1
Lizard;Curt Connors;The Lizard|0|1|0|0|0|0|0|0|1
Electro;Max Dillon|0|1|0|0|1|0|0|0|1
Rhino|0|1|?|0|0|0|0|0|0
Venom;Eddie Brock|0|?|?|0|0|1|1|0|1
Carnage;Cletus Kasady|0|1|?|0|0|1|1|0|1
Kraven;Kraven the Hunter|0|?|0|0|0|0|1|0|0
Morbius|0|?|0|0|1|0|1|0|1
Madame Web|0|0|0|1|0|0|1|0|0
Ronan;Ronan the Accuser|0|1|0|0|?|1|0|0|0
Ego|0|1|0|0|1|1|0|0|0
Kang;Kang the Conqueror|0|1|1|0|1|0|0|0|1
Zemo;Baron Zemo;Helmut Zemo|0|1|?|0|0|0|0|0|1
Crossbones|0|1|1|0|0|0|0|0|0
Whiplash|0|1|?|0|0|0|0|0|0
Mandarin;The Mandarin;Wenwu|0|1|0|0|0|0|0|0|0
Obadiah Stane;Iron Monger|0|1|1|0|1|0|0|0|0
Abomination|0|1|0|0|0|0|0|0|0
Malekith|0|1|0|0|0|1|0|0|0
Dormammu|0|1|0|0|1|1|0|0|0
Gorr;Gorr the God Butcher|0|1|0|0|0|1|0|0|0
Namor|?|?|0|0|1|0|0|0|1
Taskmaster|?|1|1|1|0|0|0|0|0
Ghost|?|?|1|1|0|0|0|0|0
Hank Pym|0|0|?|0|0|0|0|0|0
Shang-Chi|?|0|0|0|0|0|1|0|1
Wong|?|0|0|0|?|0|0|0|1
Shuri|?|0|1|1|0|0|0|0|1
Okoye|?|0|0|1|0|0|0|0|1
M'Baku|?|0|?|0|0|0|0|0|0
Valkyrie|?|0|0|1|1|1|0|0|1
Heimdall|0|0|?|0|0|1|0|0|1
Odin|0|0|0|0|?|1|0|0|1
Korg|?|0|0|0|0|1|0|0|1
Jane Foster;Mighty Thor|?|0|1|1|1|0|0|0|1
MJ;Mary Jane;Mary Jane Watson|0|0|0|1|0|0|0|0|1
Aunt May;May Parker|0|0|0|1|0|0|0|0|1
Miles Morales|?|0|1|0|0|0|0|0|1
Gwen Stacy;Spider-Gwen;Ghost-Spider|?|0|?|1|0|0|0|0|1
Yelena;Yelena Belova|?|0|0|1|0|0|0|0|1
Red Guardian;Alexei Shostakov|?|0|1|0|0|0|0|0|1
John Walker;U.S. Agent|?|?|1|0|0|0|0|0|0
Ms. Marvel;Kamala Khan;Ms Marvel|?|0|1|1|?|0|?|0|1
Monica Rambeau|?|0|0|1|1|0|0|0|0
America Chavez|?|0|0|1|?|?|0|0|0
Agatha Harkness;Agatha|0|1|0|1|1|0|0|0|1
Moon Knight|?|0|1|0|?|0|0|0|1
Daredevil;Matt Murdock|?|0|1|0|0|0|1|0|1
Elektra|0|?|?|1|0|0|1|0|0
Ghost Rider;Johnny Blaze|?|0|?|0|0|0|1|0|1
Blade|?|0|0|0|0|0|1|0|1
Punisher;Frank Castle;The Punisher|0|?|0|0|0|0|1|0|1
Deadpool;Wade Wilson|?|0|1|0|0|0|1|1|1
Wolverine;Logan|?|0|?|0|0|0|1|1|1
Professor X;Charles Xavier|?|0|0|0|0|0|0|1|1
Magneto;Erik Lehnsherr|?|1|?|0|1|0|0|1|1
Mystique;Raven|?|?|0|1|0|0|0|1|1
Cyclops;Scott Summers|?|0|?|0|0|0|0|1|1
Jean Grey;Phoenix;Dark Phoenix|?|?|0|1|1|0|1|1|1
Storm;Ororo Munroe|?|0|0|1|1|0|0|1|1
Rogue|?|0|0|1|?|0|0|1|1
Beast;Hank McCoy|?|0|0|0|0|0|0|1|1
Nightcrawler;Kurt Wagner|?|0|0|0|0|0|0|1|1
Gambit;Remy LeBeau|?|0|0|0|0|0|0|1|1
Iceman;Bobby Drake|?|0|0|0|0|0|0|1|0
Colossus|?|0|0|0|0|0|0|1|0
Kitty Pryde;Shadowcat|?|0|0|1|0|0|0|1|0
Psylocke|?|?|0|1|0|0|0|1|0
Sabretooth;Victor Creed|0|1|0|0|0|0|0|1|0
Juggernaut|0|1|1|0|0|0|0|1|1
Toad|0|1|0|0|0|0|0|1|0
Apocalypse|0|1|0|0|1|0|1|1|0
Cable|?|?|0|0|0|0|0|1|1
Domino|?|0|0|1|0|0|0|1|0
Mister Fantastic;Reed Richards;Mr Fantastic|?|0|0|0|0|0|?|0|1
Invisible Woman;Sue Storm|?|0|0|1|?|0|0|0|1
Human Torch;Johnny Storm|?|0|0|0|1|0|0|0|1
The Thing;Thing;Ben Grimm|?|0|0|0|0|0|0|0|1
Silver Surfer|0|?|0|?|1|1|1|0|1
Galactus|0|1|1|0|1|1|0|0|1
Doctor Doom;Doom;Dr Doom;Victor von Doom|?|1|1|0|?|0|?|0|1
Sersi|?|0|0|1|0|1|0|0|0
Ikaris|0|?|0|0|1|1|0|0|0
Howard the Duck|0|0|0|0|0|1|1|0|0
`, ['avenger', 'villain', 'mask', 'woman', 'flies', 'alien', 'title', 'xmen', 'fame'])

// Extra facts for categories that leaned too hard on spelling rules.
const set = s => new Set(s.split(',').map(x => x.trim()))
export const OLYMPIC_COUNTRIES = set("United States,United Kingdom,France,Germany,Italy,Japan,Greece,Canada,Australia,Spain,Russia,China,South Korea,Mexico,Finland,Sweden,Belgium,Netherlands,Switzerland,Norway,Austria,Brazil,Bosnia and Herzegovina")
export const OLYMPIC_CAPITALS = set("Athens,Paris,London,Stockholm,Amsterdam,Berlin,Helsinki,Rome,Tokyo,Mexico City,Moscow,Seoul,Beijing,Oslo,Sarajevo")
// Countries whose biggest city is not the capital.
export const NOT_BIGGEST = set("Washington D.C.,Ottawa,Canberra,Brasília,Beijing,New Delhi,Islamabad,Ankara,Hanoi,Abuja,Pretoria,Cape Town,Bloemfontein,Bern,Rabat,Wellington,Yaoundé,Dodoma,Abu Dhabi,Astana,Naypyidaw,Sri Jayawardenepura Kotte,Gitega,Yamoussoukro,Vaduz,Palikir,Belmopan,Porto-Novo,La Paz,Sucre,Ngerulmud,Vatican City,City of San Marino,Quito,Lobamba,Mbabane,The Hague,Putrajaya,Valletta,Damascus,Ciudad de la Paz,Yaren,Banjul")
export const NAMED_LIKE_COUNTRY = set("Luxembourg,Monaco,Singapore,Djibouti,Kuwait City,Mexico City,Panama City,Guatemala City,Vatican City,City of San Marino,Tunis,Algiers,San Salvador,Bissau,São Tomé,Andorra la Vella,Brasília")
export const NFL_STATES = set("Arizona,California,Colorado,Florida,Georgia,Illinois,Indiana,Louisiana,Maryland,Massachusetts,Michigan,Minnesota,Missouri,Nevada,New Jersey,New York,North Carolina,Ohio,Pennsylvania,Tennessee,Texas,Washington,Wisconsin")
export const GREAT_LAKES = set("Minnesota,Wisconsin,Illinois,Indiana,Michigan,Ohio,Pennsylvania,New York")
export const ROYAL_STATES = set("Virginia,West Virginia,Maryland,North Carolina,South Carolina,Georgia,Louisiana,Pennsylvania,New York,Delaware,Washington")
export const STRIPES = set("Tiger,Zebra,Skunk,Raccoon,Badger,Okapi,Clownfish,Bee,Wasp,Lemur")
export const STRIPED_MAYBE = set("Hyena,Cat,Squirrel,Mongoose,Snail,Frog,Mackerel,Cobra,Python,Rattlesnake,Salamander,Gecko,Iguana,Tapir,Boar,Chameleon,Mosquito,Beetle,Butterfly,Moth,Dragonfly,Hawk,Falcon,Owl,Barracuda,Tuna,Eel,Trout,Octopus,Turtle,Tortoise,Penguin,Goose,Dog,Horse,Donkey,Armadillo,Bison,Shark,Viper,Mamba,Newt,Toad,Lizard,Grasshopper,Swordfish,Catfish,Seahorse,Piranha,Woodpecker,Duck,Turkey,Chicken,Jellyfish,Starfish,Antelope")
export const PETS = set("Dog,Cat,Rabbit,Hamster,Mouse,Rat,Ferret,Parrot,Goldfish,Turtle,Tortoise,Gecko,Iguana,Python,Horse,Clownfish,Axolotl,Chameleon")
export const PETS_MAYBE = set("Chicken,Duck,Goat,Pig,Hedgehog,Frog,Snail,Newt,Salamander,Pigeon,Llama,Alpaca,Donkey,Squirrel,Toad,Sheep,Cow,Eel,Catfish,Seahorse,Ant,Goose,Peacock,Skunk,Raccoon,Fox,Wolf,Capybara,Turkey,Sparrow,Cobra,Rattlesnake,Anaconda,Viper,Crow,Raven,Falcon,Hawk,Owl,Starfish,Octopus,Piranha,Stingray,Sloth,Mongoose,Beetle,Porcupine,Emu,Lemur,Camel,Mink,Otter,Grasshopper,Magpie,Toucan")
export const CHAMPIONS = set("Hawks,Celtics,Bulls,Cavaliers,Pistons,Heat,Bucks,Knicks,76ers,Raptors,Wizards,Mavericks,Nuggets,Warriors,Rockets,Lakers,Thunder,Trail Blazers,Kings,Spurs")
export const MOVED = set("Hawks,Pistons,76ers,Wizards,Warriors,Rockets,Clippers,Lakers,Grizzlies,Thunder,Kings,Jazz")
export const MOVED_MAYBE = set("Nets,Pelicans,Hornets,Spurs")
export const NOT_A_PERSON = set("Hawks,Hornets,Bulls,Pistons,Heat,Bucks,Magic,Raptors,Nuggets,Rockets,Grizzlies,Timberwolves,Pelicans,Thunder,Suns,Spurs,Jazz,Nets")
// Films with a live-action version out, and films that could go either way.
export const LIVE_ACTION = set("Snow White and the Seven Dwarfs,Pinocchio,Dumbo,Cinderella,Alice in Wonderland,Peter Pan,Lady and the Tramp,One Hundred and One Dalmatians,The Jungle Book,The Little Mermaid,Beauty and the Beast,Aladdin,The Lion King,Mulan,Lilo & Stitch,Moana")
export const LIVE_ACTION_MAYBE = set("Sleeping Beauty,Winnie the Pooh,The Many Adventures of Winnie the Pooh,Bambi,Robin Hood,The Sword in the Stone,Hercules,Tarzan,Pocahontas,The Hunchback of Notre Dame,Tangled")
export const ANIMATED_OSCAR = set("Finding Nemo,The Incredibles,Ratatouille,WALL-E,Up,Toy Story 3,Brave,Inside Out,Coco,Toy Story 4,Soul,Frozen,Big Hero 6,Zootopia,Encanto")
// Chains with something you can eat in the name.
export const FOOD_NAME = set("Burger King,Taco Bell,KFC,Chick-fil-A,Shake Shack,Whataburger,Smashburger,Fatburger,Steak 'n Shake,Wingstop,Dave's Hot Chicken,El Pollo Loco,Pizza Hut,Panera Bread,Wetzel's Pretzels,Wienerschnitzel")
export const FOOD_NAME_MAYBE = set("Dairy Queen,Dunkin',Krispy Kreme,Cinnabon,Cold Stone Creamery,Crumbl,In-N-Out,Firehouse Subs,Subway,Church's,Popeyes,Qdoba,Chipotle,Domino's,Papa John's,Little Caesars,Papa Murphy's,Freddy's,Raising Cane's,Long John Silver's,Bojangles,Panda Express,Sonic,Culver's,Checkers,Cook Out,Jack in the Box,Schlotzsky's,Jersey Mike's,Moe's")
export const SOUTH = set("Popeyes,Chick-fil-A,Burger King,Whataburger,Krystal,Checkers,Hardee's,Church's,Raising Cane's,Zaxby's,Bojangles,Wingstop,Moe's,Firehouse Subs,Schlotzsky's,Long John Silver's,Captain D's,Cook Out,Krispy Kreme")
export const SOUTH_MAYBE = set("KFC,Sonic,Rally's,Five Guys")
// Candy you pour out of a bag or box, going by FiveThirtyEight's candy data where it covers them.
export const PIECES = set("M&M's,Reese's Pieces,Hershey's Kisses,Rolo,Milk Duds,Whoppers,Junior Mints,Raisinets,Goobers,Sno-Caps,Skittles,Starburst,Sour Patch Kids,Swedish Fish,Gummy Bears,Gummy Worms,Nerds,Runts,Mike and Ike,Hot Tamales,Red Hots,Dots,Trolli,Candy Corn,Sugar Babies,Smarties,Now and Later,Good & Plenty")
export const PIECES_MAYBE = set("Jawbreaker,Pez,SweeTarts,Life Savers,Jolly Rancher,Lemonhead,Warheads,Tootsie Roll,Werther's Original,Red Vines,Twizzlers,Andes,Peeps,Dum Dums,Mary Jane,Laffy Taffy,Pixy Stix,Fun Dip,Lindor,Dove,Ferrero Rocher,Reese's Peanut Butter Cups,York Peppermint Pattie")
export const CANDY_PERSON = set("Reese's Peanut Butter Cups,Reese's Pieces,Hershey's Bar,Hershey's Kisses,Baby Ruth,Mike and Ike,Werther's Original,Mary Jane,Mr. Goodbar,Heath,Ferrero Rocher,Cadbury Creme Egg")
export const CANDY_PERSON_MAYBE = set("Kit Kat,Lindor,Gummy Bears,Andes,Tootsie Roll,Tootsie Pop,PayDay,Charleston Chew")
