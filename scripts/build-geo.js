import {writeFileSync, mkdirSync} from 'node:fs'
import wc from 'world-countries'
import geo from './geo-source.js'

const countryAliases = {
  'United States': ['USA', 'US', 'America', 'United States of America'],
  'United Kingdom': ['UK', 'Britain', 'Great Britain', 'GB'],
  'United Arab Emirates': ['UAE', 'Emirates'],
  'South Korea': ['Korea', 'ROK'],
  'North Korea': ['DPRK'],
  'Türkiye': ['Turkey'],
  'Eswatini': ['Swaziland'],
  'Myanmar': ['Burma'],
  'Ivory Coast': ['Cote d Ivoire'],
  'DR Congo': ['DRC', 'Congo Kinshasa', 'Democratic Congo', 'Zaire'],
  'Republic of the Congo': ['Congo', 'Congo Brazzaville'],
  'Czechia': ['Czech Republic'],
  'Cape Verde': ['Cabo Verde'],
  'Bosnia and Herzegovina': ['Bosnia', 'Bosnia Herzegovina'],
  'Netherlands': ['Holland'],
  'North Macedonia': ['Macedonia'],
  'Timor-Leste': ['East Timor'],
  'Vatican City': ['Vatican', 'Holy See'],
  'Antigua and Barbuda': ['Antigua'],
  'Trinidad and Tobago': ['Trinidad'],
  'São Tomé and Príncipe': ['Sao Tome'],
  'Saint Kitts and Nevis': ['St Kitts'],
  'Saint Vincent and the Grenadines': ['St Vincent'],
  'Central African Republic': ['CAR'],
  'Papua New Guinea': ['PNG'],
  'New Zealand': ['NZ'],
  'Taiwan': ['Republic of China', 'ROC'],
  'China': ['PRC'],
  'Ireland': ['Republic of Ireland'],
  'Micronesia': ['FSM'],
  'Laos': ['Lao PDR'],
  'South Africa': ['RSA'],
}

const capitalAliases = {
  'Washington D.C.': ['Washington', 'DC'],
  'New Delhi': ['Delhi'],
  'Kyiv': ['Kiev'],
  'Ulan Bator': ['Ulaanbaatar'],
  'Astana': ['Nur Sultan'],
  'Beijing': ['Peking'],
  'Lisbon': ['Lisboa'],
  'Rome': ['Roma'],
  'Prague': ['Praha'],
  'Vienna': ['Wien'],
  'Athens': ['Athina'],
  'Brussels': ['Bruxelles', 'Brussel'],
  'Copenhagen': ['Kobenhavn'],
  'Luxembourg': ['Luxembourg City'],
  'City of San Marino': ['San Marino'],
  'Mexico City': ['Ciudad de Mexico', 'CDMX'],
  'Panama City': ['Ciudad de Panama'],
  'South Tarawa': ['Tarawa'],
  'Kuwait City': ['Kuwait'],
  'Djibouti': ['Djibouti City'],
  'Port of Spain': ['Port Spain'],
  'Tehran': ['Teheran'],
  'Bangkok': ['Krung Thep'],
  'Naypyidaw': ['Nay Pyi Taw'],
  'Bern': ['Berne'],
  "Saint John's": ['St John'],
  "St. George's": ['Saint George'],
  'Sri Jayawardenepura Kotte': ['Kotte', 'Sri Jayewardenepura Kotte'],
  'The Hague': ['Den Haag'],
  'Bucharest': ['Bucuresti'],
  'Warsaw': ['Warszawa'],
  'Moscow': ['Moskva'],
  'Cairo': ['Al Qahira'],
  'Dhaka': ['Dacca'],
  'Chișinău': ['Kishinev'],
  'Ngerulmud': ['Melekeok'],
  'Ciudad de la Paz': ['Oyala', 'Djibloho'],
  'Tokyo': ['Tokio'],
}

