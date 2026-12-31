// Real trainers and jockeys, matched to the horse wherever that could be found. How each one was matched is in HORSES.csv.
// One horse to a line: name|trainer|jockeys who have ridden it, most relevant first. A line with no jockeys gets a stand-in from RIDERS.
// The races, form, prices and results in the game are made up, so nothing here may say anything about how a real person trains or rides.
const read=s=>s.split('\n').map(l=>{const [name,trainer,riders]=l.split('|');return [name,{trainer,riders:riders?riders.split(','):[]}]});
// Working jockeys used when a horse has no known rider, or its rider is already on another horse in the race.
export const RIDERS={
 flat:'Hollie Doyle;Saffie Osborne;Rob Hornby;Luke Morris;David Egan;Hayley Turner;Jason Hart;Daniel Tudhope;Paul Mulrennan;Rossa Ryan;Clifford Lee;Billy Lee;Gary Carroll;Joe Fanning;Richard Kingscote;David Probert'.split(';'),
 jump:'Sean Bowen;Brian Hughes;Harry Skelton;Gavin Sheehan;Jonathan England;Lilly Pinchin;Charlie Hammond;Charlie Todd;Craig Nichol;Tom Cannon;Ciaran Gethings;Harry Bannister;Sean Quinlan;Danny McMenamin'.split(';')
};
const flat=read(`Calandagan|Francis-Henri Graffard|Mickael Barzalona
Ombudsman|John & Thady Gosden|William Buick
Daryz|Francis-Henri Graffard|Mickael Barzalona
Bow Echo|George Boughey|Billy Loughnane
Item|Andrew Balding|Colin Keane
Almaqam|Ed Walker|Kieran Shoemark
Bay City Roller|George Scott|Oisin Murphy
Gstaad|Aidan O'Brien|Ryan Moore
Notable Speech|Charlie Appleby|William Buick
Scandinavia|Aidan O'Brien|Ryan Moore
Constitution River|Aidan O'Brien|Ryan Moore
Erdenali|Francis-Henri Graffard|Mickael Barzalona
Kalpana|Andrew Balding|Colin Keane
Maltese Cross|William Haggas|Tom Marquand
Almeraq|William Haggas|Tom Marquand
Benvenuto Cellini|Aidan O'Brien|Ryan Moore
Opera Ballo|Charlie Appleby|Billy Loughnane
Royal Champion|Karl Burke|Clifford Lee
Trawlerman|John & Thady Gosden|William Buick
Ka Ying Rising|David Hayes|Zac Purton
Romantic Warrior|Danny Shum|James McDonald
Forever Young|Yoshito Yahagi|Ryusei Sakai
Croix du Nord|Takashi Saito|Yuichi Kitamura
Masquerade Ball|Takahisa Tezuka|Christophe Lemaire
Meisho Tabaru|Mamoru Ishibashi|Yutaka Take
Sovereignty|William Mott|Junior Alvarado
Nysos|Bob Baffert|Flavien Prat,Juan Hernandez
Magnitude|Steven Asmussen|José Ortiz
White Abarrio|Richard Dutrow Jr.|Irad Ortiz Jr.
Knightsbridge|William Mott|Junior Alvarado
Englishman|Cherie DeVaux|José Ortiz
Delacroix|Aidan O'Brien|Ryan Moore
Field of Gold|John & Thady Gosden|Colin Keane,Kieran Shoemark
Fierceness|Todd Pletcher|John Velazquez
Jan Brueghel|Aidan O'Brien|Ryan Moore
Anmaat|Owen Burrows|Jim Crowley
Minnie Hauk|Aidan O'Brien|Ryan Moore
Journalism|Michael McCarthy|Umberto Rispoli
Ethical Diamond|Willie Mullins|Dylan Browne McMonagle
Los Angeles|Aidan O'Brien|Ryan Moore
Rebel's Romance|Charlie Appleby|William Buick
Ruling Court|Charlie Appleby|William Buick
Sosie|André Fabre|Maxime Guyon
Voyage Bubble|Ricky Yiu|James McDonald
Al Riffa|Joseph O'Brien|Dylan Browne McMonagle
Diego Velasquez|Aidan O'Brien|Ryan Moore,Christophe Soumillon
Giavellotto|Marco Botti|Oisin Murphy
Lambourn|Aidan O'Brien|Wayne Lordan
Lazzat|Jérôme Reynier|James Doyle
Via Sistina|Chris Waller|James McDonald
Whirl|Aidan O'Brien|Ryan Moore,Wayne Lordan
Zeus Olympios|Karl Burke|Clifford Lee
Sierra Leone|Chad Brown|Flavien Prat
Mindframe|Todd Pletcher|Irad Ortiz Jr.
Danon Decile|Shogo Yasuda|Keita Tosaki
City of Troy|Aidan O'Brien|Ryan Moore
Goliath|Francis-Henri Graffard|Christophe Soumillon
Charyn|Roger Varian|Silvestre de Sousa
Economics|William Haggas|Tom Marquand
Audience|John & Thady Gosden|Robert Havlin
Auguste Rodin|Aidan O'Brien|Ryan Moore
Bluestocking|Ralph Beckett|Rossa Ryan
Kyprios|Aidan O'Brien|Ryan Moore
Rosallion|Richard Hannon|Sean Levey
White Birch|John Joseph Murphy|Dylan Browne McMonagle,Colin Keane
Aventure|Christophe Ferland|Maxime Guyon
Facteur Cheval|Jérôme Reynier|Maxime Guyon
Fantastic Moon|Sarah Steinberg|René Piechulek
Henry Longfellow|Aidan O'Brien|Ryan Moore
Look de Vega|Carlos & Yann Lerner|Ronan Thomas
Tribalist|André Fabre|Mickael Barzalona
Zarakem|Jérôme Reynier|Maxime Guyon
Mystik Dan|Kenneth McPeek|Brian Hernandez Jr.
Thorpedo Anna|Kenneth McPeek|Brian Hernandez Jr.
Laurel River|Bhupat Seemar|Tadhg O'Shea
Do Deuce|Yasuo Tomomichi|Yutaka Take
Equinox|Tetsuya Kimura|Christophe Lemaire
Ace Impact|Jean-Claude Rouget|Cristian Demuro
Mostahdaf|John & Thady Gosden|Jim Crowley
Big Rock|Christopher Head|Aurélien Lemaitre
Hukum|Owen Burrows|Jim Crowley
Westover|Ralph Beckett|Rob Hornby,Colin Keane
Paddington|Aidan O'Brien|Ryan Moore
Luxembourg|Aidan O'Brien|Ryan Moore
Onesto|Fabrice Chappet|Maxime Guyon,Stéphane Pasquier
King of Steel|Roger Varian|Frankie Dettori
Bay Bridge|Sir Michael Stoute|Richard Kingscote
Dubai Honour|William Haggas|Tom Marquand
Emily Upjohn|John & Thady Gosden|William Buick,Frankie Dettori
Triple Time|Kevin Ryan|Neil Callan
Continuous|Aidan O'Brien|Ryan Moore
Inspiral|John & Thady Gosden|Frankie Dettori
Lord North|John Gosden|James Doyle
Nashwa|John & Thady Gosden|Hollie Doyle
Nations Pride|Charlie Appleby|William Buick
Shaquille|Julie Camacho|Oisin Murphy,Rossa Ryan
Master of The Seas|Charlie Appleby|William Buick
Golden Sixty|Francis Lui|Vincent Ho
Lucky Sweynesse|Manfred Man|Zac Purton
Flightline|John Sadler|Flavien Prat
Baaeed|William Haggas|Jim Crowley
Vadeni|Jean-Claude Rouget|Christophe Soumillon
Pyledriver|William Muir & Chris Grassick|PJ McDonald
Torquator Tasso|Marcel Weiss|René Piechulek
Alpinista|Sir Mark Prescott|Luke Morris
Desert Crown|Sir Michael Stoute|Richard Kingscote
State Of Rest|Joseph O'Brien|Shane Crosse
Adayar|Charlie Appleby|Adam Kirby,William Buick
Coroebus|Charlie Appleby|James Doyle
Minzaal|Owen Burrows|Jim Crowley
Modern Games|Charlie Appleby|William Buick
My Prospero|William Haggas|Tom Marquand
Trueshan|Alan King|Hollie Doyle
Dreamloper|Ed Walker|Kieran Shoemark
El Bodegon|James Ferguson|Ioritz Mendizabal
Light Infantry|David Simcock|Jamie Spencer
Mishriff|John & Thady Gosden|David Egan
Nature Strip|Chris Waller|James McDonald
Frankel|Sir Henry Cecil|Tom Queally
Enable|John Gosden|Frankie Dettori
Sea the Stars|John Oxx|Mick Kinane
St Mark's Basilica|Aidan O'Brien|Ryan Moore
Ghaiyyath|Charlie Appleby|William Buick
Roaring Lion|John Gosden|Oisin Murphy
Minding|Aidan O'Brien|Ryan Moore
Ouija Board|Ed Dunlop|Olivier Peslier
Goldikova|Freddy Head|Olivier Peslier
Lochsong|Ian Balding|Frankie Dettori
Stradivarius|John Gosden|Frankie Dettori
Yeats|Aidan O'Brien|Kieren Fallon,Mick Kinane,Johnny Murtagh
Crystal Ocean|Sir Michael Stoute|Frankie Dettori
Waldgeist|André Fabre|Pierre-Charles Boudot
Battaash|Charles Hills|Jim Crowley
Benbatl|Saeed bin Suroor|Oisin Murphy
Blue Point|Charlie Appleby|James Doyle
Magical|Aidan O'Brien|Donnacha O'Brien
Old Persian|Charlie Appleby|William Buick
Ten Sovereigns|Aidan O'Brien|Ryan Moore,Donnacha O'Brien
Mustashry|Sir Michael Stoute|Jim Crowley
Too Darn Hot|John Gosden|Frankie Dettori
Elarqam|Mark Johnston|Jim Crowley
King of Change|Richard Hannon|Sean Levey
Magna Grecia|Aidan O'Brien|Donnacha O'Brien
Addeybb|William Haggas|Tom Marquand
Advertise|Martyn Meade|Frankie Dettori
Kew Gardens|Aidan O'Brien|Ryan Moore
Phoenix of Spain|Charles Hills|Jamie Spencer
Regal Reality|Sir Michael Stoute|Richard Kingscote
Anthony Van Dyck|Aidan O'Brien|Seamie Heffernan
Circus Maximus|Aidan O'Brien|Ryan Moore
Cross Counter|Charlie Appleby|Kerrin McEvoy,James Doyle
Hello Youmzain|Kevin Ryan|James Doyle
Logician|John Gosden|Frankie Dettori
Romanised|Ken Condon|Billy Lee,Shane Foley
Winx|Chris Waller|Hugh Bowman
Almond Eye|Sakae Kunieda|Christophe Lemaire
Lys Gracieux|Yoshito Yahagi|Damian Lane
Sottsass|Jean-Claude Rouget|Cristian Demuro
Almanzor|Jean-Claude Rouget|Christophe Soumillon
Found|Aidan O'Brien|Ryan Moore
Postponed|Luca Cumani|Andrea Atzeni
Fascinating Rock|Dermot Weld|Pat Smullen
Highland Reel|Aidan O'Brien|Ryan Moore
Limato|Henry Candy|Harry Bentley
Ribchester|Richard Fahey|William Buick,James Doyle
Galileo Gold|Hugo Palmer|Frankie Dettori
Harzand|Dermot Weld|Pat Smullen
Mecca's Angel|Michael Dods|Paul Mulrennan
Jack Hobbs|John Gosden|William Buick
Jet Setting|Adrian Keatley|Shane Foley
Lightning Spear|David Simcock|Oisin Murphy,Silvestre de Sousa
Order of St George|Aidan O'Brien|Ryan Moore
Belardo|Roger Varian|Andrea Atzeni
Idaho|Aidan O'Brien|Seamie Heffernan,Ryan Moore
Seventh Heaven|Aidan O'Brien|Seamie Heffernan,Colm O'Donoghue
Time Test|Roger Charlton|Frankie Dettori
California Chrome|Art Sherman|Victor Espinoza
Arrogate|Bob Baffert|Mike Smith
Cirrus des Aigles|Corine Barande-Barbe|Christophe Soumillon
Excelebration|Aidan O'Brien|Joseph O'Brien
Black Caviar|Peter Moody|Luke Nolen
Orfevre|Yasutoshi Ikee|Kenichi Ikezoe
Nathaniel|John Gosden|William Buick
So You Think|Aidan O'Brien|Seamie Heffernan,Joseph O'Brien
Camelot|Aidan O'Brien|Joseph O'Brien
Cityscape|Roger Charlton|James Doyle
Danedream|Peter Schiergen|Andrasch Starke
Farhh|Saeed bin Suroor|Silvestre de Sousa
Snow Fairy|Ed Dunlop|Ryan Moore,Frankie Dettori
St Nicholas Abbey|Aidan O'Brien|Joseph O'Brien
Moonlight Cloud|Freddy Head|Thierry Jarnet
Wise Dan|Charles LoPresti|John Velazquez
Animal Kingdom|Graham Motion|John Velazquez,Joel Rosario
Galileo|Aidan O'Brien|Mick Kinane
High Chaparral|Aidan O'Brien|Johnny Murtagh
Nijinsky|Vincent O'Brien|Lester Piggott
Sir Ivor|Vincent O'Brien|Lester Piggott
Roberto|Vincent O'Brien|Lester Piggott
The Minstrel|Vincent O'Brien|Lester Piggott
Teenoso|Geoff Wragg|Lester Piggott
Australia|Aidan O'Brien|Joseph O'Brien
Ruler of the World|Aidan O'Brien|Ryan Moore
Wings of Eagles|Aidan O'Brien|Padraig Beggy
Serpentine|Aidan O'Brien|Emmet McNamara
Pour Moi|André Fabre|Mickael Barzalona
Christmas Day|Aidan O'Brien|Ronan Whelan
Double Trigger|Mark Johnston|Jason Weaver
Kayf Tara|Saeed bin Suroor|Frankie Dettori,Mick Kinane
Papineau|Saeed bin Suroor|Frankie Dettori
Westerner|Elie Lellouche|Olivier Peslier
Fame and Glory|Aidan O'Brien|Jamie Spencer
Estimate|Sir Michael Stoute|Ryan Moore
Leading Light|Aidan O'Brien|Joseph O'Brien
Trip To Paris|Ed Dunlop|Graham Lee
Subjectivist|Mark Johnston|Joe Fanning
Courage Mon Ami|John & Thady Gosden|Frankie Dettori
Ardross|Sir Henry Cecil|Lester Piggott
Classic Cliche|Saeed bin Suroor|Mick Kinane
Mozart|Aidan O'Brien|Mick Kinane
Starspangledbanner|Aidan O'Brien|Johnny Murtagh
Ten Bob Tony|Ed Walker|Kieran Shoemark
Great Barrier Reef|Aidan O'Brien|Wayne Lordan
Mission Central|Aidan O'Brien|Ryan Moore
Kizlyar|Joseph O'Brien|J M Sheridan
Map Of Stars|Francis-Henri Graffard|James McDonald
Daiquiri Bay|Alan King|Rossa Ryan
Victorious|Aidan O'Brien|Ryan Moore
Limestone|Joseph O'Brien|Dylan Browne McMonagle
Blue Bolt|Andrew Balding|Colin Keane
Rogue Diplomat|James Owen|Harry Davies
Alobayyah|William Haggas|Tom Marquand
King Of Cloughan|Joseph O'Brien|Billy Loughnane
Nola Soul|Fozzy Stack|Seamie Heffernan
Enceladus|Joseph O'Brien|Ryan Moore
Earth Shot|William Haggas|James Doyle
Moonfall|George Boughey|Zac Lloyd
Generic|Andrew Balding|James Doyle
Mezcala|Jack Channon|Tom Marquand
Libertango|George Boughey|Billy Loughnane
Venetian Sun|Karl Burke|Clifford Lee
Opportunity|William Haggas|James McDonald
Precise|Aidan O'Brien|Ryan Moore
Green Carrera|Joseph O'Brien|Mickael Barzalona
Causeway|Aidan O'Brien|Ryan Moore
Bacio|Wesley Ward|Juan Hernandez
Orthodox|Clive Cox|Rossa Ryan
Thesecretadversary|Fozzy Stack|Seamie Heffernan
Double Rush|Andrew Balding|Shane Foley
Lost Boys|David Menuisier|James McDonald
Illinois|Aidan O'Brien|Ryan Moore
Sun Goddess|Aidan O'Brien|Ryan Moore
French Master|John & Thady Gosden|James Doyle
Docklands|Harry Eustace|Mark Zahra
More Thunder|William Haggas|Tom Marquand
Senorita Bonita|Simon & Ed Crisford|William Buick
Damysus|John & Thady Gosden|James Doyle
Hoof Hearted|Ger Lyons
Passing Wind|David O'Meara
Ha Ha Ha|Jessica Harrington|Shane Foley
Wear The Fox Hat|W J Cargeeg
Whykickamoocow|David O'Meara
Maythehorsebewithu|Richard Fahey
Weigh Anchor|Donald McCain|Paul Mulrennan
Thewifedoesntknow|Eddie Broome|Carlos Marquez Jr.
Mywifenosevrything|Jane Cibelli|Elvis Trujillo
Onoitsmymothernlaw|David O'Meara
Waikikamukau|Kevin Ryan
Horsey McHorseface|Bjorn Baker|Keagan Latham
Stopchargingmaria|Todd Pletcher|Javier Castellano
Stopshoppingmaria|Todd Pletcher|John Velazquez
Pants On Fire|Kelly Breen|Rosie Napravnik,Paco Lopez
Whyistherumgone|T Taylor
You're A Nation|Hughie Morrison
Hot King Prawn|John Size|João Moreira,Karis Teetan
Big Orange|Michael Bell|James Doyle
Mr Brightside|Ben, Will & JD Hayes|Craig Williams
You Can Smile|Yasuo Tomomichi|Yasunari Iwata
Gronkowski|Salem bin Ghadayer|Oisin Murphy
Hot Rod Charlie|Doug O'Neill|Flavien Prat
I'll Have Another|Doug O'Neill|Mario Gutierrez
Groupie Doll|William Bradley|Rajiv Maragh
Tuco Salamanca|Ollie Sangster|Jamie Spencer,Shane Foley
The Fingal Raven|Jamie Osborne|Saffie Osborne
Philly Lishes|Richard Baltas|Diego Herrera
Phil Drake|François Mathet|Freddie Palmer
Phil's Power|Cliffie Miller|Calvin Habib
Chloe|H Shimizu|Gérald Mossé
Chloe's Boy|Richard Fahey
Chloe's Courage|John Ryan
Chloe's Dream|Linda Perratt|Duran Fentiman
Princess Chloe|Justin Snaith|Richard Fourie
Chloe's Puppet|Robert Anderson
Michael's Well|Eddie & Patrick Harty
Mr Michael|Adrian Brendan Joyce|Ross Coakley
Michael Corleone|Martyn Meade|Luke Morris
Skellig Michael|Ben Haslam
Miracle Michael|Kevin Ryan
Yer Tekkin Mick|Michael Appleby|Theodore Ladd
Where's Mick|Hughie Morrison
Motown Mick|Richard Hannon|Thore Hammer-Hansen
Deptford Mick|Rae Guest|Kieran O'Neill
Let's Go Mick|David O'Meara
Mick Smyth|S M Duffy|Shane Foley
Manager Mick|John Norton|Paddy Aspell,Amy Ryan
Lairy Mary|Tim Easterby|Duran Fentiman
Mary Makebelieve|N Stokes|Seamie Heffernan
Lady Mary|Andreas Suborics|Vincent Ho
Mary McPhee|Charles Hills|Martin Harley
Highland Mary|Richard Hannon|Sean Levey
Mama Mary|Joe Sharp|Luis Saez
Our Louise|Phil McEntee|Grace McEntee
Louise Procter|Chad Brown|Flavien Prat
Imogen Louise|Violet Jordan|Sean Levey
Tsarina Louise|James Given|Jim Crowley
Marie Louise|Luke Dace|Pat Cosgrave
Mays Louise|Brian Baugh|Jemma Marshall
Louise|Barry Steenkamp|Wayne Agrella`);
const jump=read(`Lulamba|Nicky Henderson|Nico de Boinville
Gaelic Warrior|Willie Mullins|Paul Townend
Lossiemouth|Willie Mullins|Paul Townend
Il Etait Temps|Willie Mullins|Paul Townend
Home By The Lee|Joseph O'Brien|JJ Slevin
The Jukebox Man|Ben Pauling|Ben Jones
Sir Gino|Nicky Henderson|Nico de Boinville
Affordale Fury|Noel Meade|Sam Ewing
Alexei|Joe Tizzard|Brendan Powell
Koktail Divin|Henry de Bromhead|Darragh O'Keeffe
Kolokico|Emmanuel Clayeux|Felix de Giles
Crystal Island|Nicky Henderson|Nico de Boinville
Rare Et Precieux|Gordon Elliott|Jack Kennedy
Jango Baie|Nicky Henderson|Nico de Boinville
Brighterdaysahead|Gordon Elliott|Jack Kennedy
The New Lion|Dan Skelton|Harry Skelton
Kopek Des Bordes|Willie Mullins|Paul Townend
Kargese|Willie Mullins|Danny Mullins
Old Park Star|Nicky Henderson|Nico de Boinville
Final Demand|Willie Mullins|Paul Townend
Heart Wood|Henry de Bromhead|Darragh O'Keeffe
Jonbon|Nicky Henderson|Nico de Boinville
Banbridge|Joseph O'Brien|Sean Bowen,Paul Townend
Wodhooh|Gordon Elliott|Jack Kennedy
Jade De Grugy|Willie Mullins|Paul Townend
Dinoblue|Willie Mullins|Mark Walsh
Ballyburn|Willie Mullins|Paul Townend
Bob Olinger|Henry de Bromhead|Darragh O'Keeffe
Apolon De Charnie|Willie Mullins|Patrick Mullins
Maestro Conti|Dan Skelton|Harry Skelton
I Am Maximus|Willie Mullins|Paul Townend
Nick Rockett|Willie Mullins|Patrick Mullins
Corach Rambler|Lucinda Russell|Derek Fox
Noble Yeats|Emmet Mullins|Harry Cobden
Minella Indo|Henry de Bromhead|Rachael Blackmore,Jack Kennedy
Haiti Couleurs|Rebecca Curtis|Sean Bowen
Iroko|Oliver Greenall & Josh Guerriero|Jonjo O'Neill Jr
Grangeclare West|Willie Mullins|Brian Hayes
Gerri Colombe|Gordon Elliott|Jack Kennedy
State Man|Willie Mullins|Paul Townend
Constitution Hill|Nicky Henderson|Nico de Boinville
Honeysuckle|Henry de Bromhead|Rachael Blackmore
Energumene|Willie Mullins|Paul Townend
Shishkin|Nicky Henderson|Nico de Boinville
Galopin des Champs|Willie Mullins|Paul Townend
Allaho|Willie Mullins|Rachael Blackmore,Paul Townend
A Plus Tard|Henry de Bromhead|Rachael Blackmore
Al Boum Photo|Willie Mullins|Paul Townend
L'Homme Presse|Venetia Williams|Charlie Deutsch
Envoi Allen|Henry de Bromhead|Darragh O'Keeffe,Rachael Blackmore
Altior|Nicky Henderson|Nico de Boinville
Kemboy|Willie Mullins|Paul Townend,Ruby Walsh
Native River|Colin Tizzard|Richard Johnson
Presenting Percy|Pat Kelly|Davy Russell
Thistlecrack|Colin Tizzard|Tom Scudamore
Many Clouds|Oliver Sherwood|Leighton Aspell
Cyrname|Paul Nicholls|Harry Cobden
Samcro|Gordon Elliott|Davy Russell,Jack Kennedy
Defi du Seuil|Philip Hobbs|Barry Geraghty
Waiting Patiently|Ruth Jefferson|Brian Hughes
Fox Norton|Colin Tizzard|Robbie Power
Yorkhill|Willie Mullins|Ruby Walsh
Chacun Por Soi|Willie Mullins|Paul Townend
Fakir D'oudairies|Enda Bolger|Darragh O'Keeffe
Footpad|Willie Mullins|Ruby Walsh
Douvan|Willie Mullins|Ruby Walsh
Un de Sceaux|Willie Mullins|Ruby Walsh
Sire de Grugy|Gary Moore|Jamie Moore
Dodging Bullets|Paul Nicholls|Sam Twiston-Davies
Sprinter Sacre|Nicky Henderson|Barry Geraghty,Nico de Boinville
Simonsig|Nicky Henderson|Barry Geraghty
Finian's Rainbow|Nicky Henderson|Barry Geraghty
Sizing Europe|Henry de Bromhead|Andrew Lynch
Big Zeb|Colm Murphy|Barry Geraghty
Master Minded|Paul Nicholls|Ruby Walsh
Vautour|Willie Mullins|Ruby Walsh
Don Cossack|Gordon Elliott|Bryan Cooper
No More Heroes|Gordon Elliott|Bryan Cooper
Rule The World|Mouse Morris|David Mullins
Coneygree|Mark Bradstock|Nico de Boinville
Silviniaco Conti|Paul Nicholls|Noel Fehily
Bobs Worth|Nicky Henderson|Barry Geraghty
Holywell|Jonjo O'Neill|Richie McLernon
Kauto Star|Paul Nicholls|Ruby Walsh
Denman|Paul Nicholls|Sam Thomas
Long Run|Nicky Henderson|Sam Waley-Cohen
Albertas Run|Jonjo O'Neill|Tony McCoy
Exotic Dancer|Jonjo O'Neill|Tony McCoy
Voy Por Ustedes|Alan King|Robert Thornton
War Of Attrition|Mouse Morris|Conor O'Dwyer
Kicking King|Tom Taaffe|Barry Geraghty
Best Mate|Henrietta Knight|Jim Culloty,Tony McCoy
Florida Pearl|Willie Mullins|Adrian Maguire
First Gold|François Doumen|Thierry Doumen
Looks Like Trouble|Noel Chance|Richard Johnson
See More Business|Paul Nicholls|Mick Fitzgerald,Andrew Thornton
Moscow Flyer|Jessica Harrington|Barry Geraghty
Azertyuiop|Paul Nicholls|Ruby Walsh
Well Chief|Martin Pipe|Tony McCoy
Flagship Uberalles|Philip Hobbs|Richard Johnson,Joe Tizzard
Edredon Bleu|Henrietta Knight|Tony McCoy,Jim Culloty
Tiutchev|Nicky Henderson|Mick Fitzgerald
Direct Route|Howard Johnson|Norman Williamson
Buveur d'Air|Nicky Henderson|Noel Fehily,Barry Geraghty
Faugheen|Willie Mullins|Ruby Walsh
Espoir d'Allen|Gavin Cromwell|Mark Walsh
Sharjah|Willie Mullins|Patrick Mullins
Klassical Dream|Willie Mullins|Paul Townend,Ruby Walsh
Jezki|Jessica Harrington|Barry Geraghty
Hurricane Fly|Willie Mullins|Ruby Walsh
Our Conor|Dessie Hughes|Bryan Cooper
Rock on Ruby|Paul Nicholls|Noel Fehily
Binocular|Nicky Henderson|Tony McCoy
Menorah|Philip Hobbs|Richard Johnson
Hardy Eustace|Dessie Hughes|Conor O'Dwyer
Brave Inca|Colm Murphy|Tony McCoy
Katchit|Alan King|Robert Thornton
Sublimity|John Carr|Philip Carberry
Rooster Booster|Philip Hobbs|Richard Johnson
Rhinestone Cowboy|Jonjo O'Neill|John Paul Magnier
Istabraq|Aidan O'Brien|Charlie Swan
Intersky Falcon|Jonjo O'Neill|Liam Cooper
Apple's Jade|Gordon Elliott|Bryan Cooper,Jack Kennedy
City Island|Martin Brassil|Mark Walsh
More Of That|Jonjo O'Neill|Barry Geraghty
The New One|Nigel Twiston-Davies|Sam Twiston-Davies
Big Buck's|Paul Nicholls|Ruby Walsh
Peddlers Cross|Donald McCain|Jason Maguire
Inglis Drever|Howard Johnson|Graham Lee,Denis O'Regan
Mighty Man|Henry Daly|Richard Johnson
Black Jack Ketchum|Jonjo O'Neill|Tony McCoy
Iris's Gift|Jonjo O'Neill|Barry Geraghty
Baracouda|François Doumen|Thierry Doumen
Limestone Lad|Michael Bowe|Shane McGovern
Monsignor|Mark Pitman|Norman Williamson,Brendan Powell Snr
Put The Kettle On|Henry de Bromhead|Aidan Coleman
Red Rum|Ginger McCain|Brian Fletcher,Tommy Stack
Jordans|Joseph O'Brien|Ben Jones,Keith Donoghue
Johnnywho|Jonjo O'Neill|Richie McLernon
High Class Hero|Willie Mullins|James Bowen
Favori De Champdou|Gordon Elliott|Jack Kennedy
Final Orders|Gavin Cromwell|Conor Stone-Walsh
Champ Kiely|Willie Mullins|Danny Mullins
Three Card Brag|Gordon Elliott|Jordan Gainford,Sean Bowen
Monty's Star|Henry de Bromhead|Darragh O'Keeffe
Answer To Kayf|Terence O'Brien|John Shinnick
Gorgeous Tom|Henry de Bromhead|Sean Flanagan,Jordan Gainford
Imperial Saint|Philip Hobbs|Callum Pritchard
Twig|Ben Pauling|Beau Morgan
Firefox|Gordon Elliott|Jack Kennedy
Quai De Bourbon|Willie Mullins|Donagh Meyler
Panic Attack|Dan Skelton|Harry Skelton
Mr Vango|Sara Bradstock|Jack Tudor
The Real Whacker|Patrick Neville|Gavin Sheehan
Oscars Brother|Connor King|Daniel King
Marble Sands|David Killahena & Graeme McPherson|Tom Bellamy,Nick Slatter
Stellar Story|Gordon Elliott|Robert Dunne,Sam Ewing
Beauport|Nigel & Willy Twiston-Davies|Sam Twiston-Davies
Jagwar|Oliver Greenall & Josh Guerriero|Mark Walsh
Spanish Harlem|Willie Mullins|Brian Hayes
Lecky Watson|Willie Mullins|Sean O'Keeffe
Captain Cody|Willie Mullins|Johnny Burke
Perceval Legallois|Gavin Cromwell|Mark Walsh
Amirite|Henry de Bromhead|Phillip Enright
Top Of The Bill|Nigel & Willy Twiston-Davies|Sam Twiston-Davies
Senior Chief|Henry de Bromhead|Darragh O'Keeffe
Minella Cocooner|Willie Mullins|Johnny Burke
Hewick|John Joseph Hanlon|Paddy Hanlon,Gavin Sheehan
Vanillier|Gavin Cromwell|Sean Flanagan
Bravemansgame|Paul Nicholls|James Reveley,Harry Cobden
Chantry House|Nicky Henderson|James Bowen,Nico de Boinville
Coko Beach|Gordon Elliott|Jody McGarvey,Jordan Gainford
Royale Pagaille|Venetia Williams|Charlie Deutsch
Intense Raffles|Thomas Gibney|JJ Slevin
Kandoo Kid|Paul Nicholls|Harry Cobden
Appreciate It|Willie Mullins|Sean O'Keeffe,Paul Townend
Stay Away Fay|Paul Nicholls|Paul O'Brien
Broadway Boy|Nigel & Willy Twiston-Davies|Tom Bellamy
Hitman|Paul Nicholls|Freddie Gingell
Monbeg Genius|Jonjo O'Neill|J L Scallan,Danny Gilligan
Conflated|Gordon Elliott|Danny Gilligan,Jordan Gainford
Stumptown|Gavin Cromwell|Keith Donoghue
Idas Boy|Richard Phillips|Adam Wedge,Harry Bannister
Fil Dor|Gordon Elliott|Sam Ewing
Hyland|Nicky Henderson|Nico de Boinville
Nassalam|Gary Moore|Caoilin Quinn
Capodanno|Willie Mullins|Keith Donoghue
Janidil|Willie Mullins|Jody McGarvey
Stattler|Faye Bramley|Patrick Mullins
Mahler Mission|John McConnell|Ben Harvey
Delta Work|Gordon Elliott|Jack Kennedy
Foxy Jacks|Mouse Morris|Gavin Brouder
Galvin|Gordon Elliott|Sam Ewing
Farouk D'Alene|Gordon Elliott|Donagh Meyler
Eldorado Allen|Joe Tizzard|Brendan Powell
Mr Incredible|Willie Mullins|Brian Hayes
Latenightpass|Tom Ellis|Gina Andrews
Minella Crooner|Sarah Humphrey|James Best,Kevin Sexton
Adamantly Chosen|Willie Mullins|Sean O'Keeffe
Mac Tottie|Peter Bowen|James Bowen
Chemical Energy|Gordon Elliott|Barry O'Neill,Danny Gilligan
Limerick Lace|Gavin Cromwell|Mark Walsh
The Goffer|Gordon Elliott|Josh Williamson,Sean Bowen
Roi Mage|Patrick Griffin|James Reveley
Glengouly|Faye Bramley|Dara McGill
Galia Des Liteaux|Dan Skelton|Harry Skelton
Panda Boy|Martin Brassil|John Gleeson,JJ Slevin
Kitty's Light|Christian Williams|Jack Tudor
Run Wild Fred|Gordon Elliott|Davy Russell
Chambard|Venetia Williams|Lucy Turner
Sober Glory|Philip Hobbs|Ben Jones
Saratoga|Padraig Roche|Mark Walsh
Winston Junior|Faye Bramley|Jack Kennedy
Quebecois|Paul Nicholls|Harry Cobden
Madara|Dan Skelton|Harry Skelton
Will The Wise|Gavin Cromwell|Keith Donoghue
Moon D'Orange|John McConnell|Callum Pritchard
Holloway Queen|Nicky Henderson|James Bowen
King Of Answers|Lucinda Russell & Michael Scudamore|Derek Fox
King Rasko Grey|Willie Mullins|Paul Townend
Act Of Innocence|Nicky Henderson|Nico de Boinville
Zeus Power|Joseph O'Brien|JJ Slevin
Kitzbuhel|Willie Mullins|Harry Cobden
Salver|Gary & Josh Moore|Caoilin Quinn
Jingko Blue|Nicky Henderson|James Bowen
Franciscan Rock|Mouse Morris|Josh Williamson
Storm Heart|Willie Mullins|Danny Mullins
Libberty Hunter|Cath Williams|Sean Bowen
L'eau Du Sud|Dan Skelton|Harry Skelton
Martator|Venetia Williams|Charlie Deutsch
Jazzy Matty|Cian Collins|Danny Gilligan
The Mourne Rambler|Noel Meade|Colin Keane
White Noise|Kim Bailey & Mat Nicholls|Tom Bellamy
Oldschool Outlaw|Gordon Elliott|Mark Walsh
Gold Dancer|Willie Mullins|Sean Cleary-Farrell
Regent's Stroll|Paul Nicholls|Harry Cobden
Supremely West|Dan Skelton|Harry Skelton
Ask Brewster|Cath Williams|S Cotter
Wilful|Jonjo O'Neill|Jonjo O'Neill Jr
Joyeuse|Nicky Henderson|Nico de Boinville
Only by Night|Gavin Cromwell|Keith Donoghue
Johnny's Jury|Jamie Snowden|Gavin Sheehan
Barton Snow|Joe O'Shea|Henry Crow
It's On The Line|Emmet Mullins|Derek O'Connor
Air of Entitlement|Henry de Bromhead|Patrick M O'Brien
Hot Fuss|Tom Dascombe|Joe Anderson
Minella Study|Adam Nicol|Ryan Mania
Mister Policeman|Willie Mullins|JJ Slevin
My Tent Or Yours|Nicky Henderson|Barry Geraghty,Tony McCoy
Mydaddypaddy|Dan Skelton|Harry Skelton
Meetingofthewaters|Willie Mullins|Danny Mullins
Threeunderthrufive|Paul Nicholls|Harry Skelton
Ain't That A Shame|Henry de Bromhead|David Maxwell
The Passing Wife|Gavin Cromwell|Keith Donoghue
One Big Bang|James Owen|Alex Chadwick
Meetmebythesea|Ben Pauling|Ben Jones
Sticktotheplan|Olly Murphy|Sean Bowen
Inothewayurthinkin|Gavin Cromwell|Mark Walsh
Beef Or Salmon|Michael Hourigan|Timmy Murphy,Paul Carberry
Binge Drinker|Paul Nicholls|Bryony Le Clerc
Jump Allen|Willie Mullins|Anna McGuinness
Break My Soul|Ian Donoghue|Conor Stone-Walsh
Feet Of A Dancer|Paul Nolan|Sean O'Keeffe
Duffle Coat|Gordon Elliott|Nick Scholfield
If The Cap Fits|Harry Fry|Sean Bowen
The Egyptian Ginge|Nigel & Willy Twiston-Davies|Jamie Neild
Gee Force Flyer|Olly Murphy|Sean Bowen
Handmedownastar|Nick Scholfield|Sean Bowen,Johnny Burke
Bass Hunter|Chris Gordon|Freddie Gordon
Eklat De Rire|Henry de Bromhead|Darragh O'Keeffe
Topofthegame|Paul Nicholls|Harry Cobden
Get In There|S Doyle|H D Dunne
Come To The Party|E Doyle|Shane Shortall
Quito De La Roque|Colm Murphy|Davy Russell
A Toi Phil|Gordon Elliott|Bryan Cooper,Jack Kennedy
Uncle Phil|Chester Williams|Lorcan Williams
Phil The Flyer|R Hackett|Katie O'Farrell
Phil De Pail|Oliver Greenall & Josh Guerriero|Henry Brooke,Toby Wynne
Phil Healy|Joe Ponting|Jack Quinlan
Ask Phil|Laura Hourigan|Phillip Enright,Gavin Brouder
Dostal Phil|Philip Hobbs|Aidan Coleman
Fostered Phil|W Young Jnr|Danny McMenamin
Auntie Chloe|Gavin Cromwell|J B Kane
Chloe's Court|Robert Walford|Bryan Carver
Chloe's Girl|Philip Rothwell
Chloe Triomphe|M Rolland|D Ubeda
Michael's Jet|V C Ward|B M Coonan,R W Barron
Michael James|P Stafford|A W Short
Kaiden Michael|S J Sampson|Fergus Gillard
Beau Michael|Ado McGuinness|Declan McDonogh
Mikael D'Haguenet|Willie Mullins|Ruby Walsh
Mick Jazz|Gordon Elliott|Davy Russell
Mick The Jiver|Eoghan O'Grady|Shane Fitzgerald
Mick The Poser|Jennie Candlish|Sean Quinlan
Mick Charlie|Declan Queally|Kevin Sexton
Our Mick|Donald McCain|Jason Maguire,Henry Brooke
Mick McCann|Tony Martin|Adrian Maguire
Mick Mackie|Donald McCain
Mick Man|Harry Derham
Mick Mixy|Paul W Flynn|T D Geoghegan
Mick Taros|Guillaume Macaire|J B Lestrade
Mary Fields|N P Hennessy|M M McDonagh
Mary Eleanor|Tom Lacey|Richard Johnson
Agent Louise|Mike Sowersby|Lorcan Murtagh
Rachel Louise|Dave Roberts|Lee Edwards`);
export const CONNECTIONS=new Map([...flat,...jump]);
// Who has ridden for each stable, so a rider change stays in the yard where it can.
const yard=l=>{const m=new Map();for(const [,c] of l)m.set(c.trainer,[...new Set([...(m.get(c.trainer)||[]),...c.riders])]);return m},YARDS={flat:yard(flat),jump:yard(jump)};
// Give every runner its trainer and a jockey. Nobody rides two horses in the same race, and every device works out the same answer.
export function ride(field,code,r){
 const on=new Map(),known=field.map(h=>CONNECTIONS.get(h.name)||{trainer:'',riders:[]});
 const seat=(i,list,seen)=>list.some(j=>{if(seen.has(j))return false;seen.add(j);const k=on.get(j);if(k===undefined||seat(k,known[k].riders,seen)){on.set(j,i);return true}return false});
 const by=field.map((h,i)=>i).sort((a,b)=>field[b].rating-field[a].rating||a-b),left=by.filter(i=>!seat(i,known[i].riders,new Set()));
 const free=l=>l.filter(j=>!on.has(j));
 for(const i of left){const stable=free(YARDS[code].get(known[i].trainer)||[]),pool=stable.length?stable:free(RIDERS[code]);on.set(pool[Math.floor(r()*pool.length)],i)}
 for(const [j,i] of on){field[i].jockey=j;field[i].trainer=known[i].trainer}
 return field
}
