// Static reference data and defaults. Area texts and FAQ can be overridden in Admin.

export const LINES = {
  bts: { name: 'BTS Sukhumvit Line', short: 'BTS', color: '#5E9E2F' },
  mrt: { name: 'MRT Blue Line', short: 'MRT', color: '#1F4E9C' },
  arl: { name: 'Airport Rail Link', short: 'ARL', color: '#B5122A' },
};

// Order matters: it is the order stations appear on the line map.
export const STATIONS = [
  {
    slug: 'asok', th: 'อโศก', img: '/station-img/asok.jpg?v=2',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Bangkok_Skyline_from_Movenpick_Hotel%2C_Asok%2C_Bangkok.jpg/960px-Bangkok_Skyline_from_Movenpick_Hotel%2C_Asok%2C_Bangkok.jpg',
    credit: { by: 'Slyronit', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Bangkok_Skyline_from_Movenpick_Hotel,_Asok,_Bangkok.jpg' }, name: 'Asok', line: 'bts', code: 'E4',
    lead: 'Bangkok’s central business crossroads, where BTS Asok meets MRT Sukhumvit.',
    intro: 'Asok sits at the interchange of the BTS Sukhumvit Line and the MRT Blue Line, so you can reach most of central Bangkok without changing more than once. Terminal 21 is beside the station and many offices line Sukhumvit and Asok Montri Road. It suits people who want the shortest possible commute and don’t mind a busy, urban street life.',
  },
  {
    slug: 'phrom-phong', th: 'พร้อมพงษ์', img: '/station-img/phrom-phong.jpg?v=2',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Benchasiri_Park_from_EmQuartier_SkyGarden.jpg/960px-Benchasiri_Park_from_EmQuartier_SkyGarden.jpg',
    credit: { by: 'Slyronit', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Benchasiri_Park_from_EmQuartier_SkyGarden.jpg' }, name: 'Phrom Phong', line: 'bts', code: 'E5',
    lead: 'Malls, Benjasiri Park and a long-established expat community.',
    intro: 'Phrom Phong is home to EmQuartier and Emporium, Benjasiri Park and a large Japanese and international community. Supermarkets with imported goods, international clinics and restaurants are all within walking distance, which makes it a comfortable first neighbourhood for people new to Bangkok.',
  },
  {
    slug: 'thong-lo', th: 'ทองหล่อ', img: '/station-img/thong-lo.jpg?v=2',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/Soi_Thong_Lor_26_Sep_2012.JPG/960px-Soi_Thong_Lor_26_Sep_2012.JPG',
    credit: { by: 'Sry85', license: 'CC BY-SA 3.0', via: 'Wikimedia Commons', file: 'Soi_Thong_Lor_26_Sep_2012.JPG' }, name: 'Thong Lo', line: 'bts', code: 'E6',
    lead: 'Sukhumvit 55: cafés, restaurants and nightlife on a long, lively soi.',
    intro: 'Thong Lo (Sukhumvit Soi 55) is known for its cafés, restaurants and bars. Condos range from older low-rise buildings deep in the soi to new towers close to the station. If you plan to walk to the BTS every day, check the walking time: the soi is long and many residents use the soi shuttle or a motorbike taxi.',
  },
  {
    slug: 'ekkamai', th: 'เอกมัย', img: '/station-img/ekkamai.jpg?v=2',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Sky_and_big_city_%28Unsplash%29.jpg/960px-Sky_and_big_city_%28Unsplash%29.jpg',
    credit: { by: 'Nu Anucha', license: 'CC0', via: 'Wikimedia Commons', file: 'Sky_and_big_city_(Unsplash).jpg' }, name: 'Ekkamai', line: 'bts', code: 'E7',
    lead: 'A creative, slightly calmer neighbour to Thong Lo.',
    intro: 'Ekkamai (Sukhumvit Soi 63) has a younger, creative feel with independent cafés and Gateway Ekamai mall next to the station. The Eastern Bus Terminal at Ekkamai is handy for weekend trips to Pattaya and the east coast.',
  },
  {
    slug: 'phra-khanong', th: 'พระโขนง', img: '/station-img/phra-khanong.jpg?v=2',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Phra_Khanong%2C_Khlong_Toei%2C_Bangkok%2C_Thailand_-_panoramio_%281%29.jpg/960px-Phra_Khanong%2C_Khlong_Toei%2C_Bangkok%2C_Thailand_-_panoramio_%281%29.jpg',
    credit: { by: 'Serj Kras', license: 'CC BY-SA 3.0', via: 'Wikimedia Commons', file: 'Phra_Khanong,_Khlong_Toei,_Bangkok,_Thailand_-_panoramio_(1).jpg' }, name: 'Phra Khanong', line: 'bts', code: 'E8',
    lead: 'Local markets and good value, one stop from Ekkamai.',
    intro: 'Phra Khanong keeps a more local character with markets and street food, while still being a few stops from Asok. Rents are generally lower than in Thong Lo or Phrom Phong for a similar room, which makes it popular with people who want more space for the budget.',
  },
  {
    slug: 'on-nut', th: 'อ่อนนุช', img: '/assets/areas/on-nut.jpg',
    credit: { by: 'Sanjeev Shakya', license: 'Unsplash License', via: 'Unsplash' }, name: 'On Nut', line: 'bts', code: 'E9',
    lead: 'Newer buildings and more space for the money.',
    intro: 'On Nut offers many newer condo buildings and generally lower prices per square metre than inner Sukhumvit. Supermarkets and daily essentials are close to the station, and Asok is five stops away on the BTS.',
  },
  {
    slug: 'sukhumvit-mrt', th: 'สุขุมวิท', img: '/station-img/sukhumvit-mrt.jpg?v=2',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Sukhumvit_panorama_A.JPG/960px-Sukhumvit_panorama_A.JPG',
    credit: { by: 'Bjoertvedt', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Sukhumvit_panorama_A.JPG' }, name: 'Sukhumvit (MRT)', line: 'mrt', code: 'BL22',
    lead: 'The MRT side of the Asok interchange.',
    intro: 'MRT Sukhumvit connects directly to BTS Asok. Living here gives you two lines on your doorstep: the MRT Blue Line north towards Rama 9 and Ratchada, and south towards Queen Sirikit National Convention Centre and Silom.',
  },
  {
    slug: 'phetchaburi', th: 'เพชรบุรี', img: '/station-img/phetchaburi.jpg?v=2',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/Asok_Montri_Road.jpg/960px-Asok_Montri_Road.jpg',
    credit: { by: 'Photogoddle', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Asok_Montri_Road.jpg' }, name: 'Phetchaburi', line: 'mrt', code: 'BL21',
    lead: 'Linked to the Airport Rail Link at Makkasan.',
    intro: 'MRT Phetchaburi connects to Makkasan station on the Airport Rail Link, a direct train to Suvarnabhumi Airport. It is a practical choice for people who travel often and still want to be close to Asok.',
  },
  {
    slug: 'phra-ram-9', th: 'พระราม 9', img: '/station-img/phra-ram-9.jpg?v=2',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/G_Tower_et_les_2_gratte-ciel_One_9_Five.jpg/960px-G_Tower_et_les_2_gratte-ciel_One_9_Five.jpg',
    credit: { by: 'Bienvenue en Thaïlande', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'G_Tower_et_les_2_gratte-ciel_One_9_Five.jpg' }, name: 'Phra Ram 9', line: 'mrt', code: 'BL20',
    lead: 'Bangkok’s newer business district around Central Rama 9.',
    intro: 'Phra Ram 9 (Rama 9) has grown into a business district with office towers, Central Rama 9 and Fortune Town close to the station. Many newer condos here offer larger units than similar budgets buy on Sukhumvit.',
  },
  {
    slug: 'thailand-cultural-centre', th: 'ศูนย์วัฒนธรรมแห่งประเทศไทย', img: '/station-img/thailand-cultural-centre.jpg?v=2',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/66/Ratchadaphisek_Road_-01.jpg/960px-Ratchadaphisek_Road_-01.jpg',
    credit: { by: 'Aimaimyi', license: 'CC BY-SA 3.0', via: 'Wikimedia Commons', file: 'Ratchadaphisek_Road_-01.jpg' }, name: 'Thailand Cultural Centre', line: 'mrt', code: 'BL19',
    lead: 'Ratchadaphisek Road: malls, theatres and good-value condos.',
    intro: 'Thailand Cultural Centre station sits on Ratchadaphisek Road, near the Thailand Cultural Centre and several malls. Condos here are often more affordable than on Sukhumvit, while the MRT reaches Asok in a few stops.',
  },
  // ----- more areas (listings from the owner sheet). minor: kept off the home map and cards -----
  {
    slug: 'chit-lom', th: 'ชิดลม', minor: true, name: 'Chit Lom', line: 'bts', code: 'E1',
    lead: 'Central shopping district by CentralWorld and Gaysorn.',
    intro: 'Chit Lom is Bangkok’s central shopping district, with CentralWorld, Gaysorn and Central Chidlom along the BTS skywalk. Condos here are mostly high-rise and close to Lumphini Park and the embassies on Wireless Road.',
  },
  {
    slug: 'phloen-chit', th: 'เพลินจิต', minor: true, name: 'Phloen Chit', line: 'bts', code: 'E2',
    lead: 'Wireless Road and Central Embassy, minutes from Lumphini Park.',
    intro: 'Phloen Chit covers Wireless Road and Ruam Rudee, home to embassies, Central Embassy and Park Ventures. It suits people who work in the CBD and want quieter streets than lower Sukhumvit.',
  },
  {
    slug: 'nana', th: 'นานา', minor: true, name: 'Nana', line: 'bts', code: 'E3',
    lead: 'Lower Sukhumvit, one stop from Asok.',
    intro: 'Nana covers lower Sukhumvit from Soi 1 to Soi 11, with hotels, restaurants and international hospitals nearby. Condos range from older spacious buildings to new towers, one BTS stop from Asok.',
  },
  {
    slug: 'ratchathewi', th: 'ราชเทวี', minor: true, name: 'Ratchathewi', line: 'bts', code: 'N1',
    lead: 'One stop from Siam, near Phaya Thai Road.',
    intro: 'Ratchathewi sits one stop from Siam on the BTS Sukhumvit Line. Condos here give quick access to Siam’s malls and universities at lower rents than Sukhumvit.',
  },
  {
    slug: 'phaya-thai', th: 'พญาไท', minor: true, name: 'Phaya Thai', line: 'bts', code: 'N2',
    lead: 'BTS and Airport Rail Link interchange.',
    intro: 'Phaya Thai connects the BTS with the Airport Rail Link to Suvarnabhumi Airport, which makes it practical for frequent travellers. Rents are generally moderate for a central location.',
  },
  {
    slug: 'ari', th: 'อารีย์', minor: true, name: 'Ari', line: 'bts', code: 'N5',
    lead: 'Leafy sois, cafés and a relaxed residential feel.',
    intro: 'Ari is a residential neighbourhood known for its cafés, restaurants and tree-lined sois. It is on the BTS Sukhumvit Line north of Victory Monument, a few stops from Siam.',
  },
  {
    slug: 'bang-na', th: 'บางนา', minor: true, name: 'Bang Na', line: 'bts', code: 'E13',
    lead: 'Good-value condos near BITEC and Bangna-Trat Road.',
    intro: 'Bang Na at the southern end of Sukhumvit has BITEC and Central Bangna, and easy access to the expressway towards Suvarnabhumi Airport. Condos here are usually priced well below inner Sukhumvit.',
  },
  {
    slug: 'huai-khwang', th: 'ห้วยขวาง', minor: true, name: 'Huai Khwang', line: 'mrt', code: 'BL18',
    lead: 'Ratchadaphisek Road, one stop north of Thailand Cultural Centre.',
    intro: 'Huai Khwang on Ratchadaphisek Road has night markets, street food and many mid-range condos. The MRT Blue Line reaches Sukhumvit and Asok in a few stops.',
  },
  {
    slug: 'sirindhorn', th: 'สิรินธร', minor: true, name: 'Sirindhorn', line: 'mrt', code: 'BL06',
    lead: 'Thonburi side on the MRT Blue Line, near Charan Sanitwong Road.',
    intro: 'Sirindhorn station is on the Thonburi side of the MRT Blue Line along Charan Sanitwong Road. Condos here are among the most affordable on the Blue Line loop.',
  },
  {
    slug: 'hua-mak', th: 'หัวหมาก', minor: true, name: 'Hua Mak', line: 'arl', code: 'A5',
    lead: 'Airport Rail Link and Yellow Line interchange near Ramkhamhaeng.',
    intro: 'Hua Mak links the Airport Rail Link with the MRT Yellow Line, near Ramkhamhaeng University and The Mall Bangkapi. Rents are some of the lowest in central-east Bangkok.',
  },
];

export const stationBySlug = (s) => STATIONS.find((x) => x.slug === s);
// The 10 core stations shown on the home map, cards and footer
export const CORE_STATIONS = STATIONS.filter((x) => !x.minor);

export const DEFAULT_FAQ = [
  {
    q: 'How much do I pay up front to rent a condo in Bangkok?',
    a: 'For a 12-month lease, landlords usually ask for a two-month security deposit plus the first month’s rent in advance. Some landlords accept one month’s deposit for shorter leases. Your agent confirms the exact terms in writing before you sign.',
  },
  {
    q: 'Can foreigners buy a condo in Thailand?',
    a: 'Yes. Foreigners can own a condominium unit freehold in their own name, as long as foreign ownership in the building stays within 49% of the total saleable area. The purchase money must be transferred into Thailand from abroad in foreign currency, and the receiving bank issues a Foreign Exchange Transaction form that the Land Office requires.',
  },
  {
    q: 'What documents do I need to rent?',
    a: 'A copy of your passport is the main requirement. Some landlords also ask for a copy of your visa or work permit. After you move in, the landlord must report your address to Immigration (the TM30 notification), and we help coordinate this.',
  },
  {
    q: 'How long is a typical lease?',
    a: 'Most condo leases in Bangkok run for 12 months. Six-month leases are possible with some landlords, often at a slightly higher monthly rent. Daily or weekly rentals in residential condos are generally not allowed.',
  },
  {
    q: 'Do you charge tenants a fee?',
    a: '[Fill in your fee policy for tenants in Admin › Settings › FAQ]',
  },
  {
    q: 'Which area is best for expats near the BTS?',
    a: 'It depends on budget and lifestyle. Asok and Phrom Phong are central and convenient, Thong Lo and Ekkamai are known for restaurants and cafés, and Phra Khanong and On Nut usually give you more space for the money. Along the MRT, Phetchaburi links to the Airport Rail Link and Rama 9 is a growing business district.',
  },
  {
    q: 'Can I view a condo by video call before I arrive in Bangkok?',
    a: 'Yes. Tell us which listings you like and we arrange a live video viewing over WhatsApp or LINE, so you can see the room, the view and the building facilities before you fly in.',
  },
];

export const DEFAULT_SETTINGS = {
  site_name: 'Macross Asset',
  tagline: 'English-speaking condo agent on Sukhumvit and Rama 9',
  phone: '080-0584355',
  whatsapp: '080-0584355',
  line_id: '@395vrarf',
  email: '',
  facebook: 'https://www.facebook.com/macrossasset',
  tiktok: 'https://www.tiktok.com/@macrossasset',
  instagram: 'https://www.instagram.com/macrossasset1',
  address_street: '',
  address_locality: 'Bangkok',
  address_region: 'Bangkok',
  postal_code: '',
  geo_lat: '',
  geo_lng: '',
  opening_hours: 'Mo-Su 09:00-20:00',
  gbp_url: '',
  hero_title: 'Find your Bangkok condo by the station you’ll ride every day.',
  hero_sub: 'Condos for rent and sale near BTS Asok to On Nut and MRT Sukhumvit to Thailand Cultural Centre. Talk to us in English on WhatsApp or LINE.',
  about_text: 'Macross Asset is a Bangkok condo agency for people moving to the city. We focus on a short stretch of rail: BTS Asok to On Nut and MRT Sukhumvit to Thailand Cultural Centre. Keeping our area small means we know the buildings, the walking times and the landlords.',
  owner_terms: '[Fill in your owner commission terms in Admin › Settings]',
  meta_pixel_id: '',
  ga4_id: '',
  tiktok_pixel_id: '',
  google_ads_id: '',
  google_site_verification: '',
  faq: JSON.stringify(DEFAULT_FAQ),
  reviews: JSON.stringify([{ name: 'Mr Thawee', role: 'Property owner', text: 'Fast service and clear information.' }]),
};
