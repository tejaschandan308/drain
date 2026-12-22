"""Rebuilds public/datasets/ipl.js from ball-by-ball data.
Usage: python3 tools/build-ipl.py <ritesh-ojha/IPL-DATASET repo>
Teams, runs, wickets, hundreds, seasons and titles are counted from the data."""
import csv, json, sys, collections as C
src = sys.argv[1] + '/csv/'
# One franchise, whatever it was called that year
TEAM = {'Royal Challengers Bengaluru': 'RCB', 'Royal Challengers Bangalore': 'RCB', 'Kings XI Punjab': 'PBKS', 'Punjab Kings': 'PBKS', 'Delhi Daredevils': 'DC', 'Delhi Capitals': 'DC',
    'Rising Pune Supergiant': 'RPS', 'Rising Pune Supergiants': 'RPS', 'Mumbai Indians': 'MI', 'Chennai Super Kings': 'CSK', 'Kolkata Knight Riders': 'KKR', 'Rajasthan Royals': 'RR',
    'Sunrisers Hyderabad': 'SRH', 'Gujarat Titans': 'GT', 'Lucknow Super Giants': 'LSG', 'Deccan Chargers': 'DCH', 'Pune Warriors': 'PWI', 'Gujarat Lions': 'GL', 'Kochi Tuskers Kerala': 'KTK'}
