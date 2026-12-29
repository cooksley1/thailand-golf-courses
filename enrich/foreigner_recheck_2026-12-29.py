import json, glob, collections, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
CONF = {
161: "Expats play here (Thailand Golf Courses, updated Nov 2026; 2026 scores postdate Dec 2025 closure report). Phone ahead, take ID for base gate. Source: thailandgolfcourses.com/pattaya/acdc-golf-course",
182: "Official EGAT page publishes walk-in fees, no nationality restriction; EGAT promotes dam golf to foreign travellers, naming Chulabhorn. Source: khunsaicholvilla.egat.co.th/clbdam",
72: "Foreign residents gather and play here, bookable, 150/250 baht (2026 expat guide); visitor guide says open to public. Carry passport. Source: baanlyy.com/thailand/saraburi/expat-community",
121: "Official EGAT page: general-public 18-hole fee 200 baht; EGAT promotes Sirikit Dam golf to foreign travellers. Source: khunsaicholvilla.egat.co.th/skdam",
231: "Foreign-visitor green fee about 2,500 baht listed (provisional) and 2026-27 visitor packages sold. Confirm price when booking. Source: len.golf/golf-courses/krabi/pakasai-country-club",
209: "Booking agent sells green fee/cart/caddy, passport-name bag instructions for foreign golfers. Source: tigerbooking.com Kor-Hong-Golf-Club",
246: "English reviews post-Dec 2025, farang caddy rule reported; Oct 2026 guide still lists it. Phone first, take ID. Source: thailandgolfguide.com/course/recruit-training-centre-golf-course",
256: "English played review Oct 2025; Dec 2025 closure was SEA Games woodball, Nov 2026 guide lists it open. Phone first, take ID. Source: birdie.in.th Royal Thai Fleet A",
257: "Scores recorded Jan and Aug 2026 after Dec 2025 SEA Games period. Phone first, take ID. Source: birdie.in.th Royal Thai Fleet B",
258: "Foreigners allowed to play per played reviews; shared Fleet operation listed open Nov 2026, no recent C-specific round found. Phone first, take ID. Source: birdie.in.th Royal Thai Fleet C",
283: "Visitor packages sold Dec 2026; reviews 17% Korean, non-Thai play supported. Source: golfdd.com/course/92",
288: "Official EGAT general-public tariff 300/500 baht; English and Korean reviews majority. Confirm category when booking. Source: khunsaicholvilla.egat.co.th/urdam",
}
UNK = {
177:"Checked 29 Dec 2026, not found: no official page, foreigner rate or expat round; directory public unconfirmed, another says closed. Same course as Chao Phraya (107). Phone first.",
107:"Checked 29 Dec 2026, not found: duplicate of Chaophraya Dam (177); no foreigner eligibility, rate or expat round. Phone first.",
18:"Checked 29 Dec 2026, not found: official English site gives no foreigner eligibility or visitor rate. Phone first.",
29:"Checked 29 Dec 2026, not found: separate 9-hole Tha Kham course, not Bangpakong Riverside; public unconfirmed/semi-private, no foreigner evidence. Phone first.",
79:"Checked 29 Dec 2026, not found: public unconfirmed, no official page, foreigner rate or expat round. Phone first.",
109:"Checked 29 Dec 2026, not found: landmark listings only, no access statement, rate or booking channel. Phone first.",
113:"Checked 29 Dec 2026, not found: EGAT promotes dam golf to foreigners but this 9-hole identity unproven. Phone first.",
199:"Checked 29 Dec 2026, not confirmed current: English visitor played about 2011, directory still public, no current foreigner evidence. Phone first.",
116:"Checked 29 Dec 2026, not found: Army course public unconfirmed, agent indicative fees, no foreigner evidence. Phone first, carry passport.",
117:"Checked 29 Dec 2026, not found: police course serves general public, no foreigner evidence. Phone first.",
126:"Checked 29 Dec 2026, not found: cavalry course public unconfirmed, visitor rates reported, no foreigner evidence. Phone first.",
127:"Checked 29 Dec 2026, not found: official resort site publishes no golf access terms or rate. Phone first.",
128:"Checked 29 Dec 2026, not found: agent says open to visiting golfers, military access unconfirmed, no foreigner evidence. Phone first.",
140:"Checked 29 Dec 2026, not found: agent on-request only, no foreigner rate or booking. Phone first.",
149:"Checked 29 Dec 2026, not found: public unconfirmed, no foreigner evidence. Phone first, carry passport.",
214:"Checked 29 Dec 2026, not found: 2022 charity event open to amateurs, no foreigner eligibility. Phone first.",
238:"Checked 29 Dec 2026, not found: sources conflict public vs semi-private unconfirmed, no foreigner evidence. Phone first.",
240:"Checked 29 Dec 2026, not found: public unconfirmed, no foreigner evidence. Phone first.",
241:"Checked 29 Dec 2026, not found: Army course public unconfirmed, no foreigner evidence. Phone first.",
249:"Checked 29 Dec 2026, not found: military unconfirmed, no foreigner evidence. Phone first.",
259:"Checked 29 Dec 2026, not found: listed public at Naval Education Dept, civilian play reported 2014, no foreigner evidence. Phone first.",
277:"Checked 29 Dec 2026, not found: directory says access needs checking, no fee, rate or foreigner review. Phone first, take ID.",
284:"Checked 29 Dec 2026, not found: English listing price but tee times unavailable there; expat notes 2008-09. Phone first.",
286:"Checked 29 Dec 2026, not found: municipal/local course, no access rule or foreigner evidence. Phone first.",
}
idxp = root/'public/data/index.json'
idx = json.loads(idxp.read_text())
F = idx['foreigner']
for cid, note in CONF.items(): F[str(cid)] = ['confirmed', note, '2026-12-29']
for cid, note in UNK.items(): F[str(cid)] = ['unknown', note, '2026-12-29']
counts = collections.Counter(v[0] for v in F.values())
assert sum(counts.values()) == 278, counts
idx['foreignerConfirmed'] = counts['confirmed']; idx['foreignerUnknown'] = counts['unknown']
idx['foreignerThaiOnly'] = counts['thai_only']; idx['foreignerNo'] = counts['no']
idx['generated'] = '2026-12-29'
# ACDC now confirmed and playable
for f in sorted(glob.glob(str(root/'public/data/courses-*.json'))):
    data = json.loads(pathlib.Path(f).read_text()); changed = False
    for c in data:
        if c['id'] == 161 and not c['playable']: c['playable'] = True; changed = True
    if changed: pathlib.Path(f).write_text(json.dumps(data, ensure_ascii=False))
idx['playable'] = 240
idxp.write_text(json.dumps(idx, ensure_ascii=False))
print(counts, 'playable', idx['playable'])
