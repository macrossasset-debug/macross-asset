// Static reference data and defaults. Area texts and FAQ can be overridden in Admin.

export const LINES = {
  bts: { name: 'BTS Sukhumvit Line', short: 'BTS', color: '#5E9E2F' },
  mrt: { name: 'MRT Blue Line', short: 'MRT', color: '#1F4E9C' },
};

// Order matters: it is the order stations appear on the line map.
export const STATIONS = [
  {
    slug: 'asok', img: '/station-img/asok.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/BTS_Asok_Station.jpg/960px-BTS_Asok_Station.jpg',
    credit: { by: 'Terence Ong', license: 'CC BY 2.5', via: 'Wikimedia Commons', file: 'BTS_Asok_Station.jpg' }, name: 'Asok', line: 'bts', code: 'E4',
    lead: 'Bangkok’s central business crossroads, where BTS Asok meets MRT Sukhumvit.',
    intro: 'Asok sits at the interchange of the BTS Sukhumvit Line and the MRT Blue Line, so you can reach most of central Bangkok without changing more than once. Terminal 21 is beside the station and many offices line Sukhumvit and Asok Montri Road. It suits people who want the shortest possible commute and don’t mind a busy, urban street life.',
  },
  {
    slug: 'phrom-phong', img: '/station-img/phrom-phong.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/BTS_Phrom_Phong_Station_at_night.jpg/960px-BTS_Phrom_Phong_Station_at_night.jpg',
    credit: { by: 'NC-MyLifeArm', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'BTS_Phrom_Phong_Station_at_night.jpg' }, name: 'Phrom Phong', line: 'bts', code: 'E5',
    lead: 'Malls, Benjasiri Park and a long-established expat community.',
    intro: 'Phrom Phong is home to EmQuartier and Emporium, Benjasiri Park and a large Japanese and international community. Supermarkets with imported goods, international clinics and restaurants are all within walking distance, which makes it a comfortable first neighbourhood for people new to Bangkok.',
  },
  {
    slug: 'thong-lo', img: '/station-img/thong-lo.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Thong_Lo_Station_platform.jpg/960px-Thong_Lo_Station_platform.jpg',
    credit: { by: 'Suikotei', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Thong_Lo_Station_platform.jpg' }, name: 'Thong Lo', line: 'bts', code: 'E6',
    lead: 'Sukhumvit 55: cafés, restaurants and nightlife on a long, lively soi.',
    intro: 'Thong Lo (Sukhumvit Soi 55) is known for its cafés, restaurants and bars. Condos range from older low-rise buildings deep in the soi to new towers close to the station. If you plan to walk to the BTS every day, check the walking time: the soi is long and many residents use the soi shuttle or a motorbike taxi.',
  },
  {
    slug: 'ekkamai', img: '/station-img/ekkamai.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/E7_Ekkamai_Station.jpg/960px-E7_Ekkamai_Station.jpg',
    credit: { by: 'KrebsLovesFiesh', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'E7_Ekkamai_Station.jpg' }, name: 'Ekkamai', line: 'bts', code: 'E7',
    lead: 'A creative, slightly calmer neighbour to Thong Lo.',
    intro: 'Ekkamai (Sukhumvit Soi 63) has a younger, creative feel with independent cafés and Gateway Ekamai mall next to the station. The Eastern Bus Terminal at Ekkamai is handy for weekend trips to Pattaya and the east coast.',
  },
  {
    slug: 'phra-khanong', img: '/station-img/phra-khanong.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Phra_Khanong_Station.jpg/960px-Phra_Khanong_Station.jpg',
    credit: { by: 'Suikotei', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Phra_Khanong_Station.jpg' }, name: 'Phra Khanong', line: 'bts', code: 'E8',
    lead: 'Local markets and good value, one stop from Ekkamai.',
    intro: 'Phra Khanong keeps a more local character with markets and street food, while still being a few stops from Asok. Rents are generally lower than in Thong Lo or Phrom Phong for a similar room, which makes it popular with people who want more space for the budget.',
  },
  {
    slug: 'on-nut', img: '/station-img/on-nut.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/BTS_On_Nut_Station_20151107.jpg/960px-BTS_On_Nut_Station_20151107.jpg',
    credit: { by: 'Rsa', license: 'CC BY-SA 3.0', via: 'Wikimedia Commons', file: 'BTS_On_Nut_Station_20151107.jpg' }, name: 'On Nut', line: 'bts', code: 'E9',
    lead: 'Newer buildings and more space for the money.',
    intro: 'On Nut offers many newer condo buildings and generally lower prices per square metre than inner Sukhumvit. Supermarkets and daily essentials are close to the station, and Asok is five stops away on the BTS.',
  },
  {
    slug: 'sukhumvit-mrt', img: '/station-img/sukhumvit-mrt.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fa/Sukhumvit_Station_-_entrance_no.3.jpg/960px-Sukhumvit_Station_-_entrance_no.3.jpg',
    credit: { by: 'NC-MyLifeArm', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Sukhumvit_Station_-_entrance_no.3.jpg' }, name: 'Sukhumvit (MRT)', line: 'mrt', code: 'BL22',
    lead: 'The MRT side of the Asok interchange.',
    intro: 'MRT Sukhumvit connects directly to BTS Asok. Living here gives you two lines on your doorstep: the MRT Blue Line north towards Rama 9 and Ratchada, and south towards Queen Sirikit National Convention Centre and Silom.',
  },
  {
    slug: 'phetchaburi', img: '/station-img/phetchaburi.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Entrance_no.1_of_Phetchaburi_MRT_Station.jpg/960px-Entrance_no.1_of_Phetchaburi_MRT_Station.jpg',
    credit: { by: 'NC-MyLifeArm', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Entrance_no.1_of_Phetchaburi_MRT_Station.jpg' }, name: 'Phetchaburi', line: 'mrt', code: 'BL21',
    lead: 'Linked to the Airport Rail Link at Makkasan.',
    intro: 'MRT Phetchaburi connects to Makkasan station on the Airport Rail Link, a direct train to Suvarnabhumi Airport. It is a practical choice for people who travel often and still want to be close to Asok.',
  },
  {
    slug: 'phra-ram-9', img: '/station-img/phra-ram-9.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Entrance_no.2_at_Phra_Ram_9_Station.jpg/960px-Entrance_no.2_at_Phra_Ram_9_Station.jpg',
    credit: { by: 'NC-MyLifeArm', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Entrance_no.2_at_Phra_Ram_9_Station.jpg' }, name: 'Phra Ram 9', line: 'mrt', code: 'BL20',
    lead: 'Bangkok’s newer business district around Central Rama 9.',
    intro: 'Phra Ram 9 (Rama 9) has grown into a business district with office towers, Central Rama 9 and Fortune Town close to the station. Many newer condos here offer larger units than similar budgets buy on Sukhumvit.',
  },
  {
    slug: 'thailand-cultural-centre', img: '/station-img/thailand-cultural-centre.jpg',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Entrance_no.3_at_TLCC_Station.jpg/960px-Entrance_no.3_at_TLCC_Station.jpg',
    credit: { by: 'NC-MyLifeArm', license: 'CC BY-SA 4.0', via: 'Wikimedia Commons', file: 'Entrance_no.3_at_TLCC_Station.jpg' }, name: 'Thailand Cultural Centre', line: 'mrt', code: 'BL19',
    lead: 'Ratchadaphisek Road: malls, theatres and good-value condos.',
    intro: 'Thailand Cultural Centre station sits on Ratchadaphisek Road, near the Thailand Cultural Centre and several malls. Condos here are often more affordable than on Sukhumvit, while the MRT reaches Asok in a few stops.',
  },
];

export const stationBySlug = (s) => STATIONS.find((x) => x.slug === s);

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
