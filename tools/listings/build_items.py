"""Build website listing items from the owner sheet + photo folder listing.

Usage: python3 tools/listings/build_items.py rows.json photo_listing.json out.json
rows.json      : list of dicts (sheet header -> value) from the "Listing" tab
photo_listing  : device_list_dir JSON of the Listing folder (recursive)
"""
import json, math, re, sys, datetime
sys.path.insert(0, __import__('os').path.dirname(__file__))
from notes_en import N

TODAY = datetime.date.today()

STATION = {  # slug: (line short, English name, Thai keywords)
    'asok': ('BTS', 'Asok', ['อโศก']), 'phrom-phong': ('BTS', 'Phrom Phong', ['พร้อมพงษ์']),
    'thong-lo': ('BTS', 'Thong Lo', ['ทองหล่อ']), 'ekkamai': ('BTS', 'Ekkamai', ['เอกมัย']),
    'phra-khanong': ('BTS', 'Phra Khanong', ['พระโขนง']), 'on-nut': ('BTS', 'On Nut', ['อ่อนนุช']),
    'sukhumvit-mrt': ('MRT', 'Sukhumvit', []), 'phetchaburi': ('MRT', 'Phetchaburi', ['เพชรบุรี']),
    'phra-ram-9': ('MRT', 'Phra Ram 9', ['พระราม 9', 'พระราม9']),
    'thailand-cultural-centre': ('MRT', 'Thailand Cultural Centre', ['ศูนย์วัฒนธรรม']),
    'chit-lom': ('BTS', 'Chit Lom', ['ชิดลม']), 'phloen-chit': ('BTS', 'Phloen Chit', ['เพลินจิต']),
    'nana': ('BTS', 'Nana', ['นานา']), 'ratchathewi': ('BTS', 'Ratchathewi', ['ราชเทวี']),
    'phaya-thai': ('BTS', 'Phaya Thai', ['พญาไท']), 'ari': ('BTS', 'Ari', ['อารีย์']),
    'bang-na': ('BTS', 'Bang Na', ['บางนา']), 'huai-khwang': ('MRT', 'Huai Khwang', ['ห้วยขวาง', 'สุทธิสาร']),
    'sirindhorn': ('MRT', 'Sirindhorn', ['สิรินธร']), 'hua-mak': ('ARL', 'Hua Mak', ['หัวหมาก']),
}
STATION_OVERRIDE = {'MA046': 'thong-lo'}  # sheet left the station blank
PROJECT = {
    'MA014': 'Quintara Ratchada 12', 'MA019': 'The Kris 7', 'MA035': 'Saranjai Mansion', 'MA046': 'Icon III',
    'MA068': 'Life One Wireless', 'MA097': 'Aspire Sukhumvit-Onnut', 'MA102': 'Supalai Park Ekkamai-Thonglor',
    'MA103': 'Witthayu Complex', 'MA066': 'Noble BE19', 'MA060': 'Ashton Asoke', 'MA063': 'Culture Thonglor',
    'MA057': 'Ivy Thonglor', 'MA007': 'Ivy Ampio', 'MA077': 'Hyde Sukhumvit 11', 'MA002': 'Ideo Rama 9 - Asoke',
    'MA003': 'Ideo Rama 9 - Asoke', 'MA008': 'Ideo Sukhumvit - Rama 4', 'MA090': 'Ideo Q Siam-Ratchathewi',
    'MA082': 'Ideo Q Sukhumvit 36', 'MA067': 'Keyne by Sansiri', 'MA043': 'COBE Ratchada-Rama 9',
    'MA072': 'The Monument Thong Lo', 'MA051': 'Noble State 39', 'MA087': 'Knightsbridge Prime Onnut', 'MA092': 'The Address Sukhumvit 42',
}
FURNISHED = {'MA016', 'MA034', 'MA051', 'MA073', 'MA087'}  # notes say fully furnished / built-in
BATH = {'MA002': 1, 'MA003': 2, 'MA004': 1, 'MA006': 1, 'MA007': 2, 'MA015': 1, 'MA017': 2, 'MA019': 1, 'MA048': 3}


def num(v):
    s = re.sub(r'[^\d.]', '', str(v or ''))
    try:
        return float(s) if s else None
    except ValueError:
        return None


def station_of(code, text):
    if code in STATION_OVERRIDE:
        return STATION_OVERRIDE[code]
    for part in str(text or '').split('/'):
        if 'MRT' in part and 'สุขุมวิท' in part:
            return 'sukhumvit-mrt'
        for slug, (_, _, kws) in STATION.items():
            if any(k in part for k in kws):
                return slug
    return None