const FAMOUS_COUNTRIES = new Set([
  'United States', 'Canada', 'Mexico', 'Brazil', 'Argentina', 'Chile', 'Colombia', 'Peru', 'Cuba', 'Jamaica',
  'United Kingdom', 'France', 'Germany', 'Italy', 'Spain', 'Portugal', 'Netherlands', 'Belgium', 'Switzerland',
  'Austria', 'Sweden', 'Norway', 'Denmark', 'Finland', 'Iceland', 'Ireland', 'Poland', 'Ukraine', 'Russia',
  'Greece', 'Czechia', 'Hungary', 'Romania', 'Croatia', 'Serbia', 'Bulgaria', 'Slovakia', 'Slovenia',
  'Türkiye', 'Egypt', 'South Africa', 'Nigeria', 'Kenya', 'Morocco', 'Ethiopia', 'Ghana', 'Algeria', 'Tunisia',
  'China', 'Japan', 'South Korea', 'North Korea', 'India', 'Pakistan', 'Bangladesh', 'Indonesia', 'Thailand',
  'Vietnam', 'Philippines', 'Malaysia', 'Singapore', 'Iran', 'Iraq', 'Israel', 'Saudi Arabia', 'United Arab Emirates',
  'Qatar', 'Jordan', 'Lebanon', 'Nepal', 'Sri Lanka', 'Kazakhstan', 'Mongolia', 'Australia', 'New Zealand',
  'Afghanistan', 'Syria', 'Venezuela', 'Ecuador', 'Bolivia', 'Paraguay', 'Uruguay', 'Panama', 'Costa Rica',
  'Luxembourg', 'Monaco', 'Malta', 'Cyprus', 'Vatican City', 'Zimbabwe', 'Tanzania', 'Uganda', 'Senegal',
  'Uzbekistan', 'Belarus', 'Lithuania', 'Latvia', 'Estonia', 'Georgia', 'Armenia', 'Azerbaijan', 'Myanmar',
  'Cambodia', 'Laos', 'Taiwan', 'Oman', 'Kuwait', 'Bahrain', 'Yemen', 'Libya', 'Sudan', 'Madagascar', 'Fiji',
])

const FAMOUS_CAPITALS = new Set([
  'Paris', 'London', 'Tokyo', 'Rome', 'Berlin', 'Madrid', 'Lisbon', 'Amsterdam', 'Brussels', 'Vienna',
  'Prague', 'Warsaw', 'Budapest', 'Athens', 'Dublin', 'Oslo', 'Stockholm', 'Helsinki', 'Copenhagen',
  'Bern', 'Moscow', 'Kyiv', 'Istanbul', 'Ankara', 'Cairo', 'Nairobi', 'Cape Town', 'Pretoria', 'Rabat',
  'Algiers', 'Tunis', 'Abuja', 'Accra', 'Addis Ababa', 'Washington D.C.', 'Ottawa', 'Mexico City',
  'Brasília', 'Buenos Aires', 'Santiago', 'Lima', 'Bogotá', 'Caracas', 'Havana', 'Kingston', 'Panama City',
  'San José', 'Beijing', 'Seoul', 'Pyongyang', 'New Delhi', 'Islamabad', 'Dhaka', 'Kathmandu', 'Colombo',
  'Bangkok', 'Hanoi', 'Jakarta', 'Manila', 'Kuala Lumpur', 'Singapore', 'Tehran', 'Baghdad', 'Riyadh',
  'Abu Dhabi', 'Doha', 'Jerusalem', 'Amman', 'Beirut', 'Damascus', 'Kabul', 'Tashkent', 'Astana',
  'Canberra', 'Wellington', 'Suva', 'Reykjavik', 'Luxembourg', 'Monaco', 'Vatican City', 'Valletta',
  'Nicosia', 'Zagreb', 'Belgrade', 'Bucharest', 'Sofia', 'Bratislava', 'Ljubljana', 'Tallinn', 'Riga',
  'Vilnius', 'Minsk', 'Tbilisi', 'Yerevan', 'Baku', 'Ulan Bator', 'Taipei', 'Montevideo', 'Quito', 'La Paz',
  'Asunción', 'Muscat', 'Kuwait City', 'Manama', 'Khartoum', 'Dakar', 'Kampala', 'Lusaka', 'Harare',
  'Maputo', 'Tripoli', 'The Hague', 'Phnom Penh', 'Vientiane', 'Naypyidaw', 'Ngerulmud',
])

const EXTRA_SEATS = [
  ['La Paz', 'Bolivia'],
  ['Sri Jayawardenepura Kotte', 'Sri Lanka'],
  ['Mbabane', 'Eswatini'],
  ['The Hague', 'Netherlands'],
  ['Putrajaya', 'Malaysia'],
  ['Cotonou', 'Benin'],
  ['Abidjan', 'Ivory Coast'],
  ['East Jerusalem', 'Palestine'],
]

