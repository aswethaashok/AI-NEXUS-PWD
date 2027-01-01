// Original, concise educational GK reference. No conversation data is used.
// Static educational entries are not represented as live-verified facts.
// Keep dates and official sources on officeholder records in offlineKnowledgePack.js.
const rows = [];
const add = (category, question, answer, aliases = "") =>
  rows.push({id:"gk-"+(rows.length+1),kind:"gk",category,regions:[],roles:[],
    standalone:[],extra:[question,...aliases.split("|").filter(Boolean)],answer});
const batch = (category, lines) => {
  for(const line of lines.trim().split("\n")){
    const [q,a,...variants]=line.trim().split("|");
    if(!q||!a)throw new Error("Invalid GK row: "+line);
    add(category,q,a,variants.join("|"));
  }
};
batch("India: civics and culture", `
national animal of india|The Bengal tiger is India's national animal.|india national animal|indian national animal|national animal|what animal is the national animal of india
national bird of india|The Indian peacock (Indian peafowl) is India's national bird.|india national bird|indian national bird|national bird
national flower of india|The lotus is India's national flower.|india national flower|national flower
national tree of india|The Indian banyan is India's national tree.|india national tree|national tree
national anthem of india|India's national anthem is Jana Gana Mana, written by Rabindranath Tagore.|india national anthem|national anthem
national song of india|India's national song is Vande Mataram, written by Bankim Chandra Chattopadhyay.|india national song|national song
national sport of india|India has no officially declared national sport.|india national game|national game of india|indian national sport|national game
national language of india|India has no national language. Hindi in Devanagari script is the Union's official language, and English is also used for official purposes.|india national language|national language
national flag of india|India's flag has saffron, white and green bands with a navy-blue Ashoka Chakra of 24 spokes in the centre.|indian flag|india flag
ashoka chakra spokes|The Ashoka Chakra on the Indian flag has 24 spokes.|how many spokes in ashoka chakra|how many spokes are there in the ashoka chakra|number of spokes in ashoka chakra
national emblem of india|India's state emblem is adapted from the Lion Capital of Ashoka at Sarnath.|india national emblem
national motto of india|Satyameva Jayate means Truth alone triumphs.|india national motto
independence day of india|India celebrates Independence Day on 15 August.|india independence day|when is independence day in india|independence day
republic day of india|India celebrates Republic Day on 26 January.|india republic day|when is republic day in india|republic day
when did india become independent|India became independent on 15 August 1947.|indian independence date|when did india get independence|india independence year
when was indian constitution adopted|The Constituent Assembly adopted the Constitution of India on 26 November 1949.|constitution adoption date|when was the constitution of india adopted
when did indian constitution come into force|The Constitution of India came into force on 26 January 1950.|constitution enforcement date|when did the constitution of india come into force
first president of india|Dr. Rajendra Prasad was India's first President.|india first president|who was the first president of india|who was india first president
first prime minister of india|Jawaharlal Nehru was India's first Prime Minister.|india first pm|first pm of india|who was the first prime minister of india|who was the first pm of india
first woman prime minister of india|Indira Gandhi was India's first woman Prime Minister.|first female prime minister of india|who was the first woman prime minister of india
first woman president of india|Pratibha Patil was India's first woman President.|first female president of india|who was the first woman president of india
father of indian constitution|Dr. B. R. Ambedkar chaired the Constitution's Drafting Committee and is commonly called its chief architect.|who is the father of indian constitution|architect of indian constitution
father of the nation india|Mahatma Gandhi is popularly called the Father of the Nation in India.|father of nation in india|father of nation of india
who wrote indian national anthem|Rabindranath Tagore wrote Jana Gana Mana.|who wrote the national anthem of india
who wrote vande mataram|Bankim Chandra Chattopadhyay wrote Vande Mataram.|author of vande mataram
lok sabha|The Lok Sabha is the House of the People, the directly elected lower house of India's Parliament.|what is lok sabha|lower house of indian parliament
rajya sabha|The Rajya Sabha is the Council of States, the upper house of India's Parliament.|what is rajya sabha|upper house of indian parliament
voting age in india|The minimum voting age in India is 18 years.|minimum voting age in india
indian parliament houses|The two Houses of India's Parliament are the Lok Sabha and Rajya Sabha. Parliament also includes the President.|houses of parliament in india|two houses of indian parliament
fundamental duties article|Article 51A of the Constitution lists the fundamental duties.|article for fundamental duties
right to education article|Article 21A provides the right to free and compulsory education for children aged 6–14.|article for right to education
bharat ratna|The Bharat Ratna is India's highest civilian award.|highest civilian award of india|highest civilian award in india
param vir chakra|The Param Vir Chakra is India's highest military decoration for valour in the presence of the enemy.|highest gallantry award in india
teachers day in india|Teachers' Day in India is celebrated on 5 September, the birth anniversary of Dr. S. Radhakrishnan.|teachers day india|when is teachers day in india
childrens day in india|Children's Day in India is celebrated on 14 November, Jawaharlal Nehru's birth anniversary.|childrens day india|when is childrens day in india
national science day india|India observes National Science Day on 28 February, marking the discovery of the Raman effect.|national science day|when is national science day
constitution day of india|India observes Constitution Day on 26 November.|constitution day india|samvidhan divas
gandhi jayanti|Gandhi Jayanti is observed on 2 October.|when is gandhi jayanti
indian standard time|Indian Standard Time (IST) is UTC+05:30.|ist time zone|india time zone
taj mahal location|The Taj Mahal is in Agra, Uttar Pradesh.|where is taj mahal|where is the taj mahal
who built taj mahal|The Taj Mahal was commissioned by Mughal emperor Shah Jahan.|who built the taj mahal
qutub minar location|The Qutub Minar is in Delhi.|where is qutub minar
gateway of india location|The Gateway of India is in Mumbai, Maharashtra.|where is gateway of india
india gate location|India Gate is in New Delhi.|where is india gate
statue of unity location|The Statue of Unity is in Gujarat, near Ekta Nagar on the Narmada River.|where is statue of unity
`);
batch("Tamil Nadu and Indian geography",`
largest state in india by area|Rajasthan is India's largest state by area.|largest state of india by area|largest indian state by area
smallest state in india by area|Goa is India's smallest state by area.|smallest state of india by area|smallest indian state by area
southernmost point of india|Indira Point on Great Nicobar Island is India's southernmost point.|india southernmost point
southernmost point of mainland india|Kanyakumari, Tamil Nadu, is the southern tip of mainland India.|mainland india southernmost point
desert of india|The Thar Desert lies mainly in Rajasthan and extends into Pakistan.|great indian desert|thar desert location
western ghats|The Western Ghats are a mountain range running along western peninsular India.|sahyadri mountains
highest peak in tamil nadu|Doddabetta, in the Nilgiris, is the highest peak in Tamil Nadu.|tamil nadu highest mountain
meenakshi temple location|Meenakshi Amman Temple is in Madurai, Tamil Nadu.|where is meenakshi temple
brihadeeswara temple location|The Brihadeeswara Temple is in Thanjavur, Tamil Nadu.|where is big temple|where is brihadeeswara temple
who built brihadeeswara temple|Chola king Rajaraja I commissioned the Brihadeeswara Temple in Thanjavur.|who built tanjore big temple
marina beach location|Marina Beach is in Chennai.|where is marina beach
ooty is in which state|Ooty (Udhagamandalam) is in Tamil Nadu.|where is ooty
who wrote thirukkural|Thiruvalluvar wrote the Thirukkural.|author of thirukkural
how many kurals in thirukkural|The Thirukkural contains 1,330 couplets in 133 chapters.|number of kurals|how many thirukkural
pongal festival|Pongal is a Tamil harvest festival, celebrated in January.|what is pongal|pongal celebrated for
`);
// Explicit region/subject matching for capitals; no fuzzy matching.
const capitals = `
Andhra Pradesh;andhra|Amaravati
Arunachal Pradesh|Itanagar
Assam|Dispur
Bihar|Patna
Chhattisgarh;chattisgarh|Raipur
Goa|Panaji (Panjim)
Gujarat|Gandhinagar
Haryana|Chandigarh
Himachal Pradesh|Shimla
Jharkhand|Ranchi
Karnataka;karnatak|Bengaluru (Bangalore)
Kerala;keralam|Thiruvananthapuram
Madhya Pradesh|Bhopal
Maharashtra|Mumbai
Manipur|Imphal
Meghalaya|Shillong
Mizoram|Aizawl
Nagaland|Kohima
Odisha;orissa|Bhubaneswar
Punjab (India);punjab india;indian punjab;punjab|Chandigarh (Indian Punjab)
Rajasthan|Jaipur
Sikkim|Gangtok
Telangana;telengana;tg|Hyderabad
Tripura|Agartala
Uttar Pradesh|Lucknow
Uttarakhand;uttaranchal|Dehradun (winter); Gairsain (summer)
West Bengal|Kolkata
Andaman and Nicobar Islands;andaman and nicobar|Sri Vijaya Puram (formerly Port Blair)
Chandigarh|Chandigarh
Dadra and Nagar Haveli and Daman and Diu|Daman
Delhi;nct of delhi|New Delhi
Jammu and Kashmir;jammu & kashmir|Srinagar (summer); Jammu (winter)
Ladakh|Leh (administrative headquarters)
Lakshadweep|Kavaratti
Puducherry;pondicherry|Puducherry
Afghanistan|Kabul
Albania|Tirana
Algeria|Algiers
Argentina|Buenos Aires
Armenia|Yerevan
Australia|Canberra
Austria|Vienna
Azerbaijan|Baku
Bahrain|Manama
Bangladesh|Dhaka
Belgium|Brussels
Bhutan|Thimphu
Brazil|Brasília
Brunei|Bandar Seri Begawan
Bulgaria|Sofia
Cambodia|Phnom Penh
Canada|Ottawa
Chile|Santiago
China;prc|Beijing
Colombia|Bogotá
Croatia|Zagreb
Cuba|Havana
Cyprus|Nicosia
Czechia;czech republic|Prague
Denmark|Copenhagen
Egypt|Cairo
Estonia|Tallinn
Ethiopia|Addis Ababa
Finland|Helsinki
France|Paris
Georgia (country)|Tbilisi
Germany|Berlin
Ghana|Accra
Greece|Athens
Hungary|Budapest
Iceland|Reykjavík
Iran|Tehran
Iraq|Baghdad
Ireland|Dublin
Italy|Rome
Japan|Tokyo
Jordan|Amman
Kazakhstan|Astana
Kenya|Nairobi
Kuwait|Kuwait City
Kyrgyzstan|Bishkek
Laos|Vientiane
Latvia|Riga
Lebanon|Beirut
Lithuania|Vilnius
Luxembourg|Luxembourg City
Malaysia|Kuala Lumpur (federal capital); Putrajaya is the administrative centre
Maldives|Malé
Mexico|Mexico City
Mongolia|Ulaanbaatar
Morocco|Rabat
Myanmar;burma|Naypyidaw
Nepal|Kathmandu
Netherlands;holland|Amsterdam (constitutional capital); The Hague is the seat of government
New Zealand|Wellington
Nigeria|Abuja
North Korea;dprk|Pyongyang
Norway|Oslo
Oman|Muscat
Pakistan|Islamabad
Peru|Lima
Philippines|Manila
Poland|Warsaw
Portugal|Lisbon
Qatar|Doha
Romania|Bucharest
Russia;russian federation|Moscow
Saudi Arabia|Riyadh
Singapore|Singapore
Slovakia|Bratislava
Slovenia|Ljubljana
South Africa|Pretoria (executive), Cape Town (legislative), Bloemfontein (traditional judicial capital)
South Korea;republic of korea|Seoul
Spain|Madrid
Sri Lanka;srilanka|Sri Jayawardenepura Kotte (legislative capital); Colombo is a major administrative and commercial centre
Sweden|Stockholm
Switzerland|Bern (federal city)
Tajikistan|Dushanbe
Tanzania|Dodoma
Thailand|Bangkok
Tunisia|Tunis
Turkey;türkiye;turkiye|Ankara
Uganda|Kampala
Ukraine|Kyiv
United Arab Emirates;uae|Abu Dhabi
United Kingdom;uk;britain|London
United States;usa;us;united states of america|Washington, D.C.
Uruguay|Montevideo
Uzbekistan|Tashkent
Venezuela|Caracas
Vietnam|Hanoi
Zambia|Lusaka
Zimbabwe|Harare
`;
for (const line of capitals.trim().split("\n")){
  const [names,answer]=line.split("|");
  const regions=names.toLowerCase().split(";");
  rows.push({id:"gk-capital-"+rows.length,kind:"gk",category:"Geography: capitals",regions,roles:["capital","capital city"],standalone:[],extra:regions.map(n=>"what is "+n+" capital"),answer: names.split(";")[0]+": **"+answer+"**."});
}
const currencies=`
India;indian|Indian rupee (INR)
United States;usa;us|US dollar (USD)
United Kingdom;uk;britain|Pound sterling (GBP)
Japan;japanese|Japanese yen (JPY)
China;chinese|Renminbi, whose main unit is the yuan (CNY)
Australia|Australian dollar (AUD)
Canada|Canadian dollar (CAD)
France|Euro (EUR)
Germany|Euro (EUR)
Italy|Euro (EUR)
Spain|Euro (EUR)
Switzerland|Swiss franc (CHF)
Russia|Russian ruble (RUB)
Pakistan|Pakistani rupee (PKR)
Bangladesh|Bangladeshi taka (BDT)
Nepal|Nepalese rupee (NPR)
Bhutan|Ngultrum (BTN)
Sri Lanka;srilanka|Sri Lankan rupee (LKR)
Maldives|Maldivian rufiyaa (MVR)
Afghanistan|Afghani (AFN)
Singapore|Singapore dollar (SGD)
Malaysia|Malaysian ringgit (MYR)
Thailand|Thai baht (THB)
South Korea|South Korean won (KRW)
Indonesia|Indonesian rupiah (IDR)
Philippines|Philippine peso (PHP)
Vietnam|Vietnamese dong (VND)
United Arab Emirates;uae|UAE dirham (AED)
Saudi Arabia|Saudi riyal (SAR)
Qatar|Qatari riyal (QAR)
Kuwait|Kuwaiti dinar (KWD)
Oman|Omani rial (OMR)
Bahrain|Bahraini dinar (BHD)
South Africa|South African rand (ZAR)
Brazil|Brazilian real (BRL)
Mexico|Mexican peso (MXN)
Egypt|Egyptian pound (EGP)
New Zealand|New Zealand dollar (NZD)
`;
for (const line of currencies.trim().split("\n")){
  const [names,answer]=line.split("|");
  rows.push({id:"gk-currency-"+rows.length,kind:"gk",category:"Geography: currencies",regions:names.toLowerCase().split(";"),roles:["currency","official currency"],standalone:[],extra:[],answer:names.split(";")[0]+": **"+answer+"**."});
}
batch("World geography",`
largest country in the world by area|Russia is the world's largest country by area.|largest country by area|biggest country by area|largest country in the world|which country is the largest by area|which country is largest by area|which is the biggest country in the world
smallest country in the world by area|Vatican City is the smallest independent country by area.|smallest country in the world|smallest country by area
largest continent|Asia is the largest continent by area.|biggest continent|largest continent in the world
smallest continent|Australia is the smallest continent in the common seven-continent model.|smallest continent in the world
largest ocean|The Pacific Ocean is the largest ocean.|largest ocean in the world|biggest ocean
smallest ocean|The Arctic Ocean is the smallest ocean.|smallest ocean in the world
how many continents|There are seven continents in the standard seven-continent model.|number of continents|how many continents are there
name the continents|Asia, Africa, North America, South America, Antarctica, Europe and Australia (often grouped within Oceania).|seven continents|7 continents|list of continents
how many oceans|There are five commonly recognized oceans: Pacific, Atlantic, Indian, Southern and Arctic.|number of oceans|how many oceans are there|name the oceans
highest mountain in the world|Mount Everest is the highest mountain above sea level.|tallest mountain in the world|highest mountain
largest desert in the world|The Antarctic Desert is the world's largest desert. The Sahara is the largest hot desert.|largest desert|biggest desert
largest hot desert|The Sahara is the world's largest hot desert.|largest hot desert in the world
longest river in the world|The Nile is traditionally listed as the longest river; measurements of the Amazon can challenge this ranking.|longest river|world longest river
largest river by discharge|The Amazon River has the largest water discharge.|river with largest water flow
largest island in the world|Greenland is the largest island, excluding continents.|largest island
deepest ocean trench|The Mariana Trench contains Challenger Deep, the deepest known point in the ocean.|deepest place in ocean|deepest point in ocean
equator|The equator is the imaginary line at 0° latitude dividing Earth into Northern and Southern Hemispheres.|what is equator
prime meridian|The prime meridian is the longitude reference at 0°, historically associated with Greenwich.|what is prime meridian
latitude|Latitude measures angular distance north or south of the equator.|what is latitude
longitude|Longitude measures angular distance east or west of a reference meridian.|what is longitude
`);
batch("Space and astronomy",`
largest planet|Jupiter is the largest planet in the Solar System.|biggest planet|largest planet in solar system|largest planet in our solar system|which planet is the largest|which planet is largest
smallest planet|Mercury is the smallest planet in the Solar System.|smallest planet in solar system|which planet is smallest
closest planet to sun|Mercury is the closest planet to the Sun.|nearest planet to the sun|which planet is closest to the sun
farthest planet from sun|Neptune is the farthest of the eight planets from the Sun.|farthest planet from the sun
hottest planet|Venus is the hottest planet because its dense atmosphere traps heat.|hottest planet in solar system
red planet|Mars is called the Red Planet because iron oxides give its surface a reddish colour.|which planet is called red planet|which planet is called the red planet|which planet is known as red planet|which planet is known as the red planet
blue planet|Earth is commonly called the Blue Planet because much of its surface is covered with water.|which planet is called blue planet
planet famous for rings|Saturn is famous for its prominent ring system, although other giant planets also have rings.|ring planet|which planet has prominent rings
how many planets|The Solar System has eight planets.|how many planets in solar system|number of planets
order of planets|Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune, in order from the Sun.|name the planets|8 planets|eight planets
earth natural satellite|The Moon is Earth's natural satellite.|natural satellite of earth
nearest star to earth|The Sun is the closest star to Earth.|closest star to earth
nearest star to solar system|Proxima Centauri is the nearest star beyond the Sun.|closest star after sun|nearest star after sun
galaxy of earth|Earth lies in the Milky Way galaxy.|which galaxy is earth in|name of our galaxy
pluto|Pluto is classified as a dwarf planet, not one of the eight major planets.|is pluto a planet|why is pluto not a planet
light year|A light-year is a unit of distance: the distance light travels in a vacuum in one Julian year, about 9.46 trillion kilometres.|what is a light year
first human in space|Yuri Gagarin became the first human to travel into space on 12 April 1961.|first man in space|who was first man in space
first woman in space|Valentina Tereshkova was the first woman in space, in 1963.|who was the first woman in space
first person on moon|Neil Armstrong became the first person to walk on the Moon in July 1969.|first man on moon|first man on the moon|who first landed on moon|who was the first person on the moon|who was the first man to walk on the moon
first indian in space|Rakesh Sharma became the first Indian citizen to travel into space in 1984.|first indian astronaut|first indian man in space|who was the first indian in space|who was the first indian astronaut
first indian satellite|Aryabhata, launched on 19 April 1975, was India's first satellite.|india first satellite
chandrayaan 3 landing date|Chandrayaan-3's Vikram lander touched down on the Moon on 23 August 2023.|when did chandrayaan 3 land|chandrayaan 3 date
isro headquarters|The Indian Space Research Organisation is headquartered in Bengaluru.|isro head office|where is isro headquarters
solar eclipse|A solar eclipse occurs when the Moon passes between Earth and the Sun and blocks sunlight from part of Earth.|what is solar eclipse
lunar eclipse|A lunar eclipse occurs when Earth's shadow falls on the Moon.|what is lunar eclipse
how long does earth take to orbit sun|Earth takes about 365.25 days to orbit the Sun.|earth revolution period|how long is a year
how long does earth take to rotate|Earth's mean solar day is approximately 24 hours.|earth rotation period|how long is a day
`);
batch("Science: physics and chemistry",`
chemical formula of water|The chemical formula of water is H₂O.|water formula|formula of water|chemical formula for water
chemical formula of carbon dioxide|The formula of carbon dioxide is CO₂.|carbon dioxide formula|formula of carbon dioxide
chemical formula of common salt|Common table salt is sodium chloride, NaCl.|salt formula|chemical formula of salt|formula of common salt
chemical formula of baking soda|Baking soda is sodium bicarbonate, NaHCO₃.|baking soda formula
chemical formula of methane|Methane has the chemical formula CH₄.|methane formula
chemical formula of ammonia|Ammonia has the chemical formula NH₃.|ammonia formula
chemical symbol of gold|Gold's chemical symbol is Au.|gold symbol|symbol of gold
chemical symbol of silver|Silver's chemical symbol is Ag.|silver symbol|symbol of silver
chemical symbol of iron|Iron's chemical symbol is Fe.|iron symbol|symbol of iron
chemical symbol of sodium|Sodium's chemical symbol is Na.|sodium symbol|symbol of sodium
chemical symbol of potassium|Potassium's chemical symbol is K.|potassium symbol|symbol of potassium
chemical symbol of oxygen|Oxygen's chemical symbol is O; oxygen gas is usually O₂.|oxygen symbol
chemical symbol of mercury|Mercury's chemical symbol is Hg.|mercury symbol
chemical symbol of lead|Lead's chemical symbol is Pb.|lead symbol
atomic number of hydrogen|Hydrogen has atomic number 1.|hydrogen atomic number
atomic number of carbon|Carbon has atomic number 6.|carbon atomic number
atomic number of oxygen|Oxygen has atomic number 8.|oxygen atomic number
most abundant gas in atmosphere|Nitrogen makes up about 78% of Earth's dry atmosphere by volume.|most abundant gas in earth atmosphere|which gas is most abundant in air
oxygen percentage in air|Oxygen makes up about 21% of dry air by volume.|how much oxygen is in air
boiling point of water|Pure water boils at about 100°C at standard atmospheric pressure.|water boiling point|at what temperature does water boil
freezing point of water|Pure water freezes at about 0°C at standard atmospheric pressure.|water freezing point|at what temperature does water freeze
neutral ph|A neutral aqueous solution has pH 7 at 25°C.|ph of pure water|neutral ph value
hardest natural mineral|Diamond is the hardest naturally occurring mineral on the Mohs scale.|hardest natural substance|hardest mineral
speed of light|The speed of light in vacuum is exactly 299,792,458 metres per second, about 300,000 km/s.|light speed
speed of sound in air|At about 20°C in dry air, sound travels at roughly 343 m/s.|sound speed in air
si unit of force|The SI unit of force is the newton (N).|unit of force
si unit of energy|The SI unit of energy is the joule (J).|unit of energy
si unit of power|The SI unit of power is the watt (W).|unit of power
si unit of pressure|The SI unit of pressure is the pascal (Pa).|unit of pressure
si unit of current|The SI unit of electric current is the ampere (A).|unit of current|si unit of electric current
si unit of voltage|The SI unit of potential difference is the volt (V).|unit of voltage
si unit of resistance|The SI unit of electrical resistance is the ohm (Ω).|unit of resistance
si unit of frequency|The SI unit of frequency is the hertz (Hz).|unit of frequency
si unit of temperature|The SI base unit of thermodynamic temperature is the kelvin (K).|unit of temperature
si unit of mass|The SI base unit of mass is the kilogram (kg).|unit of mass
gravity on earth|Standard gravitational acceleration is 9.80665 m/s²; actual local gravity varies.|value of gravity|value of g
newtons first law|An object remains at rest or moves with constant velocity unless acted on by a net external force.|law of inertia|newton first law
newtons second law|For constant mass, net force equals mass times acceleration: F = ma.|newton second law
newtons third law|When two bodies interact, the forces they exert on each other are equal in magnitude and opposite in direction.|newton third law
ohms law|For an ohmic conductor under constant conditions, V = IR.|ohm law|what is ohms law
photosynthesis|Photosynthesis uses light energy to convert carbon dioxide and water into sugars, releasing oxygen in oxygenic photosynthesis.|what is photosynthesis|define photosynthesis
greenhouse effect|Greenhouse gases absorb and re-emit infrared radiation, warming Earth's surface and lower atmosphere.|what is greenhouse effect
why is sky blue|Air molecules scatter shorter visible wavelengths strongly, so the clear daytime sky usually appears blue.|why sky is blue
`);
batch("Biology and human body",`
largest organ in human body|The skin is the largest organ of the human body.|largest human organ|largest organ
largest internal organ|The liver is the largest internal solid organ.|largest internal organ in human body
smallest bone in human body|The stapes in the middle ear is the smallest human bone.|smallest bone
longest bone in human body|The femur (thigh bone) is the longest bone in the human body.|longest bone
how many bones in adult human body|A typical adult human skeleton has 206 bones.|how many bones in human body|number of bones in human body|human body bones count
how many chambers in human heart|The human heart has four chambers: two atria and two ventricles.|heart chambers|number of chambers in heart
red blood cells function|Red blood cells carry oxygen using haemoglobin.|function of rbc|function of red blood cells
white blood cells function|White blood cells help defend the body against infection and other threats.|function of wbc|function of white blood cells
platelets function|Platelets help blood clot and stop bleeding.|function of platelets
organ that pumps blood|The heart pumps blood through the circulatory system.|which organ pumps blood
organ that produces insulin|Insulin is produced by beta cells in the pancreas.|which organ produces insulin
vitamin from sunlight|Sunlight helps the skin produce vitamin D.|which vitamin is produced by sunlight|sunlight vitamin
vitamin c deficiency disease|Severe vitamin C deficiency causes scurvy.|lack of vitamin c
vitamin d deficiency disease|Severe vitamin D deficiency can cause rickets in children and osteomalacia in adults.|lack of vitamin d
vitamin a deficiency|Vitamin A deficiency can cause night blindness and other eye problems.|lack of vitamin a
cell powerhouse|Mitochondria are commonly called the powerhouse of the cell because they produce much of its ATP.|powerhouse of cell|powerhouse of the cell
control centre of cell|The nucleus contains most genetic material and regulates many activities in a typical eukaryotic cell.|control center of cell
basic unit of life|The cell is the basic structural and functional unit of life.|smallest unit of life
study of plants|Botany is the scientific study of plants.|what is botany
study of animals|Zoology is the scientific study of animals.|what is zoology
study of fungi|Mycology is the study of fungi.|what is mycology
study of birds|Ornithology is the study of birds.|what is ornithology
largest animal|The blue whale is the largest living animal.|largest animal in world|largest mammal
largest land animal|The African bush elephant is the largest living land animal.|largest terrestrial animal
fastest land animal|The cheetah is the fastest land animal over short distances.|fastest animal on land
largest living bird|The ostrich is the largest living bird.|largest bird
smallest living bird|The bee hummingbird is the smallest living bird.|smallest bird
`);
batch("History and inventions",`
who invented telephone|Alexander Graham Bell received a landmark telephone patent in 1876; several inventors contributed to telephone development.|inventor of telephone|who invented the telephone
who invented light bulb|Thomas Edison developed a practical long-lasting incandescent electric lamp in 1879, building on earlier work by other inventors.|inventor of light bulb|who invented the light bulb
who invented airplane|Orville and Wilbur Wright achieved the first widely recognized controlled, sustained powered airplane flights in 1903.|who invented aeroplane|inventor of airplane|who invented the airplane
who invented printing press|Johannes Gutenberg developed a movable-metal-type printing system in Europe in the 15th century; movable type existed earlier in Asia.|inventor of printing press|who invented the printing press
father of computer|Charles Babbage is commonly called the father of the computer for his designs for mechanical computing machines.|who invented computer|who is father of computer|father of computers
first computer programmer|Ada Lovelace is commonly credited as the first computer programmer for her published algorithm for Babbage's Analytical Engine.|first programmer
who invented world wide web|Tim Berners-Lee invented the World Wide Web in 1989 while working at CERN.|inventor of www|who invented the world wide web
father of artificial intelligence|John McCarthy is often called a father of AI; he coined the term artificial intelligence and helped organize the Dartmouth workshop.|father of ai
who discovered penicillin|Alexander Fleming discovered penicillin in 1928; Howard Florey, Ernst Chain and others developed it for medical use.|discoverer of penicillin
who discovered raman effect|C. V. Raman discovered the effect named after him in 1928, working with collaborators.|discovery of raman effect
who proposed theory of relativity|Albert Einstein developed special relativity (1905) and general relativity (1915).|who discovered relativity|theory of relativity scientist
who discovered gravity|Isaac Newton formulated the law of universal gravitation; gravity was observed long before Newton.|father of gravity
who discovered electricity|No single person discovered electricity; Benjamin Franklin's experiments helped establish the electrical nature of lightning.|inventor of electricity
who discovered radioactivity|Henri Becquerel discovered spontaneous radioactivity in 1896.|discoverer of radioactivity
first nobel prize awarded year|The first Nobel Prizes were awarded in 1901.|when was first nobel prize awarded
first indian nobel laureate|Rabindranath Tagore received the Nobel Prize in Literature in 1913.|first indian to win nobel prize
first world war years|World War I lasted from 1914 to 1918.|world war 1 years|when was world war 1
second world war years|World War II lasted from 1939 to 1945.|world war 2 years|when was world war 2
when was united nations founded|The United Nations came into existence on 24 October 1945.|un founded year|un formation date
french revolution year|The French Revolution began in 1789.|when was french revolution
american independence day|The United States celebrates Independence Day on 4 July, marking the adoption of the Declaration of Independence in 1776.|us independence day
who wrote hamlet|William Shakespeare wrote Hamlet.|author of hamlet
who wrote ramayana|The Sanskrit Ramayana is traditionally attributed to Valmiki.|author of ramayana
who wrote mahabharata|The Mahabharata is traditionally attributed to Vyasa.|author of mahabharata
who wrote discovery of india|Jawaharlal Nehru wrote The Discovery of India.|author of discovery of india
who wrote wings of fire|Wings of Fire is the autobiography of A. P. J. Abdul Kalam, co-written with Arun Tiwari.|author of wings of fire
who wrote gitanjali|Rabindranath Tagore wrote Gitanjali.|author of gitanjali
`);
batch("Maths and aptitude",`
value of pi|π is approximately 3.141592653589793.|pi value
area of circle|A = πr², where r is the radius.|formula for area of circle|circle area formula
circumference of circle|C = 2πr, where r is the radius.|circle circumference formula|perimeter of circle
area of triangle|Area = ½ × base × perpendicular height.|triangle area formula
area of rectangle|Area = length × width.|rectangle area formula
area of square|Area = side².|square area formula
perimeter of square|Perimeter = 4 × side.|square perimeter formula
perimeter of rectangle|Perimeter = 2 × (length + width).|rectangle perimeter formula
volume of cube|Volume = side³.|cube volume formula
volume of cylinder|Volume = πr²h, where r is the radius and h the height.|cylinder volume formula
pythagoras theorem|In a right-angled triangle, a² + b² = c², where c is the hypotenuse.|pythagorean theorem
sum of angles in triangle|The interior angles of a Euclidean triangle add to 180°.|triangle angle sum
sum of angles in quadrilateral|The interior angles of a simple planar quadrilateral add to 360°.|quadrilateral angle sum
prime number|A prime number is an integer greater than 1 with exactly two positive divisors: 1 and itself.|what is prime number|define prime number
smallest prime number|2 is the smallest and only even prime number.|first prime number
is 1 a prime number|No. 1 has only one positive divisor and is not a prime number.|is one prime
even number|An even integer is divisible by 2 without a remainder.|define even number
odd number|An odd integer is not divisible by 2 without a remainder.|define odd number
percentage formula|Percentage = (part ÷ whole) × 100, for a nonzero whole.|how to calculate percentage
simple interest formula|SI = P × R × T ÷ 100, with annual percentage rate R and time T in years.|formula for simple interest
compound interest formula|Amount A = P(1 + r/n)^(nt), with annual decimal rate r, n compounding periods per year, and time t in years. Interest = A − P.|formula for compound interest
average formula|Arithmetic mean = sum of values ÷ number of values.|formula for average
speed formula|Average speed = total distance ÷ total elapsed time.|formula for speed
`);
batch("Sports",`
how many players in cricket team|A standard cricket playing XI has 11 players.|cricket team players|number of players in cricket team
how many players in football team|An association football team has up to 11 players on the field, including a goalkeeper.|football team players|number of football players
how many players in basketball team|Five players per team are on court in standard basketball.|basketball team players
how many players in volleyball team|Six players per team are on court in standard indoor volleyball.|volleyball team players
how many players in kabaddi team|Seven players per team are on the court in standard kabaddi.|kabaddi team players
how many players in hockey team|A standard field hockey team has 11 players on the field.|hockey team players
how many rings in olympic symbol|The Olympic symbol has five interlocking rings.|olympic rings count
first modern olympics|The first modern Olympic Games took place in Athens, Greece, in 1896.|where were first modern olympics held
how often are olympics held|Each of the Summer and Winter Olympic Games normally takes place every four years.|olympics frequency
first indian individual olympic gold medal|Abhinav Bindra won India's first individual Olympic gold medal in shooting in 2008.|first indian individual gold medallist
how many squares on chessboard|A standard chessboard has 64 squares arranged in eight rows and eight columns.|number of squares in chessboard
how many pieces in chess|A standard chess game starts with 32 pieces, 16 for each player.|chess pieces count
`);
batch("International organizations and observances",`
un headquarters|The United Nations headquarters is in New York City, USA.|united nations headquarters|where is un headquarters
who headquarters|The World Health Organization headquarters is in Geneva, Switzerland.|where is who headquarters
unesco headquarters|UNESCO headquarters is in Paris, France.|where is unesco headquarters
imf headquarters|The International Monetary Fund headquarters is in Washington, D.C., USA.|where is imf headquarters
world bank headquarters|The World Bank headquarters is in Washington, D.C., USA.
international womens day|International Women's Day is observed on 8 March.|womens day|when is womens day
world environment day|World Environment Day is observed on 5 June.|when is world environment day
earth day|Earth Day is observed on 22 April.|when is earth day
world health day|World Health Day is observed on 7 April.|when is world health day
international yoga day|International Day of Yoga is observed on 21 June.|yoga day|when is yoga day
human rights day|Human Rights Day is observed on 10 December.|when is human rights day
world water day|World Water Day is observed on 22 March.|when is world water day
`);
const acronyms=`
AI|Artificial Intelligence
ML|Machine Learning
NLP|Natural Language Processing
LLM|Large Language Model
RAG|Retrieval-Augmented Generation
OCR|Optical Character Recognition
PWA|Progressive Web App
CPU|Central Processing Unit
GPU|Graphics Processing Unit
RAM|Random Access Memory
ROM|Read-Only Memory
SSD|Solid-State Drive
HDD|Hard Disk Drive
USB|Universal Serial Bus
OS|Operating System
GUI|Graphical User Interface
CLI|Command-Line Interface
BIOS|Basic Input/Output System
HTML|HyperText Markup Language
CSS|Cascading Style Sheets
HTTP|Hypertext Transfer Protocol
HTTPS|Hypertext Transfer Protocol Secure (HTTP over TLS)
URL|Uniform Resource Locator
URI|Uniform Resource Identifier
WWW|World Wide Web
DNS|Domain Name System
IP|Internet Protocol
TCP|Transmission Control Protocol
UDP|User Datagram Protocol
LAN|Local Area Network
WAN|Wide Area Network
VPN|Virtual Private Network
API|Application Programming Interface
SDK|Software Development Kit
IDE|Integrated Development Environment
SQL|Structured Query Language
DBMS|Database Management System
RDBMS|Relational Database Management System
JSON|JavaScript Object Notation
XML|Extensible Markup Language
PDF|Portable Document Format
CSV|Comma-Separated Values
IoT|Internet of Things
GPS|Global Positioning System
SIM|Subscriber Identity Module
LTE|Long-Term Evolution
SMS|Short Message Service
OTP|One-Time Password
QR|Quick Response (QR code)
ASCII|American Standard Code for Information Interchange
AIIMS|All India Institute of Medical Sciences
ISRO|Indian Space Research Organisation
NASA|National Aeronautics and Space Administration
DRDO|Defence Research and Development Organisation
UPSC|Union Public Service Commission
SSC|Staff Selection Commission (Indian recruitment context)
IAS|Indian Administrative Service
IPS|Indian Police Service
RBI|Reserve Bank of India
SEBI|Securities and Exchange Board of India
GST|Goods and Services Tax
GDP|Gross Domestic Product
UPI|Unified Payments Interface
ATM|Automated Teller Machine (banking context)
PAN|Permanent Account Number (Indian taxation context)
PIN|Personal Identification Number (security context); Postal Index Number (Indian postal context)
IFSC|Indian Financial System Code
NEFT|National Electronic Funds Transfer
RTGS|Real-Time Gross Settlement
FIR|First Information Report
RTI|Right to Information (Indian governance context)
UIDAI|Unique Identification Authority of India
UN|United Nations
UNESCO|United Nations Educational, Scientific and Cultural Organization
UNICEF|United Nations Children's Fund (originally United Nations International Children's Emergency Fund)
WHO|World Health Organization
WTO|World Trade Organization
IMF|International Monetary Fund
ILO|International Labour Organization
NATO|North Atlantic Treaty Organization
SAARC|South Asian Association for Regional Cooperation
ASEAN|Association of Southeast Asian Nations
DNA|Deoxyribonucleic Acid
RNA|Ribonucleic Acid
ATP|Adenosine Triphosphate
RBC|Red Blood Cell
WBC|White Blood Cell
ECG|Electrocardiogram
MRI|Magnetic Resonance Imaging
`;
for(const line of acronyms.trim().split("\n")){
  const [abbr,meaning]=line.split("|");
  add("Full forms", "full form of "+abbr, "**"+abbr+"** — "+meaning+".",
    abbr+" full form|fullform of "+abbr+"|"+abbr+" fullform|"+abbr+" expansion|what does "+abbr+" stand for|expand "+abbr);
}
batch("Technology fundamentals",`
what is ai|Artificial intelligence is the field of building systems that perform tasks such as perception, reasoning, learning or language generation.|define artificial intelligence|what is artificial intelligence
what is machine learning|Machine learning develops models that learn patterns from data and use them for prediction or decision-making.|define machine learning|what is ml
what is deep learning|Deep learning is machine learning based on neural networks with multiple layers.|define deep learning
what is an algorithm|An algorithm is a finite sequence of well-defined steps for solving a problem or performing a task.|what is algorithm|define algorithm
what is operating system|An operating system manages hardware resources and provides services for applications.|define operating system|what is an os
what is ram|RAM is working memory used to hold data and instructions currently needed by the computer. Ordinary RAM is volatile.|define ram
what is rom|ROM is non-volatile memory designed to retain its contents without power, often used for device firmware.|define rom
what is cpu|The CPU executes program instructions and coordinates computation.|define cpu
what is gpu|A GPU is a processor designed for parallel operations, widely used for graphics and AI workloads.|define gpu
what is internet|The internet is a global network of interconnected computer networks that communicate using protocols such as TCP/IP.|define internet
what is cloud computing|Cloud computing provides on-demand computing resources such as servers, storage and software over a network.|define cloud computing
what is database|A database is an organized collection of data that can be stored, queried and managed.|define database
what is dns|DNS maps domain names to records such as IP addresses, enabling users to locate network services.|define dns
what is firewall|A firewall controls network traffic according to configured security rules.|define firewall
what is encryption|Encryption transforms readable data into an encoded form using an algorithm and key, so authorized parties can recover it.|define encryption
what is phishing|Phishing is a deceptive attempt to trick someone into revealing sensitive information or performing an unsafe action.|define phishing
what is open source|Open-source software is distributed under a license that permits access to, modification of and redistribution of its source code under specified terms.|define open source
what is binary number system|Binary is a base-2 number system using digits 0 and 1.|binary number system
how many bits in a byte|A byte consists of eight bits in modern computing.|bits in byte|number of bits in byte
what is 1 kb|A kilobyte (kB) is 1,000 bytes in SI notation; a kibibyte (KiB) is 1,024 bytes.|how many bytes in 1 kb
what is software|Software is the programs and associated data that instruct a computer to perform tasks.|define software
what is hardware|Hardware is the physical equipment of a computer or electronic system.|define hardware
what is iot|The Internet of Things connects physical devices to networks so they can exchange data and support monitoring or control.|define iot|what is internet of things
what is ocr|Optical character recognition converts text in images or scanned documents into machine-readable text.|define ocr
what is pwa|A progressive web app uses web technologies and may support installation, offline capabilities and other app-like features.|define pwa
`);
batch("India: more basics",`
how many states in india|India has 28 states and 8 union territories in this reference pack.|number of states in india|how many states are there in india|india states count
how many union territories in india|India has 8 union territories in this reference pack.|how many uts in india|number of union territories in india
what is a chief minister|A Chief Minister leads the elected government of an Indian state or eligible union territory.|what is cm|role of chief minister
what is a prime minister|A prime minister is the head of government in many parliamentary systems.|role of prime minister
what is a constitution|A constitution establishes the structure and powers of government and the basic framework of rights and duties.|define constitution
what is democracy|Democracy is government in which the people participate in choosing leaders or making decisions, directly or through elected representatives.|define democracy
`);
export default rows;
