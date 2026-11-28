// ─────────────────────────────────────────────────────────────────────────────
// World destinations: 12 top tourist countries → cities → places to visit.
//  • Photos are NOT stored here. Each place carries the title of its Wikipedia
//    article (`wiki`) and the explorer fetches the lead photo from Wikipedia's
//    public API (see components/WorldExplorer.jsx) – free-licence photos, always
//    the real place.
//  • To add a country / city / place just add an entry below; nothing else changes.
//    place = [display name, Wikipedia article title, one-line description]
// ─────────────────────────────────────────────────────────────────────────────

const place = ([name, wiki, desc, photoOnly]) => ({ name, wiki, desc, photoOnly: !!photoOnly });
const city = (id, name, blurb, places, extra = {}) => ({ id, name, blurb, places: places.map(place), ...extra });

export const COUNTRIES = [
  {
    id: "thailand", name: "Thailand", flag: "🇹🇭", hero: "Wat Arun",
    tagline: "Island beaches, golden temples, street food and warm hospitality.",
    facts: { best: "Nov – Mar", currency: "Thai Baht (THB)", stay: "6–9 days", vibe: "Beaches · Culture" },
    cities: [
      city("bangkok", "Bangkok", "A buzzing river capital of glittering temples, floating markets, rooftop bars and the best street food in Asia.", [
        ["Grand Palace", "Grand Palace", "The dazzling former royal residence and home of the Emerald Buddha."],
        ["Wat Arun", "Wat Arun", "The Temple of Dawn rises over the Chao Phraya River – stunning at sunset."],
        ["Wat Pho", "Wat Pho", "Home of the giant 46-metre reclining Buddha and the birthplace of Thai massage."],
        ["Chatuchak Weekend Market", "Chatuchak Weekend Market", "One of the world's largest markets with 15,000 stalls of food, fashion and crafts."],
        ["Chao Phraya River", "Chao Phraya River", "Cruise past temples and old shophouses on a dinner boat or a local ferry."],
      ], { to: "/destinations/bangkok" }),
      city("phuket", "Phuket", "Thailand's largest island – lively Patong nightlife, calm family beaches and day trips to the Phi Phi islands.", [
        ["Patong Beach", "Patong", "Phuket's busiest beach with water sports, restaurants and nightlife."],
        ["Promthep Cape", "Phuket Province", "The island's southern tip and the favourite spot for sunset views.", true],
        ["Wat Chalong", "Wat Chalong", "Phuket's most important Buddhist temple, with an ornate spired pagoda."],
        ["Big Buddha", "Phuket Big Buddha", "A 45-metre white marble Buddha with panoramic views over the island."],
        ["Phi Phi Islands", "Phi Phi Islands", "Turquoise lagoons, cliffs and snorkelling – a classic speedboat day trip."],
      ], { to: "/destinations/phuket" }),
      city("krabi", "Krabi", "Dramatic limestone cliffs, emerald water and some of Thailand's most beautiful beaches and islands.", [
        ["Railay Beach", "Railay Beach", "A cliff-ringed peninsula reachable only by boat, loved by climbers and couples."],
        ["Ao Nang", "Ao Nang", "Krabi's main beach town and the base for island-hopping tours."],
        ["Tiger Cave Temple", "Wat Tham Suea", "Climb 1,237 steps to a hilltop Buddha with views over the Krabi plains."],
        ["Hong Islands", "Krabi Province", "A group of islands with a hidden lagoon, perfect for kayaking.", true],
      ], { to: "/destinations/krabi" }),
      city("pattaya", "Pattaya", "Just two hours from Bangkok – beaches, water sports, theme parks and easy trips to Coral Island.", [
        ["Sanctuary of Truth", "Sanctuary of Truth", "A giant all-wood temple carved with Buddhist and Hindu mythology."],
        ["Koh Larn", "Ko Lan", "Coral Island – clear water, white sand and parasailing a short boat ride away."],
        ["Nong Nooch Garden", "Nong Nooch Tropical Garden", "Landscaped gardens, an orchid nursery and cultural shows."],
      ], { to: "/destinations/pattaya" }),
      city("chiangmai", "Chiang Mai", "Cool mountain air, ancient temples, night markets and ethical elephant sanctuaries in the north.", [
        ["Doi Suthep", "Wat Phra That Doi Suthep", "A golden hilltop temple overlooking the city, reached by a naga staircase."],
        ["Doi Inthanon", "Doi Inthanon", "Thailand's highest peak with twin royal pagodas and waterfalls."],
        ["Wat Rong Khun", "Wat Rong Khun", "The surreal White Temple of Chiang Rai, a day trip from the city."],
        ["Wat Chedi Luang", "Wat Chedi Luang", "A ruined 14th-century chedi in the heart of the old city."],
      ], { to: "/destinations/chiangmai" }),
    ],
  },
  {
    id: "india", name: "India", flag: "🇮🇳", hero: "Taj Mahal",
    tagline: "Palaces, forts, holy rivers, beaches and backwaters – a whole world in one country.",
    facts: { best: "Oct – Mar", currency: "Indian Rupee (INR)", stay: "8–14 days", vibe: "Heritage · Culture" },
    cities: [
      city("delhi", "Delhi", "India's capital blends Mughal monuments, colonial boulevards and legendary street food.", [
        ["Red Fort", "Red Fort", "The 17th-century Mughal fortress from where the PM addresses the nation."],
        ["India Gate", "India Gate", "A 42-metre war memorial and the city's favourite evening hangout."],
        ["Qutb Minar", "Qutb Minar", "A 73-metre 12th-century victory tower and UNESCO World Heritage Site."],
        ["Humayun's Tomb", "Humayun's Tomb", "The garden tomb that inspired the Taj Mahal."],
        ["Lotus Temple", "Lotus Temple", "A flower-shaped Bahá'í house of worship set in green gardens."],
      ]),
      city("agra", "Agra", "Home of the Taj Mahal and the grand Mughal monuments of the 16th and 17th centuries.", [
        ["Taj Mahal", "Taj Mahal", "The ivory-white marble mausoleum, one of the New Seven Wonders of the World."],
        ["Agra Fort", "Agra Fort", "A red sandstone fortress-palace with views across the river to the Taj."],
        ["Fatehpur Sikri", "Fatehpur Sikri", "Emperor Akbar's abandoned red-sandstone capital, a short drive away."],
        ["Itimad-ud-Daulah", "Tomb of I'timād-ud-Daulah", "The delicate marble 'Baby Taj' with exquisite inlay work."],
      ]),
      city("jaipur", "Jaipur", "The Pink City of Rajasthan – hilltop forts, royal palaces and colourful bazaars.", [
        ["Hawa Mahal", "Hawa Mahal", "The Palace of Winds, a pink honeycomb facade with 953 small windows."],
        ["Amer Fort", "Amer Fort", "A hilltop fort of mirrored halls, reached by elephant-style jeep rides."],
        ["City Palace", "City Palace, Jaipur", "The royal residence mixing Rajput and Mughal architecture."],
        ["Jantar Mantar", "Jantar Mantar, Jaipur", "A UNESCO-listed collection of giant 18th-century astronomical instruments."],
        ["Nahargarh Fort", "Nahargarh Fort", "A sunset viewpoint over the whole of Jaipur."],
      ]),
      city("udaipur", "Udaipur", "The romantic City of Lakes, with white palaces mirrored in calm water.", [
        ["City Palace", "City Palace, Udaipur", "A grand lakeside palace complex with courtyards, balconies and museums."],
        ["Lake Pichola", "Lake Pichola", "Take a sunset boat ride past island palaces and old havelis."],
        ["Jag Mandir", "Jag Mandir", "A palace on an island in Lake Pichola, famous for its gardens."],
        ["Saheliyon Ki Bari", "Saheliyon-ki-Bari", "The Garden of the Maidens, with fountains and marble elephants."],
      ]),
      city("mumbai", "Mumbai", "India's fast-paced film and finance capital on the Arabian Sea.", [
        ["Gateway of India", "Gateway of India", "The waterfront arch from 1924 and the city's best-known landmark."],
        ["Marine Drive", "Marine Drive, Mumbai", "The curved seafront promenade known as the Queen's Necklace."],
        ["Elephanta Caves", "Elephanta Caves", "Ancient rock-cut cave temples on an island, a ferry ride from the city."],
        ["CST Station", "Chhatrapati Shivaji Maharaj Terminus", "A Victorian Gothic railway station and UNESCO World Heritage Site."],
      ]),
      city("goa", "Goa", "Sun, sand, Portuguese churches, seafood shacks and a laid-back coastal rhythm.", [
        ["Baga Beach", "Tourism in Goa", "Goa's liveliest beach for water sports, shacks and nightlife.", true],
        ["Basilica of Bom Jesus", "Basilica of Bom Jesus", "A baroque church holding the relics of St. Francis Xavier."],
        ["Dudhsagar Falls", "Dudhsagar Falls", "A four-tiered waterfall in the Western Ghats, 310 metres high."],
        ["Fort Aguada", "Fort Aguada", "A 17th-century Portuguese fort and lighthouse above the sea."],
        ["Palolem Beach", "Palolem Beach", "A calm crescent of South Goa lined with palm trees and cafés."],
      ]),
      city("varanasi", "Varanasi", "One of the world's oldest living cities and the spiritual heart of India.", [
        ["Dashashwamedh Ghat", "Dashashwamedh Ghat", "Home of the nightly Ganga Aarti ceremony with lamps and chanting."],
        ["Kashi Vishwanath Temple", "Kashi Vishwanath Temple", "One of the most revered Shiva temples, with a gold-plated spire."],
        ["Sarnath", "Sarnath", "Where the Buddha gave his first sermon, with stupas and a museum."],
        ["The Ganges", "Ganges", "Sunrise boat rides along the ghats are an unforgettable experience."],
      ]),
      city("kerala", "Kerala", "God's Own Country – palm-lined backwaters, tea hills, wildlife and Ayurveda.", [
        ["Alleppey Backwaters", "Kerala backwaters", "Glide through quiet canals on a traditional houseboat."],
        ["Munnar", "Munnar", "Rolling tea plantations and misty hills in the Western Ghats."],
        ["Kovalam", "Kovalam", "A crescent-shaped beach resort town with a candy-striped lighthouse."],
        ["Periyar National Park", "Periyar National Park", "A tiger reserve with elephants and boat safaris on Periyar Lake."],
      ]),
    ],
  },
  {
    id: "uae", name: "United Arab Emirates", flag: "🇦🇪", hero: "Burj Khalifa",
    tagline: "Record-breaking skylines, desert adventures and luxury shopping.",
    facts: { best: "Nov – Mar", currency: "UAE Dirham (AED)", stay: "4–6 days", vibe: "Luxury · Family" },
    cities: [
      city("dubai", "Dubai", "A futuristic city of record-breaking towers, golden deserts, beaches and world-class shopping.", [
        ["Burj Khalifa", "Burj Khalifa", "The world's tallest building at 828 metres, with observation decks at the top."],
        ["Palm Jumeirah", "Palm Jumeirah", "A palm-shaped artificial island lined with resorts and beach clubs."],
        ["Dubai Marina", "Dubai Marina", "A glittering waterfront of skyscrapers, yachts and a lively promenade."],
        ["Dubai Frame", "Dubai Frame", "A giant picture-frame landmark with a glass-floor sky bridge."],
        ["Burj Al Arab", "Burj Al Arab", "The sail-shaped luxury hotel that has become Dubai's icon."],
      ]),
      city("abudhabi", "Abu Dhabi", "The capital mixes grand mosques, world-class museums and island theme parks.", [
        ["Sheikh Zayed Grand Mosque", "Sheikh Zayed Grand Mosque", "A white-marble masterpiece with 82 domes and the world's largest carpet."],
        ["Louvre Abu Dhabi", "Louvre Abu Dhabi", "A museum under a spectacular floating dome of light."],
        ["Ferrari World", "Ferrari World", "A Ferrari-themed park with the world's fastest roller coaster."],
        ["Emirates Palace", "Emirates Palace", "A palatial seafront hotel famous for its gold-flecked coffee."],
      ]),
      city("rak", "Ras Al Khaimah", "A quieter emirate of mountains, beaches and adventure on the edge of the desert.", [
        ["Jebel Jais", "Jebel Jais", "The UAE's highest peak, home to the world's longest zipline."],
        ["Al Marjan Island", "Al Marjan Island", "An artificial island of resorts and beaches."],
        ["Dhayah Fort", "Ras Al Khaimah", "A hilltop fort with sweeping views over palm groves and the sea.", true],
      ]),
    ],
  },
  {
    id: "singapore", name: "Singapore", flag: "🇸🇬", hero: "Marina Bay Sands",
    tagline: "A spotless garden city with futuristic gardens, hawker food and island fun.",
    facts: { best: "Feb – Apr", currency: "Singapore Dollar (SGD)", stay: "3–5 days", vibe: "City · Family" },
    cities: [
      city("marina-bay", "Marina Bay", "The glittering heart of the city – iconic skyline, gardens and the nightly light show.", [
        ["Marina Bay Sands", "Marina Bay Sands", "The famous three-tower hotel with a rooftop infinity pool."],
        ["Gardens by the Bay", "Gardens by the Bay", "Giant Supertrees and cooled glass conservatories of rare plants."],
        ["Merlion Park", "Merlion", "The half-lion half-fish statue that symbolises Singapore."],
        ["Helix Bridge", "Helix Bridge", "A DNA-inspired pedestrian bridge that glows at night."],
      ]),
      city("sentosa", "Sentosa", "Singapore's resort island of beaches, theme parks and family attractions.", [
        ["Universal Studios Singapore", "Universal Studios Singapore", "Rides and shows based on Hollywood's best-loved movies."],
        ["S.E.A. Aquarium", "S.E.A. Aquarium", "One of the world's largest aquariums with over 100,000 sea creatures."],
        ["Siloso Beach", "Siloso Beach", "A lively beach with bars, volleyball and water sports."],
      ]),
      city("heritage", "Chinatown & Little India", "Colourful old quarters of temples, shophouses, spices and street food.", [
        ["Chinatown", "Chinatown, Singapore", "Temples, heritage shophouses and the Maxwell Food Centre."],
        ["Little India", "Little India, Singapore", "Vibrant streets of flower garlands, curry houses and bright temples."],
        ["Buddha Tooth Relic Temple", "Buddha Tooth Relic Temple", "A Tang-style temple said to house a tooth of the Buddha."],
      ]),
    ],
  },
  {
    id: "france", name: "France", flag: "🇫🇷", hero: "Eiffel Tower",
    tagline: "Romance, art, cuisine and fairytale châteaux from Paris to the Riviera.",
    facts: { best: "Apr – Jun, Sep", currency: "Euro (EUR)", stay: "6–10 days", vibe: "Romance · Culture" },
    cities: [
      city("paris", "Paris", "The City of Light – world-class art, café culture, fashion and romantic riverside walks.", [
        ["Eiffel Tower", "Eiffel Tower", "The 330-metre iron icon, best seen sparkling after dark."],
        ["Louvre Museum", "Louvre", "The world's most visited museum, home of the Mona Lisa."],
        ["Notre-Dame", "Notre-Dame de Paris", "A Gothic masterpiece on the Île de la Cité."],
        ["Arc de Triomphe", "Arc de Triomphe", "Napoleon's monument at the top of the Champs-Élysées."],
        ["Sacré-Cœur", "Sacré-Cœur, Paris", "A white basilica on Montmartre hill with panoramic views."],
      ]),
      city("nice", "Nice & French Riviera", "Pebble beaches, pastel old town and sparkling Mediterranean water.", [
        ["Promenade des Anglais", "Promenade des Anglais", "A 7-km seafront boulevard lined with palm trees and grand hotels."],
        ["Castle Hill", "Nice", "A hilltop park with a waterfall and sweeping bay views.", true],
        ["Place Masséna", "Place Masséna", "The elegant main square with red-ochre buildings and fountains."],
      ]),
      city("versailles", "Versailles", "A grand day trip from Paris to the palace of the Sun King.", [
        ["Palace of Versailles", "Palace of Versailles", "The opulent royal palace and UNESCO World Heritage Site."],
        ["Hall of Mirrors", "Hall of Mirrors", "A 73-metre gallery of mirrors and chandeliers."],
        ["Gardens of Versailles", "Gardens of Versailles", "Manicured gardens, fountains and canals designed by Le Nôtre."],
      ]),
      city("normandy", "Mont Saint-Michel", "A medieval abbey rising from the tidal bay in Normandy.", [
        ["Mont-Saint-Michel", "Mont-Saint-Michel", "A tidal island crowned by a Gothic abbey – one of France's most visited sites."],
        ["Mont-Saint-Michel Abbey", "Mont-Saint-Michel Abbey", "A Benedictine abbey with cloisters, a refectory and sea views."],
        ["Étretat Cliffs", "Étretat", "Dramatic white chalk cliffs and natural arches on the Normandy coast."],
      ]),
    ],
  },
  {
    id: "uk", name: "United Kingdom", flag: "🇬🇧", hero: "Tower Bridge",
    tagline: "Royal palaces, historic cities, castles and rolling green countryside.",
    facts: { best: "May – Sep", currency: "Pound Sterling (GBP)", stay: "6–9 days", vibe: "History · City" },
    cities: [
      city("london", "London", "A world capital of royal history, theatre, museums, markets and pubs.", [
        ["Big Ben", "Big Ben", "The famous clock tower at the Houses of Parliament."],
        ["Tower Bridge", "Tower Bridge", "The Victorian bascule bridge over the Thames with a glass-floor walkway."],
        ["London Eye", "London Eye", "A giant observation wheel with views across the capital."],
        ["Buckingham Palace", "Buckingham Palace", "The King's London residence, famous for the Changing of the Guard."],
        ["British Museum", "British Museum", "Two million years of human history, with free entry."],
      ]),
      city("edinburgh", "Edinburgh", "A medieval and Georgian city of cobbled streets, a castle and festivals.", [
        ["Edinburgh Castle", "Edinburgh Castle", "A fortress on an extinct volcano dominating the skyline."],
        ["Royal Mile", "Royal Mile", "The historic street linking the castle to Holyrood Palace."],
        ["Arthur's Seat", "Arthur's Seat", "An ancient volcano with the best hill-top views in the city."],
        ["Holyroodhouse", "Palace of Holyroodhouse", "The King's official residence in Scotland."],
      ]),
      city("bath", "Bath & Stonehenge", "Roman spa heritage and the world's most famous prehistoric stone circle.", [
        ["Roman Baths", "Roman Baths (Bath)", "Remarkably preserved 2,000-year-old Roman bathing complex."],
        ["Bath Abbey", "Bath Abbey", "A beautiful Gothic abbey with fan-vaulted ceilings."],
        ["Stonehenge", "Stonehenge", "The mysterious prehistoric stone circle on Salisbury Plain."],
      ]),
      city("oxford", "Oxford", "The city of dreaming spires and the oldest university in the English-speaking world.", [
        ["Radcliffe Camera", "Radcliffe Camera", "A circular Palladian library and Oxford's best-known building."],
        ["Christ Church", "Christ Church, Oxford", "A grand college with a cathedral, famous from the Harry Potter films."],
        ["Bodleian Library", "Bodleian Library", "One of Europe's oldest libraries with the stunning Divinity School."],
      ]),
    ],
  },
  {
    id: "usa", name: "United States", flag: "🇺🇸", hero: "Statue of Liberty",
    tagline: "Skyscraper cities, national parks, Hollywood and big-road adventure.",
    facts: { best: "Apr – Oct", currency: "US Dollar (USD)", stay: "8–14 days", vibe: "City · Adventure" },
    cities: [
      city("newyork", "New York", "The city that never sleeps – skyscrapers, Broadway, museums and iconic parks.", [
        ["Statue of Liberty", "Statue of Liberty", "Lady Liberty on her island, a gift from France in 1886."],
        ["Times Square", "Times Square", "The neon-lit crossroads of Broadway and the theatre district."],
        ["Central Park", "Central Park", "843 acres of lakes, lawns and woodland in the middle of Manhattan."],
        ["Empire State Building", "Empire State Building", "The Art Deco skyscraper with an observation deck on the 86th floor."],
        ["Brooklyn Bridge", "Brooklyn Bridge", "A 1883 suspension bridge with a famous pedestrian promenade."],
      ]),
      city("losangeles", "Los Angeles", "Sunshine, beaches, film studios and the home of Hollywood.", [
        ["Hollywood Sign", "Hollywood Sign", "The 14-metre white letters overlooking the city on Mount Lee."],
        ["Santa Monica Pier", "Santa Monica Pier", "A seaside amusement pier with a Ferris wheel and the end of Route 66."],
        ["Griffith Observatory", "Griffith Observatory", "A hilltop observatory with city views and a view of the Hollywood Sign."],
        ["Venice Beach", "Venice, Los Angeles", "A bohemian beachfront boardwalk of street performers and muscle beach."],
      ]),
      city("sanfrancisco", "San Francisco", "Steep streets, cable cars, foggy bridges and a creative Bay Area spirit.", [
        ["Golden Gate Bridge", "Golden Gate Bridge", "The international-orange suspension bridge and city symbol."],
        ["Alcatraz Island", "Alcatraz Island", "The former island prison, reached by a short ferry ride."],
        ["Fisherman's Wharf", "Fisherman's Wharf, San Francisco", "A lively waterfront of seafood, sea lions and street performers."],
        ["Lombard Street", "Lombard Street (San Francisco)", "The famously crooked street with eight hairpin turns."],
      ]),
      city("lasvegas", "Las Vegas", "Neon lights, mega-resorts, shows and desert day trips to the Grand Canyon.", [
        ["The Strip", "Las Vegas Strip", "A 6.8-km boulevard of themed casino resorts and spectacular shows."],
        ["Bellagio", "Bellagio (resort)", "Home of the famous Fountains of Bellagio water show."],
        ["Hoover Dam", "Hoover Dam", "An art-deco engineering marvel on the Colorado River."],
      ]),
      city("washington", "Washington, D.C.", "The nation's capital of monuments, free museums and cherry blossoms.", [
        ["Lincoln Memorial", "Lincoln Memorial", "The marble memorial at the western end of the National Mall."],
        ["The White House", "White House", "The President's official residence at 1600 Pennsylvania Avenue."],
        ["US Capitol", "United States Capitol", "The domed home of the U.S. Congress."],
      ]),
    ],
  },
  {
    id: "italy", name: "Italy", flag: "🇮🇹", hero: "Colosseum",
    tagline: "Ancient ruins, Renaissance art, canals, coastlines and unforgettable food.",
    facts: { best: "Apr – Jun, Sep – Oct", currency: "Euro (EUR)", stay: "7–12 days", vibe: "History · Food" },
    cities: [
      city("rome", "Rome", "The Eternal City, where 2,500 years of history sit around every corner.", [
        ["Colosseum", "Colosseum", "The vast amphitheatre where gladiators once fought."],
        ["Trevi Fountain", "Trevi Fountain", "The Baroque fountain – throw in a coin to return to Rome."],
        ["St. Peter's Basilica", "St. Peter's Basilica", "The Renaissance church in Vatican City topped by Michelangelo's dome."],
        ["Pantheon", "Pantheon, Rome", "A 2,000-year-old temple with the world's largest unreinforced concrete dome."],
        ["Roman Forum", "Roman Forum", "The ruined centre of public life in ancient Rome."],
      ]),
      city("venice", "Venice", "A floating city of canals, gondolas, bridges and palaces.", [
        ["St Mark's Square", "Piazza San Marco", "Venice's grand main square beside the basilica and bell tower."],
        ["Grand Canal", "Grand Canal (Venice)", "The 3.8-km main waterway lined with palaces."],
        ["Rialto Bridge", "Rialto Bridge", "The oldest bridge across the Grand Canal, lined with shops."],
        ["Doge's Palace", "Doge's Palace", "The Gothic palace of the former rulers of Venice."],
      ]),
      city("florence", "Florence", "The cradle of the Renaissance, packed with art and architecture.", [
        ["Florence Cathedral", "Florence Cathedral", "The red-domed cathedral by Brunelleschi dominating the skyline."],
        ["Ponte Vecchio", "Ponte Vecchio", "The medieval stone bridge lined with jewellery shops."],
        ["Uffizi Gallery", "Uffizi", "A treasure house of Botticelli, Leonardo and Michelangelo."],
        ["Piazzale Michelangelo", "Florence", "The best panoramic viewpoint over the city, especially at sunset.", true],
      ]),
      city("amalfi", "Amalfi Coast", "Pastel villages stacked on cliffs above the sparkling Mediterranean.", [
        ["Positano", "Positano", "A postcard-perfect cliffside village of pastel houses."],
        ["Amalfi", "Amalfi", "A historic seaside town with a striking cathedral."],
        ["Capri", "Capri", "A glamorous island of grottoes, villas and viewpoints."],
      ]),
      city("milan", "Milan", "Italy's fashion and design capital with Gothic splendour and Last Supper art.", [
        ["Milan Cathedral", "Milan Cathedral", "A huge marble Gothic cathedral with a rooftop walkway."],
        ["Galleria Vittorio Emanuele II", "Galleria Vittorio Emanuele II", "The elegant glass-roofed shopping arcade."],
        ["Sforza Castle", "Sforza Castle", "A 15th-century fortress with museums and parkland."],
      ]),
    ],
  },
  {
    id: "spain", name: "Spain", flag: "🇪🇸", hero: "Sagrada Família",
    tagline: "Gaudí's masterpieces, flamenco, tapas and Moorish palaces under the sun.",
    facts: { best: "Mar – Jun, Sep – Oct", currency: "Euro (EUR)", stay: "7–10 days", vibe: "Culture · Food" },
    cities: [
      city("barcelona", "Barcelona", "Gaudí's dreamlike architecture, Mediterranean beaches and a vibrant food scene.", [
        ["Sagrada Família", "Sagrada Família", "Gaudí's unfinished basilica, under construction since 1882."],
        ["Park Güell", "Park Güell", "A whimsical hilltop park of mosaics and city views."],
        ["Casa Batlló", "Casa Batlló", "A bone-and-skull-shaped façade and a Gaudí masterpiece."],
        ["La Rambla", "La Rambla, Barcelona", "The famous tree-lined pedestrian street with market and street artists."],
      ]),
      city("madrid", "Madrid", "Spain's elegant capital of grand boulevards, world-class art and late nights.", [
        ["Royal Palace", "Royal Palace of Madrid", "The official residence of the Spanish royal family."],
        ["Prado Museum", "Museo del Prado", "One of the world's finest art museums, rich in Velázquez and Goya."],
        ["Plaza Mayor", "Plaza Mayor, Madrid", "A grand 17th-century arcaded square in the old town."],
        ["Retiro Park", "Buen Retiro Park", "A leafy park with a lake, rose garden and Crystal Palace."],
      ]),
      city("seville", "Seville", "Sun-drenched Andalusian capital of flamenco, orange trees and Moorish palaces.", [
        ["Alcázar of Seville", "Alcázar of Seville", "A royal palace with Mudéjar halls and lush gardens."],
        ["Seville Cathedral", "Seville Cathedral", "The world's largest Gothic cathedral and the tomb of Columbus."],
        ["Plaza de España", "Plaza de España, Seville", "A semicircular plaza with a canal and tiled alcoves."],
      ]),
      city("granada", "Granada", "Home of the Alhambra, with Moorish heritage beneath the Sierra Nevada.", [
        ["Alhambra", "Alhambra", "A hilltop Moorish palace-fortress and UNESCO World Heritage Site."],
        ["Generalife", "Generalife", "The summer palace gardens of the Nasrid sultans."],
        ["Albaicín", "Albaicín", "A whitewashed old Moorish quarter with views of the Alhambra."],
      ]),
      city("valencia", "Valencia", "A sunny coastal city of futuristic architecture, beaches and paella.", [
        ["City of Arts and Sciences", "City of Arts and Sciences", "A futuristic complex of museums and an aquarium."],
        ["Valencia Cathedral", "Valencia Cathedral", "A cathedral whose Miguelete tower offers city views."],
        ["Turia Gardens", "Turia (river)", "A 9-km green park in the old riverbed."],
      ]),
    ],
  },
  {
    id: "japan", name: "Japan", flag: "🇯🇵", hero: "Mount Fuji",
    tagline: "Neon cities, serene temples, cherry blossoms and bullet trains.",
    facts: { best: "Mar – May, Oct – Nov", currency: "Japanese Yen (JPY)", stay: "8–12 days", vibe: "Culture · City" },
    cities: [
      city("tokyo", "Tokyo", "A dazzling megacity where neon skyscrapers meet quiet shrines and superb food.", [
        ["Tokyo Skytree", "Tokyo Skytree", "At 634 metres, the tallest tower in the world."],
        ["Senso-ji", "Sensō-ji", "Tokyo's oldest temple, entered through the giant Kaminarimon gate."],
        ["Shibuya Crossing", "Shibuya Crossing", "The world's busiest pedestrian scramble."],
        ["Meiji Shrine", "Meiji Shrine", "A peaceful forest shrine in the heart of the city."],
      ]),
      city("kyoto", "Kyoto", "Japan's old imperial capital of thousands of temples, geisha districts and gardens.", [
        ["Fushimi Inari Shrine", "Fushimi Inari-taisha", "Thousands of vermilion torii gates winding up a mountain."],
        ["Kinkaku-ji", "Kinkaku-ji", "The Golden Pavilion, a Zen temple covered in gold leaf."],
        ["Arashiyama Bamboo Grove", "Arashiyama", "A towering bamboo forest path on Kyoto's western edge."],
        ["Kiyomizu-dera", "Kiyomizu-dera", "A wooden temple with a large stage over the hillside."],
      ]),
      city("osaka", "Osaka", "Japan's kitchen – street food, a grand castle and a fun-loving spirit.", [
        ["Osaka Castle", "Osaka Castle", "A 16th-century castle surrounded by moats and a large park."],
        ["Dotonbori", "Dōtonbori", "A neon-lit canal street famous for takoyaki and the Glico sign."],
        ["Universal Studios Japan", "Universal Studios Japan", "A theme park with Super Nintendo World."],
      ]),
      city("hiroshima", "Hiroshima & Miyajima", "A city of peace and a sacred island with a floating torii gate.", [
        ["Itsukushima Shrine", "Itsukushima Shrine", "The shrine on Miyajima with a floating torii gate in the sea."],
        ["Peace Memorial Park", "Hiroshima Peace Memorial Park", "A memorial park and the A-Bomb Dome."],
        ["Hiroshima Castle", "Hiroshima Castle", "A reconstructed castle known as the Carp Castle."],
      ]),
      city("hakone", "Mount Fuji & Hakone", "Japan's iconic volcano, hot springs and lake views.", [
        ["Mount Fuji", "Mount Fuji", "Japan's highest and most iconic mountain at 3,776 metres."],
        ["Lake Kawaguchi", "Lake Kawaguchi", "One of the five lakes at the foot of Mount Fuji with great views."],
        ["Lake Ashi", "Lake Ashi", "A scenic crater lake with pirate-ship cruises and Fuji views."],
      ]),
    ],
  },
  {
    id: "turkey", name: "Turkey", flag: "🇹🇷", hero: "Hagia Sophia",
    tagline: "Where East meets West – bazaars, balloons, ruins and turquoise coast.",
    facts: { best: "Apr – Jun, Sep – Oct", currency: "Turkish Lira (TRY)", stay: "7–10 days", vibe: "History · Adventure" },
    cities: [
      city("istanbul", "Istanbul", "A city on two continents with mosques, palaces and a legendary bazaar.", [
        ["Hagia Sophia", "Hagia Sophia", "A 1,500-year-old Byzantine masterpiece with a giant dome."],
        ["Blue Mosque", "Sultan Ahmed Mosque", "The Blue Mosque, with six minarets and thousands of blue tiles."],
        ["Topkapı Palace", "Topkapı Palace", "The Ottoman sultans' palace with treasury and Bosphorus views."],
        ["Grand Bazaar", "Grand Bazaar, Istanbul", "One of the world's oldest and largest covered markets."],
        ["Galata Tower", "Galata Tower", "A medieval tower with a panoramic view over the Golden Horn."],
      ]),
      city("cappadocia", "Cappadocia", "A fairytale landscape of rock chimneys, cave hotels and hot-air balloons.", [
        ["Göreme", "Göreme National Park", "Rock-cut churches and fairy chimneys in a UNESCO site."],
        ["Uçhisar Castle", "Uçhisar", "A rock citadel with a panoramic view over the valleys."],
        ["Derinkuyu Underground City", "Derinkuyu Underground City", "A multi-level ancient underground city for thousands."],
      ]),
      city("pamukkale", "Pamukkale", "White travertine terraces and thermal pools beside ancient Roman ruins.", [
        ["Pamukkale Terraces", "Pamukkale", "Cotton-white travertine terraces filled with warm mineral water."],
        ["Hierapolis", "Hierapolis", "The ruins of a Greco-Roman spa city above the terraces."],
      ]),
      city("antalya", "Antalya", "A Mediterranean resort city with an old harbour and Roman ruins.", [
        ["Kaleiçi", "Kaleiçi", "The charming Old Town with Ottoman houses and a harbour."],
        ["Aspendos Theatre", "Aspendos Theatre", "A remarkably preserved 2nd-century Roman theatre."],
        ["Düden Waterfalls", "Düden Waterfalls", "Falls that tumble from a cliff straight into the sea."],
      ]),
    ],
  },
  {
    id: "switzerland", name: "Switzerland", flag: "🇨🇭", hero: "Matterhorn",
    tagline: "Snow-capped Alps, crystal lakes, scenic trains and storybook villages.",
    facts: { best: "Jun – Sep, Dec – Mar", currency: "Swiss Franc (CHF)", stay: "5–8 days", vibe: "Nature · Scenic" },
    cities: [
      city("zurich", "Zurich", "A lakeside city of old-town lanes, chocolate and world-class museums.", [
        ["Lake Zurich", "Lake Zurich", "A clear Alpine lake with promenades, swimming spots and boat cruises."],
        ["Grossmünster", "Grossmünster", "The twin-towered Romanesque church, a symbol of the Reformation."],
        ["Bahnhofstrasse", "Bahnhofstrasse", "One of the world's most exclusive shopping streets."],
      ]),
      city("lucerne", "Lucerne", "A medieval lakeside city framed by mountains, with a famous wooden bridge.", [
        ["Chapel Bridge", "Chapel Bridge", "A 14th-century covered wooden bridge, Lucerne's landmark."],
        ["Lake Lucerne", "Lake Lucerne", "A winding lake surrounded by mountains, ideal for boat trips."],
        ["Mount Pilatus", "Pilatus (mountain)", "A mountain reached by the world's steepest cogwheel railway."],
      ]),
      city("interlaken", "Interlaken", "The adventure capital between two lakes, with gateways to Jungfrau.", [
        ["Jungfraujoch", "Jungfraujoch", "The 'Top of Europe' at 3,454 metres, with glaciers all around."],
        ["Lauterbrunnen", "Lauterbrunnen", "A valley of 72 waterfalls and storybook chalets."],
        ["Lake Thun", "Lake Thun", "A turquoise lake with a fairytale castle."],
      ]),
      city("zermatt", "Zermatt", "A car-free alpine village at the foot of the Matterhorn.", [
        ["Matterhorn", "Matterhorn", "The pyramid-shaped 4,478 m peak and Switzerland's best-known mountain."],
        ["Gornergrat", "Gornergrat", "A viewpoint reached by cogwheel train, with a 360° mountain panorama."],
        ["Zermatt Village", "Zermatt", "A charming car-free resort with mountain views at every turn."],
      ]),
    ],
  },
];

export const WORLD_STATS = {
  countries: COUNTRIES.length,
  cities: COUNTRIES.reduce((n, c) => n + c.cities.length, 0),
  places: COUNTRIES.reduce((n, c) => n + c.cities.reduce((m, x) => m + x.places.length, 0), 0),
};

export const ALL_CITY_NAMES = [...new Set(COUNTRIES.flatMap((c) => c.cities.map((x) => x.name)))];

// ── routing helpers: every place has its own page at /explore/<country>/<city>/<place> ──
export const slug = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const placePath = (countryId, cityId, p) => `/explore/${countryId}/${cityId}/${slug(p.name)}`;
export function findPlace(countryId, cityId, placeSlug) {
  const country = COUNTRIES.find((c) => c.id === countryId);
  const city = country?.cities.find((c) => c.id === cityId);
  const place = city?.places.find((p) => slug(p.name) === placeSlug);
  return country && city && place ? { country, city, place } : null;
}