# Orange Cap and Purple Cap winners, 2008 to 2026 (Wikipedia, List of IPL awards)
CAPS = set('SE Marsh,ML Hayden,SR Tendulkar,CH Gayle,MEK Hussey,RV Uthappa,DA Warner,V Kohli,KS Williamson,KL Rahul,RD Gaikwad,JC Buttler,Shubman Gill,B Sai Sudharsan,V Suryavanshi,Sohail Tanvir,RP Singh,PP Ojha,SL Malinga,M Morkel,DJ Bravo,MM Sharma,B Kumar,AJ Tye,Imran Tahir,K Rabada,HV Patel,YS Chahal,Mohammed Shami,M Prasidh Krishna'.split(','))
# Everyone who has captained a match (Wikipedia, List of IPL captains, September 2026)
CAPTAINS = set('MS Dhoni,Rohit Sharma,Virat Kohli,Gautam Gambhir,Shreyas Iyer,David Warner,Adam Gilchrist,Rishabh Pant,Hardik Pandya,Sanju Samson,KL Rahul,Shane Warne,Virender Sehwag,Ajinkya Rahane,Sachin Tendulkar,Rahul Dravid,Kumar Sangakkara,Kane Williamson,Faf du Plessis,Dinesh Karthik,Shubman Gill,Steve Smith,Yuvraj Singh,Sourav Ganguly,Pat Cummins,Suresh Raina,Ruturaj Gaikwad,George Bailey,Mahela Jayawardene,Rajat Patidar,Ravichandran Ashwin,Axar Patel,Shikhar Dhawan,Anil Kumble,Eoin Morgan,Shane Watson,Zaheer Khan,Daniel Vettori,Riyan Parag,Harbhajan Singh,Kevin Pietersen,JP Duminy,Mayank Agarwal,Glenn Maxwell,Nitish Rana,Brendon McCullum,Aiden Markram,Cameron White,David Hussey,Sam Curran,Aaron Finch,Murali Vijay,Bhuvneshwar Kumar,Ravindra Jadeja,Ishan Kishan,Kieron Pollard,Krunal Pandya,David Miller,VVS Laxman,Ricky Ponting,Suryakumar Yadav,Angelo Mathews,Shaun Pollock,Jitesh Sharma,Darren Sammy,Karun Nair,Rashid Khan,James Hopes,Yashasvi Jaiswal,Jasprit Bumrah,Nicholas Pooran,Ross Taylor,Dwayne Bravo,Manish Pandey,Parthiv Patel'.split(','))
# code in the data | shown as;aliases | country | keeps wicket | bats left | well known
ROWS = """V Kohli|Virat Kohli;Kohli|IN|0|0|1
RA Jadeja|Ravindra Jadeja;Jadeja|IN|0|1|1
RG Sharma|Rohit Sharma;Rohit|IN|0|0|1
MS Dhoni|MS Dhoni;Dhoni;Mahendra Singh Dhoni|IN|1|0|1
S Dhawan|Shikhar Dhawan;Dhawan|IN|0|1|1
SP Narine|Sunil Narine;Narine|WI|0|1|1
KD Karthik|Dinesh Karthik;Karthik;DK|IN|1|0|1
B Kumar|Bhuvneshwar Kumar;Bhuvi|IN|0|0|1
R Ashwin|Ravichandran Ashwin;Ashwin;R Ashwin|IN|0|0|1
SK Raina|Suresh Raina;Raina|IN|0|1|1
DA Warner|David Warner;Warner|AU|0|1|1
AM Rahane|Ajinkya Rahane;Rahane|IN|0|0|1
YS Chahal|Yuzvendra Chahal;Chahal|IN|0|0|1
PP Chawla|Piyush Chawla;Chawla|IN|0|1|1
RV Uthappa|Robin Uthappa;Uthappa|IN|1|0|1
AR Patel|Axar Patel;Axar|IN|0|1|1
DJ Bravo|Dwayne Bravo;Bravo|WI|0|0|1
KA Pollard|Kieron Pollard;Pollard|WI|0|0|1
SV Samson|Sanju Samson;Samson|IN|1|0|1
AT Rayudu|Ambati Rayudu;Rayudu|IN|1|0|1
AB de Villiers|AB de Villiers;ABD;De Villiers|SA|1|0|1
KL Rahul|KL Rahul;Lokesh Rahul|IN|1|0|1
SR Watson|Shane Watson;Watson|AU|0|0|1
SA Yadav|Suryakumar Yadav;Surya;SKY|IN|0|0|1
HH Pandya|Hardik Pandya;Hardik|IN|0|0|1
Rashid Khan|Rashid Khan;Rashid|AF|0|0|1
A Mishra|Amit Mishra|IN|0|0|1
AD Russell|Andre Russell;Russell|WI|0|0|1
JJ Bumrah|Jasprit Bumrah;Bumrah|IN|0|0|1
Harbhajan Singh|Harbhajan Singh;Harbhajan;Bhajji|IN|0|0|1
YK Pathan|Yusuf Pathan|IN|0|0|1
MK Pandey|Manish Pandey|IN|0|0|1
KH Pandya|Krunal Pandya;Krunal|IN|0|1|1
CH Gayle|Chris Gayle;Gayle|WI|0|1|1
F du Plessis|Faf du Plessis;Faf;Du Plessis|SA|0|0|1
G Gambhir|Gautam Gambhir;Gambhir|IN|0|1|1
JC Buttler|Jos Buttler;Buttler|EN|1|0|1
SS Iyer|Shreyas Iyer|IN|0|0|1
UT Yadav|Umesh Yadav|IN|0|0|1
Shubman Gill|Shubman Gill;Gill|IN|0|0|1
Sandeep Sharma|Sandeep Sharma|IN|0|0|0
WP Saha|Wriddhiman Saha;Saha|IN|1|0|1
GJ Maxwell|Glenn Maxwell;Maxwell|AU|0|0|1
SL Malinga|Lasith Malinga;Malinga|LK|0|0|1
RR Pant|Rishabh Pant;Pant|IN|1|1|1
DA Miller|David Miller;Miller|SA|0|1|1
Mohammed Shami|Mohammed Shami;Shami|IN|0|0|1
HV Patel|Harshal Patel|IN|0|0|1
Yuvraj Singh|Yuvraj Singh;Yuvraj|IN|0|1|1
Ishan Kishan|Ishan Kishan|IN|1|1|1
TA Boult|Trent Boult;Boult|NZ|0|0|1
Mohammed Siraj|Mohammed Siraj;Siraj|IN|0|0|1
MM Sharma|Mohit Sharma|IN|0|0|0
N Rana|Nitish Rana|IN|0|1|1
PA Patel|Parthiv Patel;Parthiv|IN|1|1|1
MP Stoinis|Marcus Stoinis;Stoinis|AU|0|0|1
K Rabada|Kagiso Rabada;Rabada|SA|0|1|1
Q de Kock|Quinton de Kock;De Kock|SA|1|1|1
SN Thakur|Shardul Thakur;Thakur|IN|0|0|1
JH Kallis|Jacques Kallis;Kallis|SA|0|0|1
MA Agarwal|Mayank Agarwal|IN|0|0|1
JD Unadkat|Jaydev Unadkat;Unadkat|IN|0|0|1
Kuldeep Yadav|Kuldeep Yadav;Kuldeep|IN|0|1|1
P Kumar|Praveen Kumar|IN|0|0|0
IK Pathan|Irfan Pathan|IN|0|1|1
I Sharma|Ishant Sharma;Ishant|IN|0|0|1
R Vinay Kumar|Vinay Kumar;R Vinay Kumar|IN|0|0|0
BB McCullum|Brendon McCullum;McCullum|NZ|1|0|1
R Tewatia|Rahul Tewatia;Tewatia|IN|0|1|1
V Sehwag|Virender Sehwag;Sehwag|IN|0|0|1
Arshdeep Singh|Arshdeep Singh;Arshdeep|IN|0|1|1
M Vijay|Murali Vijay|IN|0|0|0
JA Morkel|Albie Morkel|SA|0|1|0
DL Chahar|Deepak Chahar|IN|0|0|1
Z Khan|Zaheer Khan;Zaheer|IN|0|0|1
DJ Hooda|Deepak Hooda|IN|0|0|0
CV Varun|Varun Chakravarthy;Varun Chakaravarthy|IN|0|0|1
DR Smith|Dwayne Smith|WI|0|0|0
N Pooran|Nicholas Pooran;Pooran|WI|1|1|1
SPD Smith|Steve Smith;Steven Smith|AU|0|0|1
DW Steyn|Dale Steyn;Steyn|SA|0|0|1
CH Morris|Chris Morris|SA|0|0|1
A Nehra|Ashish Nehra;Nehra|IN|0|0|1
Abhishek Sharma|Abhishek Sharma|IN|0|1|1
RA Tripathi|Rahul Tripathi|IN|?|0|0
RD Gaikwad|Ruturaj Gaikwad;Gaikwad|IN|0|0|1
KV Sharma|Karn Sharma|IN|0|1|0
PJ Cummins|Pat Cummins;Cummins|AU|0|0|1
Mandeep Singh|Mandeep Singh|IN|?|0|0
NV Ojha|Naman Ojha|IN|1|0|0
PP Ojha|Pragyan Ojha|IN|0|1|0
R Parag|Riyan Parag;Parag|IN|0|0|1
S Dube|Shivam Dube;Dube|IN|0|1|1
JP Duminy|JP Duminy;Duminy|SA|0|1|0
YBK Jaiswal|Yashasvi Jaiswal;Jaiswal|IN|0|1|1
D Padikkal|Devdutt Padikkal;Padikkal|IN|0|1|1
Avesh Khan|Avesh Khan|IN|0|0|0
AJ Finch|Aaron Finch;Finch|AU|0|0|1
R Dravid|Rahul Dravid;Dravid|IN|?|0|1
RP Singh|RP Singh|IN|0|0|0
Ravi Bishnoi|Ravi Bishnoi;Bishnoi|IN|0|0|1
MK Tiwary|Manoj Tiwary|IN|0|0|0
MR Marsh|Mitchell Marsh;Mitch Marsh|AU|0|0|1
M Prasidh Krishna|Prasidh Krishna|IN|0|0|0
KK Ahmed|Khaleel Ahmed|IN|0|0|0
SR Tendulkar|Sachin Tendulkar;Sachin;Tendulkar|IN|0|0|1
SE Marsh|Shaun Marsh|AU|0|1|0
RD Chahar|Rahul Chahar|IN|0|0|0
SO Hetmyer|Shimron Hetmyer;Hetmyer|WI|0|1|1
Shakib Al Hasan|Shakib Al Hasan;Shakib|BD|0|1|1
AC Gilchrist|Adam Gilchrist;Gilchrist|AU|1|1|1
KS Williamson|Kane Williamson;Williamson|NZ|0|0|1
JC Archer|Jofra Archer;Archer|EN|0|0|1
Washington Sundar|Washington Sundar|IN|0|1|1
STR Binny|Stuart Binny|IN|0|0|0
S Badrinath|Subramaniam Badrinath;Badrinath|IN|0|0|0
MM Ali|Moeen Ali;Moeen|EN|0|1|1
KK Nair|Karun Nair|IN|0|0|0
SM Curran|Sam Curran|EN|0|1|1
PP Shaw|Prithvi Shaw|IN|0|0|1
KM Jadhav|Kedar Jadhav|IN|1|0|0
DPMD Jayawardene|Mahela Jayawardene;Jayawardene|LK|0|0|1
AB Dinda|Ashok Dinda;Dinda|IN|0|0|0
L Balaji|Lakshmipathy Balaji;Balaji|IN|0|0|0
M Morkel|Morne Morkel|SA|0|1|0
T Natarajan|T Natarajan;Natarajan|IN|0|1|0
B Sai Sudharsan|Sai Sudharsan;Sudharsan|IN|0|1|1
EJG Morgan|Eoin Morgan;Morgan|EN|0|1|1
H Klaasen|Heinrich Klaasen;Klaasen|SA|1|0|1
MC Henriques|Moises Henriques|AU|0|0|0
V Shankar|Vijay Shankar|IN|0|0|0
AK Markram|Aiden Markram;Markram|SA|0|0|1
Imran Tahir|Imran Tahir|SA|0|0|1
Tilak Varma|Tilak Varma|IN|0|1|1
JP Faulkner|James Faulkner|AU|0|0|0
MM Patel|Munaf Patel|IN|0|0|0
KC Sangakkara|Kumar Sangakkara;Sangakkara|LK|1|1|1
P Simran Singh|Prabhsimran Singh;Prabhsimran|IN|1|0|1
BJ Hodge|Brad Hodge|AU|0|0|0
VR Iyer|Venkatesh Iyer|IN|0|1|1
JO Holder|Jason Holder|WI|0|0|0
MA Starc|Mitchell Starc;Starc|AU|0|1|1
M Muralitharan|Muttiah Muralitharan;Muralitharan;Murali|LK|0|0|1
MEK Hussey|Michael Hussey;Mike Hussey|AU|0|1|1
RK Singh|Rinku Singh;Rinku|IN|0|1|1
MJ McClenaghan|Mitchell McClenaghan|NZ|0|1|0
Mustafizur Rahman|Mustafizur Rahman;Mustafizur|BD|0|1|0
DJ Hussey|David Hussey|AU|0|0|0
JR Hazlewood|Josh Hazlewood;Hazlewood|AU|0|1|1
MG Johnson|Mitchell Johnson|AU|0|1|1
SC Ganguly|Sourav Ganguly;Ganguly|IN|0|1|1
JM Sharma|Jitesh Sharma|IN|1|0|0
A Badoni|Ayush Badoni|IN|0|0|0
SK Warne|Shane Warne;Warne|AU|0|0|1
RM Patidar|Rajat Patidar;Patidar|IN|0|0|1
TH David|Tim David|AU|0|0|1
TM Head|Travis Head|AU|0|1|1
JM Bairstow|Jonny Bairstow;Bairstow|EN|1|0|1
Noor Ahmad|Noor Ahmad|AF|0|0|0
A Nortje|Anrich Nortje;Nortje|SA|0|0|0
LH Ferguson|Lockie Ferguson|NZ|0|0|0
TG Southee|Tim Southee|NZ|0|0|0
BA Stokes|Ben Stokes;Stokes|EN|0|1|1
Dhruv Jurel|Dhruv Jurel;Jurel|IN|1|0|0
LS Livingstone|Liam Livingstone|EN|0|0|1
DT Christian|Dan Christian|AU|0|0|0
AD Mathews|Angelo Mathews|LK|0|0|0
C Green|Cameron Green|AU|0|0|1
M Shahrukh Khan|Shahrukh Khan;M Shahrukh Khan|IN|0|0|0
M Jansen|Marco Jansen|SA|0|0|0
TM Dilshan|Tillakaratne Dilshan;Dilshan|LK|?|0|0
AM Nayar|Abhishek Nayar|IN|0|1|0
LRPL Taylor|Ross Taylor|NZ|0|0|1
Shashank Singh|Shashank Singh|IN|0|0|0
A Symonds|Andrew Symonds;Symonds|AU|0|0|1
SN Khan|Sarfaraz Khan|IN|?|0|0
CA Lynn|Chris Lynn|AU|0|0|0
T Stubbs|Tristan Stubbs|SA|1|0|0
A Kumble|Anil Kumble;Kumble|IN|0|0|1
CL White|Cameron White|AU|0|0|0
S Sreesanth|S Sreesanth;Sreesanth|IN|0|0|1
PD Salt|Phil Salt;Salt|EN|1|0|1
Yash Dayal|Yash Dayal|IN|0|?|0
Nithish Kumar Reddy|Nitish Kumar Reddy;Nitish Reddy|IN|0|0|0
Mukesh Kumar|Mukesh Kumar|IN|0|0|0
PWH de Silva|Wanindu Hasaranga;Hasaranga|LK|0|0|0
KP Pietersen|Kevin Pietersen;Pietersen|EN|0|0|1
N Wadhera|Nehal Wadhera|IN|0|1|0
M Pathirana|Matheesha Pathirana;Pathirana|LK|0|0|1
M Theekshana|Maheesh Theekshana;Theekshana|LK|0|0|0
Harshit Rana|Harshit Rana|IN|0|0|0
AJ Tye|Andrew Tye|AU|0|0|0
ML Hayden|Matthew Hayden;Hayden|AU|0|1|1
MJ Santner|Mitchell Santner;Santner|NZ|0|1|0
HH Gibbs|Herschelle Gibbs|SA|0|0|0
ST Jayasuriya|Sanath Jayasuriya;Jayasuriya|LK|0|1|1
B Lee|Brett Lee|AU|0|0|1
VVS Laxman|VVS Laxman;Laxman|IN|0|0|1
DL Vettori|Daniel Vettori;Vettori|NZ|0|1|1
GJ Bailey|George Bailey|AU|0|0|0
DJG Sammy|Darren Sammy;Sammy|WI|0|0|0
V Suryavanshi|Vaibhav Sooryavanshi;Vaibhav Suryavanshi;Sooryavanshi;Suryavanshi|IN|0|1|1
Priyansh Arya|Priyansh Arya|IN|0|1|0
R Ravindra|Rachin Ravindra;Rachin|NZ|0|1|1
DP Conway|Devon Conway;Conway|NZ|?|1|1
Umran Malik|Umran Malik|IN|0|0|1
Shoaib Malik|Shoaib Malik|PK|0|0|1
Shoaib Akhtar|Shoaib Akhtar|PK|0|0|1
Shahid Afridi|Shahid Afridi;Afridi|PK|0|0|1
Sohail Tanvir|Sohail Tanvir|PK|0|1|0
M Kaif|Mohammad Kaif;Kaif|IN|0|0|1
RD Rickelton|Ryan Rickelton|SA|1|1|0
A Mhatre|Ayush Mhatre|IN|0|0|0
D Brevis|Dewald Brevis;Brevis|SA|0|0|0
Mohammad Nabi|Mohammad Nabi|AF|0|0|0
LMP Simmons|Lendl Simmons|WI|?|0|0
WG Jacks|Will Jacks|EN|0|0|0
GC Smith|Graeme Smith|SA|0|1|1
GD McGrath|Glenn McGrath;McGrath|AU|0|0|1
R Shepherd|Romario Shepherd|WI|0|0|0
JP Inglis|Josh Inglis|AU|1|0|0
HC Brook|Harry Brook|EN|0|0|1
CA Pujara|Cheteshwar Pujara;Pujara|IN|0|0|1
Rahmanullah Gurbaz|Rahmanullah Gurbaz;Gurbaz|AF|1|0|0
JP Behrendorff|Jason Behrendorff|AU|0|0|0""".split('\n')