const byOfficial = new Map(wc.map(x => [x.name.official.toLowerCase(), x]))
const byCommon = new Map(wc.map(x => [x.name.common.toLowerCase(), x]))

function lookup(name, official) {
  return byOfficial.get(official.toLowerCase()) || byCommon.get(name.toLowerCase())
}

const BORDER_OVERRIDES = {
  'Sri Lanka': 0, // Adam's Bridge sandbar is not treated as a land border
  'Bahrain': 0,   // King Fahd Causeway is a bridge, not a land border
  'Singapore': 0, // Island nation (bridges/causeway to Malaysia)
  'Australia': 0,
  'Japan': 0,
  'New Zealand': 0,
  'Madagascar': 0,
  'Iceland': 0,
  'Philippines': 0,
  'Cuba': 0,
  'Jamaica': 0,
  'Cyprus': 0,
  'Malta': 0,
  'Taiwan': 0,
}

const HEMI_OVERRIDES = {
  'Kenya': 'N',       // equator passes through; majority/capital slightly south or split -> keep world-countries lat
  'DR Congo': 'S',
  'Ecuador': 'S',
}

const MAJOR_LANGS = ['English', 'French', 'Spanish', 'Arabic']
const countryByName = new Map()
const COUNTRIES = geo.map(([name, official]) => {
  const rec = lookup(name, official)
  if (!rec) throw new Error('Missing world-countries record for ' + name)
  const region = rec.region
  if (!region || region === 'Antarctic') throw new Error('Invalid region for ' + name + ': ' + region)
  const borders = BORDER_OVERRIDES[name] ?? (rec.borders ? rec.borders.length : 0)
  const lat = rec.latlng?.[0] ?? 0
  const hemisphere = HEMI_OVERRIDES[name] ?? (lat < 0 ? 'S' : 'N')
  const aliases = [...new Set([official, ...(countryAliases[name] || [])].filter(a => a && a !== name))]
  const rawLangs = rec.languages ? Object.values(rec.languages) : []
  const langs = MAJOR_LANGS.filter(l => rawLangs.includes(l))
  const euro = Boolean(rec.currencies?.EUR)
  const entry = {
    name,
    aliases,
    flag: rec.flag || '',
    region,
    subregion: rec.subregion || region,
    landlocked: !!rec.landlocked,
    borders,
    hemisphere,
    langs,
    euro,
    fame: FAMOUS_COUNTRIES.has(name) ? 1 : 0,
  }
  countryByName.set(name, entry)
  return entry
})

const CAPITALS = []
for (const [countryName, , caps] of geo) {
  const c = countryByName.get(countryName)
  const list = countryName === 'Equatorial Guinea' ? ['Ciudad de la Paz'] : caps
  for (const city of list) {
    CAPITALS.push({
      name: city,
      aliases: [...(capitalAliases[city] || [])],
      country: countryName,
      region: c.region,
      landlocked: c.landlocked,
      hemisphere: c.hemisphere,
      fame: FAMOUS_CAPITALS.has(city) ? 1 : 0,
    })
  }
}
for (const [city, countryName] of EXTRA_SEATS) {
  const c = countryByName.get(countryName)
  if (!c) throw new Error('Missing country for extra seat: ' + countryName)
  CAPITALS.push({
    name: city,
    aliases: [...(capitalAliases[city] || [])],
    country: countryName,
    region: c.region,
    landlocked: c.landlocked,
    hemisphere: c.hemisphere,
    fame: FAMOUS_CAPITALS.has(city) ? 1 : 0,
  })
}

mkdirSync('public/datasets', {recursive: true})
const out = `// Generated by scripts/build-geo.js from world-countries 5.1.0 (ODbL).
export const COUNTRIES = ${JSON.stringify(COUNTRIES)}

export const CAPITALS = ${JSON.stringify(CAPITALS)}
`
writeFileSync('public/datasets/geo-data.js', out)
console.log(`Wrote public/datasets/geo-data.js: ${COUNTRIES.length} countries (${COUNTRIES.filter(c => c.fame).length} famous), ${CAPITALS.length} capitals (${CAPITALS.filter(c => c.fame).length} famous)`)
