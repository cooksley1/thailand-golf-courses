import json,glob,re,collections,pathlib
root=pathlib.Path.home()/'workspace/thailand-golf-site'
CONF={31:'Foreign-language (English/Korean) reviewers have played; confirm gate ID by phone.',
13:'Published foreigner green-fee table; civilians and foreigners welcome.',
255:'Foreigner rate / western golfer round reported at this Army course.',
84:'Non-Thai reviewers have played.',
90:'Club welcomes Thai and international golfers.',
80:'Agents sell visitor packages to tourists; Army officers get tee priority.',
175:'Foreign reviewers played, entering through the military base gate.',
60:'Korean-language reviews indicate foreign groups have played; confirm gate ID.',
106:'Welcomes local and international golfers; expats reported playing Nov 2026. Carry passport for gate.',
279:'Same Fort Thanarat course; welcomes international golfers, carry passport.',
112:'Open to all inside Wing 5; foreigners register passport at gate.',
145:'Separate Thai and foreigner rates published.',
146:'Agents sell tee times; foreign reviewers report playing.',
158:'Expat golfers report playing regularly.',
151:'Foreign reviewer played Nov 2026; ID sometimes checked at navy gate.',
118:'English-language reviewers played on the cantonment.',
198:'Foreign reviewers played; guests welcome. No newer restriction found.',
197:'Foreign residents report playing weekly.',
125:'Expat golf society plays here.',
129:'Farang group meets and plays weekly.',
274:'Foreign reviewers played; farang group reported May 2026.',
273:'Foreign reviewers played, but limited foreigner availability reported: confirm before travelling.',
204:'Foreigner surcharge reported; foreign visitor played 2026.',
205:'Military course open to public, recommended for expats; carry passport.',
234:'Foreign players pay higher green fees than Thai nationals.',
293:'Foreigner accepted with ID left at entrance.',
292:'Foreigners have played inside Wing 21 base; gate/ID procedure not published, phone first.',
130:'Wing 21 course; foreigners have played, gate/ID procedure not published, phone first.',
120:'Korean-language firsthand round reports; confirm foreign eligibility by phone.',
132:'Foreigner vs Thai price difference reported by Korean reviewer.',
136:'Foreign visitors welcome.',
268:'Foreigner and Thai visitor rates published.',
108:'Same Srinakarin Dam course; foreigner fee published.',
244:'Separate foreigner rate published.',
287:'English/Korean/German firsthand reviews.',
17:'AIT international campus course; booking platform accepts visitors.'}
UNK={72:'Army camp course; no foreigner rate or foreigner-played evidence found. Phone first, carry passport.',
283:'Public/military; no explicit foreigner evidence found. Phone first.',
149:'Army camp, public play reported; no foreigner-specific evidence. Phone first.',
126:'Semi-public military; no explicit foreigner evidence. Phone first.',
128:'Military camp; visitor access unconfirmed for foreigners. Phone first.',
161:'Sattahip Navy base: expats played historically, but Dec 2025 report says base closed to foreigners. Gate access uncertain, phone first.',
246:'Sattahip: foreigners played historically, Dec 2025 base-closure report makes current gate access uncertain. Phone first.',
277:'Sattahip Marine base: foreigners played historically, security flip-flops and Dec 2025 closure reported. Phone first.',
256:'Sattahip Fleet: foreigner rate reported historically, Dec 2025 base-closure report makes current access uncertain. Phone first.',
257:'Sattahip Fleet: foreigner rate reported historically, Dec 2025 base-closure report makes current access uncertain. Phone first.',
258:'Sattahip Fleet: foreigner rate reported historically, Dec 2025 base-closure report makes current access uncertain. Phone first.',
259:'Naval course; no explicit foreigner evidence. Phone first.',
209:'Military camp, general public; no foreigner-specific evidence. Phone first.',
214:'Military camp; no foreigner evidence. Phone first.',
140:'Air Force course; no explicit foreigner-play evidence. Phone first.',
240:'Military camp, public unconfirmed; no foreigner evidence. Phone first.',
241:'Military camp, public unconfirmed; no foreigner evidence. Phone first.',
284:'Airbase course; foreign access not verified. Phone first.',
116:'Army camp, civilian visitors; no foreigner evidence. Phone first.',
249:'Army camp, access unconfirmed; no foreigner evidence. Phone first.',
286:'Military camp, public unconfirmed; no foreigner evidence. Phone first.',
117:'Police course open to public; no foreigner-specific evidence. Phone first.',
18:'State course, general-public categories; no foreigner-specific evidence. Confirm expat eligibility by phone.',
79:'State dam, public unconfirmed; no foreigner evidence. Phone first.',
107:'Irrigation dam, public unconfirmed; no foreigner evidence. Phone first.',
177:'Irrigation dam, public unconfirmed; no foreigner evidence. Phone first.',
29:'EGAT power-plant course; no foreigner-specific evidence. Phone first.',
109:'State course, visitor access unpublished. Phone first.',
113:'EGAT dam course, identity probable only; confirm visitor access by phone.',
121:'EGAT dam course open to general public; no foreigner-specific evidence. Phone first.',
182:'EGAT dam course, walk-in fees published; no foreigner-specific evidence. Phone first.',
231:'EGAT/state-linked, pay-and-play; no foreigner-specific evidence. Phone first.',
288:'EGAT dam estate, general-public tariff; no foreigner-specific evidence. Phone first.',
238:'University-state course; confirm foreigner access by phone.'}
THAI={201:'Thai nationals only: Nov 2025 review says tourists no longer welcome, only Thai nationals (airport security); Oct 2024 caller told no farang. Do not travel without direct confirmation.'}
files=sorted(glob.glob(str(root/'public/data/courses-*.json')))
counts=collections.Counter()
for f in files:
 cs=json.load(open(f))
 for c in cs:
  i=c['id']; acc=(c.get('access') or '')
  if i in THAI: v,note='thai_only',THAI[i]
  elif i in CONF: v,note='confirmed',CONF[i]
  elif i in UNK: v,note='unknown',UNK[i]
  elif not c.get('playable'):
   if re.search(r'private|members.only|member-guest|invitation|closed|not a golf|permanently closed|renamed / status uncertain|unknown: no evidence',acc,re.I):
    v,note='no','Private, closed or not a public golf course: no visitor access for Glen.'
   else: v,note='unknown','Access unconfirmed in research; no explicit foreigner evidence. Phone first.'
  elif re.search(r'access (is )?unconfirmed|not verified|confirm foreign|foreign.*not (published|verified|confirmed)|eligibility.*not published',acc,re.I) and not c.get('bookingUrl'):
   v,note='unknown','Visitor access reported but foreigner eligibility not confirmed. Phone first.'
  else:
   v,note='confirmed','Public visitor course with published visitor access/tee-time sales and no nationality restriction found in research checked 23 Dec 2026.'
  c['foreignerAccess']=v; c['foreignerNote']=note; c['foreignerChecked']='2026-12-23'
  if v=='thai_only': c['playable']=False
  counts[v]+=1
 json.dump(cs,open(f,'w'),ensure_ascii=False,separators=(',',':'))
meta=json.load(open(root/'public/data/index.json'))
meta.update(generated='2026-12-23',foreignerConfirmed=counts['confirmed'],foreignerUnknown=counts['unknown'],
 foreignerThaiOnly=counts['thai_only'],foreignerNo=counts['no'],
 playable=sum(1 for f in files for c in json.load(open(f)) if c['playable']))
json.dump(meta,open(root/'public/data/index.json','w'),ensure_ascii=False,separators=(',',':'))
print(counts,meta['playable'])