flag = lambda s: None if s == '?' else s == '1'
played, teams, sides, final = C.Counter(), C.defaultdict(set), C.defaultdict(set), {}
for m in csv.DictReader(open(src + 'Match_Info.csv')):
    y = m['match_date'][:4]
    if y not in final or m['match_date'] > final[y][0]: final[y] = (m['match_date'], TEAM.get(m['winner']))
    for t in '12':
        team = TEAM[m[f'team{t}']]
        for p in m[f'team{t}_players'].split(', '):
            played[p] += 1; teams[p].add(team); sides[p].add((y, team))
runs, wickets, hundreds, innings = C.Counter(), C.Counter(), C.Counter(), C.Counter()
NOT_BOWLER = {'run out', 'retired hurt', 'retired out', 'obstructing the field', 'NA'}
for r in csv.DictReader(open(src + 'Ball_By_Ball_Match_Data.csv')):
    if int(r['Innings']) > 2: continue  # super overs don't count
    n = int(r['BatsmanRun']); runs[r['Batter']] += n; innings[r['ID'], r['Batter']] += n
    if r['IsWicketDelivery'] == '1' and r['Kind'] not in NOT_BOWLER: wickets[r['Bowler']] += 1
for (_, p), n in innings.items():
    if n >= 100: hundreds[p] += 1