def ordinal(n):
    n = int(n)
    return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


def floor_phrase(f):
    f = str(f or '').strip()
    m = re.match(r'^(\d+)\s*([A-Z]?)\b', f)
    if '/' in f and 'ห้อง' in f:
        return 'on the 17th or 29th floor'
    if m:
        return f"on the {ordinal(m.group(1))}{m.group(2)} floor".replace('thA floor', 'th (A) floor')
    if re.match(r'^\d+-\d+$', f):
        return f'on floors {f}'
    return ''


def clean_floor(f):
    f = str(f or '').strip()
    f = re.sub(r'\s*\((ตึก|อาคาร)\s*([^)]*)\)', '', f)
    f = re.sub(r'\s*\(([^)]*Tower[^)]*)\)', '', f)
    if '/' in f and 'ห้อง' in f:
        return '17 or 29'
    return re.sub(r'[\u0E00-\u0E7F()]+', '', f).strip() or None


def fmt(n):
    return f"{int(n):,}"


def build(rows, photos):
    items = []
    for r in rows:
        code = r['Click Web & Reference No.'].strip().upper()
        if not re.match(r'^MA\d{3}$', code):
            continue
        note = N.get(code, {})
        project = PROJECT.get(code) or re.sub(r'\s*\(.*$', '', r['Property Name']).strip()
        project = re.sub(r'[\u0E00-\u0E7F]+', '', project).strip(' -') or project
        layout = r['Layout']
        bm, ba = re.search(r'(\d)\s*Bed', layout, re.I), re.search(r'(\d)\s*Bath', layout, re.I)
        beds = 0 if re.search(r'studio', layout, re.I) else int(bm.group(1)) if bm else None
        baths = int(ba.group(1)) if ba else BATH.get(code)
        if beds is None and re.search(r'กั้นห้อง', layout):
            beds = 0
        dt = r['เช่า/ขาย']
        deal = 'both' if 'เช่า' in dt and 'ขาย' in dt else 'sale' if 'ขาย' in dt else 'rent'
        rent = num(r['Rent (THB/month)']) if deal != 'sale' else None
        sale = num(r['ราคาขาย (THB)']) if deal != 'rent' else None
        st = station_of(code, r['สถานีใกล้สุด'])
        dist = num(r['ระยะ (ม.)'])
        walk = math.ceil(dist / 80) if dist else None
        size = num(r['Size (sqm)'])
        floor = clean_floor(r['Floor'])

        kind = note.get('kind')
        if kind == 'Duplex':
            bed_phrase, unit = (f'{beds}-Bed' if beds else ''), 'Duplex'
        elif kind in ('1 Bed Plus', '1 Bed + study'):
            bed_phrase, unit = ('1-Bed + Study' if kind == '1 Bed + study' else kind), 'Condo'
        elif kind == 'Studio' or beds == 0:
            bed_phrase, unit = 'Studio', 'Condo'
        elif beds:
            bed_phrase, unit = f'{beds}-Bed', 'Condo'
        else:
            bed_phrase, unit = '', 'Condo'
        if kind in ('1 Bed Plus', '1 Bed + study'):
            beds = 1
        deal_word = {'rent': 'Rent', 'sale': 'Sale', 'both': 'Rent or Sale'}[deal]
        line, sname = (STATION[st][0], STATION[st][1]) if st else (None, None)
        near = f' near {line} {sname}' if st else (' near Bangkok Hospital' if code == 'MA015' else '')
        title = project  # site title = project name only (Dec 2026)
        # short-term lease price, e.g. "1 ปี 47,000 / 6 เดือน 50,000" or "6 เดือน 17,500"
        short_p = short_m = None
        sm = re.search(r'(\d+)\s*เดือน\s*([\d,]{4,})', r['สัญญา/เงินประกัน'] or '')
        if sm and deal != 'sale' and int(sm.group(1)) < 12:
            short_m, short_p = int(sm.group(1)), int(sm.group(2).replace(',', ''))

        # ---- description (English, answer-first) ----
        furnished = note.get('furn') or ('Fully furnished' if code in FURNISHED else None)
        bits = []
        lead = f"{bed_phrase.lower() if bed_phrase and bed_phrase != 'Studio' else ('studio' if bed_phrase == 'Studio' else '')}".strip()
        unit_desc = f"{(furnished.lower() + ' ') if furnished else ''}{lead + ' ' if lead else ''}{'duplex' if unit == 'Duplex' else 'condo'}"
        s1 = f"A {unit_desc}"
        if size:
            s1 += f" of {('%g' % size)} sqm"
        fp = floor_phrase(r['Floor'])
        if fp:
            s1 += f" {fp}"
        s1 += f" at {project}"
        if st:
            s1 += f", {walk} minutes' walk to {line} {sname}" if walk else f", near {line} {sname}"
        s1 = s1.replace('1-bed + study condo', '1-bedroom-plus-study condo').replace('1 bed plus condo', '1 Bed Plus condo').replace('1 bed + study condo', '1-bedroom-plus-study condo').replace('1-bed ', '1-bedroom ').replace('2-bed ', '2-bedroom ').replace('3-bed ', '3-bedroom ')
        s1 = re.sub(r'^A ([aeiou])', r'An \1', s1, flags=re.I) + '.'
        price = []
        if deal in ('rent', 'both'):
            price.append(f"for rent at {fmt(rent)} THB per month" if rent else 'for rent (ask us for the price)')
        if deal in ('sale', 'both'):
            price.append(f"for sale at {fmt(sale)} THB" if sale else 'for sale (ask us for the price)')
        s2 = 'Available ' + ' and '.join(price) + '.'
        bits.append(f"{s1} {s2}")
        hl = [h for h in note.get('hl', []) if not (deal == 'both' and h.startswith('Also for sale at') and sale)]
        if hl:
            bits.append(' '.join(hl))
        terms = note.get('terms')
        mv = r['วันเข้าอยู่'].strip()
        avail = None
        m = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', mv)
        if m:
            d = datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
            avail = d.isoformat() if d > TODAY else 'Now'
        elif mv == 'ทันที' or 'ว่าง 15 ธ.ค.' in r['หมายเหตุ']:
            avail = 'Now'
        elif r['Available'].strip():
            avail = r['Available'].strip()
        t2 = []
        if terms and deal != 'sale':
            t2.append(f"Lease terms: {terms}")
        if avail and deal != 'sale':
            t2.append('Move in now.' if avail == 'Now' else f"Available from {datetime.date.fromisoformat(avail).strftime('%-d %B %Y')}." if re.match(r'\d{4}-', avail) else 'Available soon.')
        if note.get('pets') is False and not any('no pets' in h.lower() for h in hl):
            t2.append('No pets.')
        if note.get('pets') and deal != 'sale':
            t2.append('Pets welcome.')
        if t2:
            bits.append(' '.join(t2))
        bits.append(f"Message us on WhatsApp or LINE and quote {code} for more photos, a video tour or to book a viewing with our English-speaking agent.")
        description = '\n\n'.join(bits)

        feats = list(dict.fromkeys(note.get('feat', [])))
        if r['Internet'].strip().lower() == 'include' and 'Internet included' not in feats:
            feats.append('Internet included')
        pets = note.get('pets')
        if pets:
            feats.insert(0, 'Pet friendly')

        imgs = photos.get(code, [])
        items.append({
            'code': code, 'title': title, 'project': project, 'deal': deal,
            'rent_price': int(rent) if rent else None, 'sale_price': int(sale) if sale else None,
            'rent_short_price': short_p, 'rent_short_months': short_m,
            'station': st, 'walk_min': walk, 'bedrooms': beds, 'bathrooms': baths,
            'size_sqm': size, 'floor': floor, 'furnished': furnished, 'pets': 1 if pets else 0,
            'features': ', '.join(feats) or None, 'description': description,
            'map_query': f"{project} Bangkok", 'available_from': avail, 'status': 'available',
            'owner_name': r['ชื่อบัญชีผู้โพสต์'] or None, 'owner_contact': r['ช่องทางติดต่อตามประกาศ'] or None,
            'owner_note': '\n'.join(x for x in [f"รับนายหน้า: {r['รับนายหน้า'] or '-'}", r['สัญญา/เงินประกัน'] and f"สัญญา: {r['สัญญา/เงินประกัน']}", r['หมายเหตุ'], r['ลิงก์อื่น']] if x) or None,
            'images': imgs,
        })
    return items


if __name__ == '__main__':
    rows = json.load(open(sys.argv[1]))
    lst = json.load(open(sys.argv[2]))
    photos = {}
    for e in lst['entries']:
        n = e['name'].replace('\\', '/')
        m = re.search(r'/(MA\d{3})/(MA\d{3}_\d+\.jpg)$', n)
        if e['type'] == 'file' and m:
            photos.setdefault(m.group(1), []).append(f"/listings/{m.group(1)}/{m.group(2)}")
    for k in photos:
        photos[k].sort()
    items = build(rows, photos)
    json.dump(items, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
    print(len(items), 'items;', sum(len(i['images']) for i in items), 'photos;', sum(1 for i in items if not i['images']), 'without photos')
