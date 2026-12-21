import geo from './geo.js'
const states='Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming'.split('|')
// Best Picture, in Academy Awards ceremony order.
const films=`Wings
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
One Battle After Another|OBAA`.split('\n').map(line=>line.split('|'))
const aliases={
  'United States':['USA','US','America','United States of America'],
  'United Kingdom':['UK','Britain','Great Britain','GB'],
  'United Arab Emirates':['UAE','Emirates'], 'South Korea':['Korea','ROK'], 'North Korea':['DPRK'],
  Türkiye:['Turkey'], Eswatini:['Swaziland'], Myanmar:['Burma'], 'Ivory Coast':['Cote d Ivoire'],
  'DR Congo':['DRC','Congo Kinshasa','Democratic Congo','Zaire'],
  'Republic of the Congo':['Congo','Congo Brazzaville'], Czechia:['Czech Republic'],
  'Cape Verde':['Cabo Verde'],'Bosnia and Herzegovina':['Bosnia','Bosnia Herzegovina'],
  Netherlands:['Holland'],'North Macedonia':['Macedonia'],'Timor-Leste':['East Timor'],
  'Vatican City':['Vatican','Holy See'],'Antigua and Barbuda':['Antigua'],'Trinidad and Tobago':['Trinidad'],
  'São Tomé and Príncipe':['Sao Tome'],'Saint Kitts and Nevis':['St Kitts'],
  'Saint Vincent and the Grenadines':['St Vincent'],'Central African Republic':['CAR'],
  'Papua New Guinea':['PNG'],'New Zealand':['NZ'], Taiwan:['Republic of China','ROC'],
  China:['PRC'],Ireland:['Republic of Ireland'],Micronesia:['FSM'],Laos:['Lao PDR'],
  'South Africa':['RSA'], 'Washington D.C.':['Washington','DC'], 'New Delhi':['Delhi'],
  Kyiv:['Kiev'],'Ulan Bator':['Ulaanbaatar'],Astana:['Nur Sultan'],Beijing:['Peking'],
  Lisbon:['Lisboa'],Rome:['Roma'],Prague:['Praha'],Vienna:['Wien'],Athens:['Athina'],
  Brussels:['Bruxelles','Brussel'],Copenhagen:['Kobenhavn'],Luxembourg:['Luxembourg City'],
  'City of San Marino':['San Marino'],'Mexico City':['Ciudad de Mexico','CDMX'],
  'Panama City':['Ciudad de Panama'],'South Tarawa':['Tarawa'],'Kuwait City':['Kuwait'],
  Djibouti:['Djibouti City'],'Port of Spain':['Port Spain'],Tehran:['Teheran'],
  Bangkok:['Krung Thep'],Naypyidaw:['Nay Pyi Taw'],Bern:['Berne'],
  "Saint John's":['St John'],"St. George's":['Saint George'],
  'Sri Jayawardenepura Kotte':['Kotte','Sri Jayewardenepura Kotte'],
  'The Hague':['Den Haag'],Bucharest:['Bucuresti'],Warsaw:['Warszawa'],Moscow:['Moskva'],
  Cairo:['Al Qahira'],Dhaka:['Dacca'],'Chișinău':['Kishinev'],Ngerulmud:['Melekeok'],
  'Ciudad de la Paz':['Oyala','Djibloho'],Tokyo:['Tokio']
}
const countries=geo.map(([name,official])=>[name,official,...aliases[name]||[]])
const cities=geo.flatMap(([name,,caps])=>name==='Equatorial Guinea'?['Ciudad de la Paz']:caps)
cities.push('La Paz','Sri Jayawardenepura Kotte','Mbabane','The Hague','Putrajaya','Cotonou','Abidjan','East Jerusalem')
const capitals=cities.map(city=>[city,...aliases[city]||[]])
export const prompts=[
 ['World capitals',capitals,'National capitals and permanent seats of government.','Paris|Tokyo|London|Rome|Berlin|Madrid|Ottawa|Cairo'],
 ['U.S. states',states.map((s)=>[s,s+' State']),'Full names of the 50 states.','California|New York|Texas|Florida|Hawaii|Alaska|Ohio|Nevada'],
 ['Countries of the world',countries,'UN members and observers, plus Kosovo and Taiwan.','Japan|France|Brazil|Australia|Canada|India|China|Italy'],
 ['Best Picture winners',films,'Oscar winners for Best Picture, through the 2026 ceremony.','Titanic|The Godfather|Gladiator|Rocky|Forrest Gump|Parasite|Casablanca|Oppenheimer']
]
function clean(s){
  return s.toLowerCase().replaceAll('.','').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ')
    .replace(/\b(the|a|an)\b/g,'').replace(/\bsaint\b/g,'st').replace(/[^a-z0-9]/g,'')
}
// Edit distance, including adjacent swapped keys.
function distance(a,b){
  let prev,row=Array.from({length:b.length+1},(_,i)=>i)
  for(let i=1;i<=a.length;i++){
    const next=[i]
    for(let j=1;j<=b.length;j++){
      next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]!==b[j-1]))
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) next[j]=Math.min(next[j],prev[j-2]+1)
    }
    prev=row;row=next
  }
  return row[b.length]
}
export function matcher(entries){
  const index=new Map()
  for(const [name,...alts] of entries) for(const s of [name,...alts])index.set(clean(s),name)
  return value=>{
    const query=clean(value)
    if(index.has(query))return index.get(query)
    if(query.length<4||query.startsWith("godfather"))return
    let best=3,result
    for(const [key,name] of index){
      const limit=key.length>=10?2:key.length>=5?1:0
      if(/\d/.test(query+key)||!limit||Math.abs(query.length-key.length)>limit)continue
      const edits=distance(query,key)
      if(edits>limit||edits>best)continue
      if(edits<best){best=edits;result=name}
      else if(name!==result)result=undefined
    }
    return result
  }
}