champions = {(y, t) for y, (_, t) in final.items()}
assert len(champions) == len(final) and all(t for _, t in champions)
latest = max(final)
out = []
for line in ROWS:
    code, names, country, keeper, left, fame = line.split('|')
    assert played[code], f'{code} is not in the data'
    n = names.split(';')
    out.append({'name': n[0], 'aliases': n[1:], 'country': country, 'keeper': flag(keeper), 'captain': n[0] in CAPTAINS, 'left': flag(left),
        'teams': sorted(teams[code]), 'matches': played[code], 'runs': runs[code], 'wickets': wickets[code], 'hundreds': hundreds[code],
        'title': bool(sides[code] & champions), 'cap': code in CAPS, 'first': any(y == '2008' for y, _ in sides[code]),
        'now': any(y == latest for y, _ in sides[code]), 'fame': int(fame)})
absent = CAPTAINS - {r['name'] for r in out}
assert absent == {'Ricky Ponting', 'Shaun Pollock', 'James Hopes'}, absent
missing = CAPS - {l.split('|')[0] for l in ROWS}
assert not missing, missing
with open('public/datasets/ipl.js', 'w') as f:
    f.write(f'// Generated by tools/build-ipl.py from Cricsheet data via ritesh-ojha/IPL-DATASET (MIT). Covers 2008 to {latest}.\n// Names, countries, keepers and batting hand are entered by hand. Captains and cap winners: Wikipedia.\n')
    f.write('export const IPL = [\n' + ',\n'.join('  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in out) + ',\n]\n')
print('ipl.js', len(out), 'seasons', len(final))
for k in ('Virat Kohli', 'MS Dhoni', 'Chris Gayle', 'Rashid Khan'): print([r for r in out if r['name'] == k][0])
