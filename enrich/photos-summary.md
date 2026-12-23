# Course photos: summary

Date: 2026-12-23. Courses: 278 total, 240 playable.

## Counts

- Photo found and verified: **89 / 278** overall; **82 / 240 playable**.
- Not found (photo left null): 189 (158 playable, 31 not playable).

By source (all / playable):

- wikimedia: 1 / 1
- wikipedia: 2 / 2
- official: 86 / 79

## Method and rules applied

- Order: playable first, nearest Bangkok (km) first, then the rest.
- Wikimedia Commons: name search (exact name, then distinctive tokens + golf Thailand) and geosearch within 2 km of lat/lng. Accepted only if title/description/categories name the course (all distinctive name tokens), or the photo is geo-located within 1.2 km, mentions golf, and no other course is within 4 km. Landscape, at least 700 px wide, licence and credit recorded from Commons extmetadata.
- Wikipedia: article title/extract must name the course and golf; lead image accepted only if it is on Commons with a free licence (non-free/fair-use skipped).
- Official website (website field only; Facebook/social-only sites not scraped): og:image / twitter:image / JSON-LD / hero img / CSS background from the homepage, then a golf/course/gallery subpage if needed. Logo/icon/payment/social/stock-host images rejected. Licence recorded as rights-reserved hotlink: the image stays on the owner's server, credit names the course official website.
- Every accepted URL was fetched (range GET) and checked: HTTP 200/206, image content, landscape, at least 600 px wide (700 px for Commons). A final HEAD/range re-check of every URL in photos.json was run at finalisation; failures were removed and listed below. Any host returning 429 was stopped for that host.
- Shared-image guard: 27 assignment(s) removed where the same image URL/bytes served multiple distinct courses (shared resort/group homepage), unless the filename itself named that one course.
- No generic or other-course image was used. Anything not proven course-specific is null with a reason in photos.json.

## Removed as shared / not proven course-specific

- Tanyatanee Country Club (id 276): same URL; group: Tanyatanee Country Club, Thanya Golf Club
- President Country Club (id 242): same URL; group: President Country Club, Suvarnabhumi Golf and Country Club
- Suvarnabhumi Golf and Country Club (id 275): same URL; group: President Country Club, Suvarnabhumi Golf and Country Club
- Springfield Royal Country Club (id 71): same URL; group: Springfield Royal Country Club, Springfield Royal Countryclub A Course, Springfield Royal Country Club B course, Springfield Royal Country Club C course
- Springfield Royal Countryclub A Course (id 97): same URL; group: Springfield Royal Country Club, Springfield Royal Countryclub A Course, Springfield Royal Country Club B course, Springfield Royal Country Club C course
- Springfield Royal Country Club B course (id 100): same URL; group: Springfield Royal Country Club, Springfield Royal Countryclub A Course, Springfield Royal Country Club B course, Springfield Royal Country Club C course
- Springfield Royal Country Club C course (id 101): same URL; group: Springfield Royal Country Club, Springfield Royal Countryclub A Course, Springfield Royal Country Club B course, Springfield Royal Country Club C course
- Rayong Green Valley (id 85): same URL; group: Rayong Green Valley, Silky Oaks, St Andrews 2000
- Silky Oaks (id 86): same URL; group: Rayong Green Valley, Silky Oaks, St Andrews 2000
- St Andrews 2000 (id 87): same URL; group: Rayong Green Valley, Silky Oaks, St Andrews 2000
- Black Mountain Golf Club (id 77): same URL; group: Black Mountain Golf Club, Black Mountain West Course
- Black Mountain West Course (id 103): same URL; group: Black Mountain Golf Club, Black Mountain West Course
- Khuean Sinakharin Golf Course (id 108): same URL; group: Khuean Sinakharin Golf Course, Sri Nakarin Dam Golf Course
- Sri Nakarin Dam Golf Course (id 268): same URL; group: Khuean Sinakharin Golf Course, Sri Nakarin Dam Golf Course
- Chatrium Golf Resort Soi Dao (id 110): same URL; group: Chatrium Golf Resort Soi Dao, Chatrium Golf Resort Soi Dao Chanthaburi
- Chatrium Golf Resort Soi Dao Chanthaburi (id 178): same URL; group: Chatrium Golf Resort Soi Dao, Chatrium Golf Resort Soi Dao Chanthaburi
- Rooks Korat Country Club Golf and Resort (id 250): same URL; group: Rooks Korat Country Club Golf and Resort, Korat Country Club Golf and Resort
- Korat Country Club Golf and Resort (id 210): same URL; group: Rooks Korat Country Club Golf and Resort, Korat Country Club Golf and Resort
- 9-Hole Golf Course (id 113): same URL; group: 9-Hole Golf Course, Sirindhorn Dam Golf Course
- Sirindhorn Dam Golf Course (id 136): same URL; group: 9-Hole Golf Course, Sirindhorn Dam Golf Course
- Gassan Legacy Golf Club (id 190): same URL; group: Gassan Legacy Golf Club, Gassan Khuntan Golf and Resort, Gassan Panorama Golf Club
- Gassan Khuntan Golf and Resort (id 189): same URL; group: Gassan Legacy Golf Club, Gassan Khuntan Golf and Resort, Gassan Panorama Golf Club
- Gassan Panorama Golf Club (id 191): same URL; group: Gassan Legacy Golf Club, Gassan Khuntan Golf and Resort, Gassan Panorama Golf Club
- Mae Jo Golf Resort & Spa (id 221): same URL; group: Mae Jo Golf Resort & Spa, Mae Jo Golf Club and Resort
- Mae Jo Golf Club and Resort (id 220): same URL; group: Mae Jo Golf Resort & Spa, Mae Jo Golf Club and Resort
- Gold Canyon Country Club (id 137): same URL; group: Gold Canyon Country Club, Artitaya Country Club (Bangkok Royal Country Club)
- Artitaya Country Club (Bangkok Royal Country Club) (id 165): same URL; group: Gold Canyon Country Club, Artitaya Country Club (Bangkok Royal Country Club)

## Removed at final verification

- Baan Suan Golf Course (id 127): HTTP None HTTPSConnectionPool(host='baansuankhunta.com', port=443): Max retries exceeded with url: /img/e45b3135b217c2a5.webp (Caused by ProxyError('Unable to connect to  https://baansuankhunta.com/img/e45b3135b217c2a5.webp

## Not found

Playable first, nearest Bangkok first. Reason is the short version; full reasons are in photos.json.

- Unico Grande Golf Course (id 3, playable, 12 km, Bangkok): official site yielded no verified landscape image >=600w
- Panya Indra Golf Club (id 8, playable, 20 km, Bangkok): official site yielded no verified landscape image >=600w
- Royal Thai Army Sports Center (New Course) (id 255, playable, 21 km, Bangkok): website is social only (th-th.facebook.com), not scraped
- Royal Thai Army Sports Center Ramindra (id 13, playable, 21 km, Bangkok): website is social only (th-th.facebook.com), not scraped
- Kantarat Golf Course (id 201, playable, 25 km, Bangkok): no website in data
- Bangpoo Golf and Sport Club (id 168, playable, 26 km, Samut Prakan): official site yielded no verified landscape image >=600w
- Lakewood Country Club (id 216, playable, 27 km, Samut Prakan): official site yielded no verified landscape image >=600w
- Royal Irrigation Dept. Golf Course (id 18, playable, 28 km, Nonthaburi): official site yielded no verified landscape image >=600w
- Thanont Golf View (id 280, playable, 29 km, Bangkok): official site yielded no verified landscape image >=600w
- Siam Country Club Bangkok (id 265, playable, 30 km, Samut Prakan): official site yielded no verified landscape image >=600w
- Dhupatemiya Golf Course (id 31, playable, 35 km, Pathum Thani): no website in data
- Tanyatanee Country Club (id 276, playable, 36 km, Pathum Thani): shared image removed: same URL also used for Thanya Golf Club; not proven course-specific
- Muang Ake Golf Course (id 34, playable, 37 km, Pathum Thani): no website in data
- Flora Ville Golf & Country Club (id 11, playable, 41 km, Pathum Thani): official site yielded no verified landscape image >=600w
- Kiarti Thanee Country Club (id 207, playable, 41 km, Samut Prakan): official site yielded no verified landscape image >=600w
- President Country Club (id 242, playable, 41 km, Bangkok): shared image removed: same URL also used for Suvarnabhumi Golf and Country Club; not proven course-specific
- Suvarnabhumi Golf and Country Club (id 275, playable, 41 km, Bangkok): shared image removed: same URL also used for President Country Club; not proven course-specific
- Best Ocean Golf (id 170, playable, 43 km, Samut Sakhon): official site yielded no verified landscape image >=600w
- Best Ocean Airpark & Golf (id 50, playable, 43 km, Samut Sakhon): no website in data
- Rose Garden Golf Club (id 15, playable, 46 km, Nakhon Pathom): no website in data
- Ait Golf Club (id 17, playable, 52 km, Pathum Thani): website is social only (www.facebook.com), not scraped
- Bangpakong Riverside Golf (id 167, playable, 62 km, Chachoengsao): official site yielded no verified landscape image >=600w
- Royal Bangpa In Golf Course (id 26, playable, 66 km, Phra Nakhon Si Ayutthaya): official site yielded no verified landscape image >=600w
- Rachakram Golf Club (id 28, playable, 67 km, Phra Nakhon Si Ayutthaya): official site yielded no verified landscape image >=600w
- Bang Pakong Golf & Country Club (id 29, playable, 68 km, Chachoengsao): no website in data
- Bangsai Country Club (id 169, playable, 71 km, Phra Nakhon Si Ayutthaya): website is social only (facebook.com), not scraped
- Muang Ake Wang Noi Golf Course (id 225, playable, 73 km, Phra Nakhon Si Ayutthaya): official site yielded no verified landscape image >=600w
- Khao Kheow Country Club (id 39, playable, 76 km, Chon Buri): official site yielded no verified landscape image >=600w
- Mountain Shadow (id 47, playable, 83 km, Chon Buri): no website in data
- Crystal Bay (id 51, playable, 84 km, Chon Buri): no website in data
- Ayutthaya Golf Club (id 53, playable, 85 km, Phra Nakhon Si Ayutthaya): worker error: ('Connection broken: IncompleteRead(157926 bytes read, 19797 more expected)', IncompleteRead(157926 bytes read, 19797 more expected))
- Watermill Golf (id 54, playable, 86 km, Nakhon Nayok): official site yielded no verified landscape image >=600w
- Bangpra International Golf Club (id 55, playable, 87 km, Chon Buri): website is social only (www.facebook.com), not scraped
- Pleasant Valley Golf Course (id 56, playable, 90 km, Chon Buri): no website in data
- 331 Golf Club (id 160, playable, 93 km, Chachoengsao): official site yielded no verified landscape image >=600w
- Siam Country Club Rolling Hills (id 42, playable, 97 km, Chon Buri): official site yielded no verified landscape image >=600w
- Siam Country Club Old Course (id 44, playable, 98 km, Chon Buri): official site yielded no verified landscape image >=600w
- Siam Country Club Waterside (id 49, playable, 100 km, Chon Buri): official site yielded no verified landscape image >=600w
- Siam Country Club Plantation (id 52, playable, 101 km, Chon Buri): official site yielded no verified landscape image >=600w
- Thong Yai Golf Course (id 283, playable, 103 km, Nakhon Pathom): website is social only (www.facebook.com), not scraped
- Royal Thai Air Force Golf Course (Thong Yai) (id 60, playable, 105 km, Nakhon Pathom): no website in data
- Khao ChaNgok Golf and Country Club (id 205, playable, 110 km, Nakhon Nayok): official site yielded no verified landscape image >=600w
- Chee Chan Golf Resort (id 58, playable, 111 km, Chon Buri): official site yielded no verified landscape image >=600w
- Chonburi Century Country Club (id 180, playable, 117 km, Chon Buri): official site yielded no verified landscape image >=600w
- Pattavia Century Golf Club (id 237, playable, 117 km, Chonburi): official site yielded no verified landscape image >=600w
- Sawang Resort Golf Club (id 263, playable, 126 km, Phetchaburi): official site yielded no verified landscape image >=600w
- Hermes Golf Club (id 74, playable, 128 km, Chonburi): official site yielded no verified landscape image >=600w
- Royal Hills Golf Resort (id 75, playable, 128 km, Nakhon Nayok): official site yielded no verified landscape image >=600w
- Mission Hills Golf Club Kanchanaburi (id 63, playable, 129 km, Kanchanaburi): website is social only (www.facebook.com), not scraped
- Woo Sung Castle Hill Country Club (id 294, playable, 133 km, Ratchaburi): website is social only (www.facebook.com), not scraped
- Springfield Royal Country Club (id 71, playable, 134 km, Phetchaburi): shared image removed: same URL also used for Springfield Royal Countryclub A Course, Springfield Royal Country Club B course, Springfield Royal Country Club C course; not proven course-specific
- Palm Hills Golf Resort (id 70, playable, 135 km, Phetchaburi): official site yielded no verified landscape image >=600w
- Nichigo Resort & Country Club (id 73, playable, 141 km, Kanchanaburi): official site yielded no verified landscape image >=600w
- Bangna Navy Golf Course (id 84, playable, 144 km, Bangkok): official site yielded no verified landscape image >=600w
- Royal Hua Hin Golf Course (id 76, playable, 145 km, Prachuap Khiri Khan): worker error: ('Connection broken: IncompleteRead(462848 bytes read, 10200 more expected)', IncompleteRead(462848 bytes read, 10200 more expected))
- Rayong Green Valley (id 85, playable, 145 km, Rayong): shared image removed: same URL also used for Silky Oaks, St Andrews 2000; not proven course-specific
- Silky Oaks (id 86, playable, 146 km, Rayong): shared image removed: same URL also used for Rayong Green Valley, St Andrews 2000; not proven course-specific
- St Andrews 2000 (id 87, playable, 146 km, Rayong): shared image removed: same URL also used for Rayong Green Valley, Silky Oaks; not proven course-specific
- Forest Hills Country Club, Sir James Country Club (id 187, playable, 146 km, Saraburi): official site yielded no verified landscape image >=600w
- Thai Marine Golf Course Bangsaray (id 277, playable, 149 km, Chon Buri (Sattahip; listed as Bangsaray/Bang Saray)): no website in data
- Black Mountain Golf Club (id 77, playable, 150 km, Prachuap Khiri Khan): shared image removed: same URL also used for Black Mountain West Course; not proven course-specific
- 9 Hole Kwan Golf (id 88, playable, 151 km, Chon Buri): website is social only (www.facebook.com), not scraped
- Plutaluang Royal Thai Navy Golf Course (id 90, playable, 152 km, Chon Buri): official site yielded no verified landscape image >=600w
- Jompol Por Golf Course (id 198, playable, 152 km, Lopburi): no website in data
- Mountain Creek Golf Resort (id 81, playable, 154 km, Nakhon Ratchasima): official site yielded no verified landscape image >=600w
- Sim Golf Kanchanaburi (id 93, playable, 154 km, Kanchanaburi): website is social only (www.facebook.com), not scraped
- Khao Yai Golf Club (id 206, playable, 154 km, Nakhon Ratchasima): official site yielded no verified landscape image >=600w
- Life Privilege, Mission Hills (id 217, playable, 154 km, Nakhon Ratchasima): official site yielded no verified landscape image >=600w
- Royal Thai Fleet Golf Course A (id 256, playable, 154 km, Chonburi): website is social only (www.facebook.com), not scraped
- Royal Thai Fleet Golf Course B (id 257, playable, 154 km, Chonburi): website is social only (www.facebook.com), not scraped
- Royal Thai Fleet Golf Course C (id 258, playable, 154 km, Chonburi): website is social only (www.facebook.com), not scraped
- Majestic Creek Country Club (id 83, playable, 156 km, Prachuap Khiri Khan): official site yielded no verified landscape image >=600w
- Eastern Star Golf Course (id 96, playable, 158 km, Rayong): official site yielded no verified landscape image >=600w
- Palm Hills Golf Club and Residence (id 232, playable, 172 km, Phetchaburi): official site yielded no verified landscape image >=600w
- Blue Sapphire Golf and Resort (id 173, playable, 173 km, Kanchanaburi): website is social only (www.facebook.com), not scraped
- Springfield Royal Countryclub A Course (id 97, playable, 173 km, Phetchaburi (Cha-am district, Sampraya/Sam Phraya; marketed as Hua Hin & Cha-Am)): shared image removed: same URL also used for Springfield Royal Country Club, Springfield Royal Country Club B course, Springfield Royal Country Club C course; not proven course-specific
- The Imperial Lake View Hotel and Golf Club (id 98, playable, 173 km, Phetchaburi): official site yielded no verified landscape image >=600w
- Lakeview Golfcourse (id 99, playable, 174 km, Phetchaburi): official site yielded no verified landscape image >=600w
- Springfield Royal Country Club B course (id 100, playable, 175 km, Phetchaburi): shared image removed: same URL also used for Springfield Royal Country Club, Springfield Royal Countryclub A Course, Springfield Royal Country Club C course; not proven course-specific
- Springfield Royal Country Club C course (id 101, playable, 175 km, Phetchaburi): shared image removed: same URL also used for Springfield Royal Country Club, Springfield Royal Countryclub A Course, Springfield Royal Country Club B course; not proven course-specific
- Grand Prix Golf Club (id 102, playable, 177 km, Kanchanaburi): official site yielded no verified landscape image >=600w
- Pak Chong Country Club (id 230, playable, 180 km, Nakhon Ratchasima): website is social only (www.facebook.com), not scraped
- Narai Hill Golf and Country Club (id 228, playable, 183 km, Lopburi): website is social only (facebook.com), not scraped
- Black Mountain West Course (id 103, playable, 184 km, Prachuap Khiri Khan): shared image removed: same URL also used for Black Mountain Golf Club; not proven course-specific
- Milford Golf Club (Hua Hin Seoul Country Club) (id 223, playable, 197 km, Prachuap Khiri Khan): website is social only (www.facebook.com), not scraped
- Hua Hin Korea Golf Club (id 105, playable, 202 km, Prachuap Khiri Khan): website is social only (www.facebook.com), not scraped
- Thanarat Golf Club (id 279, playable, 204 km, Prachuap Khiri Khan): website is social only (www.facebook.com), not scraped
- Fort Thanarat Golf Course (id 106, playable, 208 km, Prachuap Khiri Khan): website is social only (www.facebook.com), not scraped
- Khuean Sinakharin Golf Course (id 108, playable, 224 km, Kanchanaburi): shared image removed: same URL also used for Sri Nakarin Dam Golf Course; not proven course-specific
- DPM Golf Course (id 109, playable, 227 km, Prachuap Khiri Khan): no website in data
- Korat Country Club Golf and Resort (id 210, playable, 244 km, Nakhon Ratchasima): shared image removed: same URL also used for Rooks Korat Country Club Golf and Resort; not proven course-specific
- Rooks Korat Country Club Golf and Resort (id 250, playable, 244 km, Nakhon Ratchasima): shared image removed: same URL also used for Korat Country Club Golf and Resort; not proven course-specific
- Crystal Lake Golf Club (id 183, playable, 246 km, Nakhon Ratchasima): website is social only (www.facebook.com), not scraped
- Chatrium Golf Resort Soi Dao Chanthaburi (id 178, playable, 253 km, Chanthaburi): shared image removed: same URL also used for Chatrium Golf Resort Soi Dao; not proven course-specific
- Chatrium Golf Resort Soi Dao (id 110, playable, 253 km, Chanthaburi): shared image removed: same URL also used for Chatrium Golf Resort Soi Dao Chanthaburi; not proven course-specific
- Suranaree Golf Course (id 273, playable, 266 km, Nakhon Ratchasima): website is social only (facebook.com), not scraped
- Jiraprawat Golf Course (id 197, playable, 278 km, Nakhon Sawan): no website in data
- Wing 5 Golf Club (id 112, playable, 295 km, Prachuap Khiri Khan): no website in data
- 9-Hole Golf Course (id 113, playable, 314 km, Kanchanaburi): shared image removed: same URL also used for Sirindhorn Dam Golf Course; not proven course-specific
- Triple Nut Par 3 Golf Course (id 115, playable, 364 km, Chaiyaphum): website is social only (m.facebook.com), not scraped
- Surin Army Golf Course (Fort Weerawatyothin) (id 274, playable, 421 km, Surin): no website in data
- Silver Star Golf Course (id 117, playable, 462 km, Phitsanulok): no website in data
- Dancoon Golf Club (id 184, playable, 480 km, Khon Kaen): website is social only (www.facebook.com), not scraped
- Ket Udomsak Golf Club (id 204, playable, 491 km, Chumphon): no website in data
- Siharatdechochai Golf Course (id 118, playable, 497 km, Khon Kaen): no website in data
- Phurua Jaidee Golf (id 119, playable, 526 km, Loei): no website in data
- Bodindecha Golf Club (id 175, playable, 557 km, Yasothon): website is social only (facebook.com), not scraped
- Gassan Legacy Golf Club (id 190, playable, 562 km, Lamphun): shared image removed: same URL also used for Gassan Khuntan Golf and Resort, Gassan Panorama Golf Club; not proven course-specific
- Kumlung-Ake Golf Course (id 214, playable, 563 km, Loei): no website in data
- Chiangmai Highlands Golf & Spa Resort (id 179, playable, 578 km, Chiang Mai): official site yielded no verified landscape image >=600w
- Sri Thani Golf Forest (id 123, playable, 597 km, ?): no website in data
- Mae Jo Golf Resort & Spa (id 221, playable, 600 km, Chiang Mai): shared image removed: same URL also used for Mae Jo Golf Club and Resort; not proven course-specific
- Royal Creek Golf Club and Resort (id 252, playable, 610 km, Udon Thani): no website in data
- Nong Samrong Golf Course (id 125, playable, 611 km, Udon Thani): website is social only (facebook.com), not scraped
- Wiang Kho Sai Golf Course Phrae (id 126, playable, 611 km, Phrae): no website in data
- Baan Suan Golf Course (id 127, playable, 619 km, Ubon Ratchathani): final verification failed: HTTP None (HTTPSConnectionPool(host='baansuankhunta.com', port=443): Max retries exceeded with url: /img/e45b3135b217c2a5.webp (Caused by ProxyError('Unable to connect to )
- Rattanarangsan Camp Golf Course (id 128, playable, 625 km, Ranong): no website in data
- Suppasit Prasong Golf Course (id 129, playable, 628 km, Ubon Ratchathani): no website in data
- Aquella Golf & Country Club (id 164, playable, 648 km, Phang Nga): official site yielded no verified landscape image >=600w
- Pakasai Country Club (id 231, playable, 650 km, Krabi): no website in data
- Victory Park Golf and Country Club (id 131, playable, 655 km, Nong Khai): official site yielded no verified landscape image >=600w
- Blue Canyon Country Club Canyon Course (id 171, playable, 663 km, Phuket): official site yielded no verified landscape image >=600w
- Blue Canyon Country Club Lakes Course (id 172, playable, 665 km, Phuket): official site yielded no verified landscape image >=600w
- Mae Moh Golf Course (id 132, playable, 666 km, Lampang): website is social only (facebook.com), not scraped
- Nong Khai Golf Course (id 133, playable, 669 km, Nong Khai): no website in data
- Happy Life Golf Center (id 134, playable, 670 km, Lampang): no website in data
- Gassan Khuntan Golf and Resort (id 189, playable, 692 km, Lamphun): shared image removed: same URL also used for Gassan Legacy Golf Club, Gassan Panorama Golf Club; not proven course-specific
- Santiburi Country Club Chiang Rai (id 261, playable, 698 km, Chiang Rai): official site yielded no verified landscape image >=600w
- Sirindhorn Dam Golf Course (id 136, playable, 699 km, Ubon Ratchathani): shared image removed: same URL also used for 9-Hole Golf Course; not proven course-specific
- Gold Canyon Country Club (id 137, playable, 708 km, Lamphun): shared image removed: same URL also used for Artitaya Country Club (Bangkok Royal Country Club); not proven course-specific
- Chiang Mai Inthanon Golf Resort (id 138, playable, 722 km, Chiang Mai): no website in data
- Hariphunchai Golf Club (id 139, playable, 722 km, ?): no website in data
- Nan Golf Course / Airforce (id 140, playable, 726 km, Nan): no website in data
- Sand Creek Golf Course (id 260, playable, 729 km, Chiang Mai): website is social only (facebook.com), not scraped
- Gassan Panorama Golf Club (id 191, playable, 730 km, Lamphun): shared image removed: same URL also used for Gassan Legacy Golf Club, Gassan Khuntan Golf and Resort; not proven course-specific
- Alpine Golf and Sports Club (id 163, playable, 734 km, Chiang Mai): no website in data
- Hang Dong Golf Club, Chiangmai (id 143, playable, 746 km, Chiang Mai): no website in data
- Mae Jo Golf Club and Resort (id 220, playable, 752 km, Chiang Mai): shared image removed: same URL also used for Mae Jo Golf Resort & Spa; not proven course-specific
- Star Dome Golf Club (Wing 41) (id 145, playable, 755 km, Chiang Mai): no website in data
- Lanna Golf Course (id 146, playable, 761 km, Chiang Mai): no website in data
- Kwan Phayao Golf Course (id 149, playable, 786 km, Phayao): no website in data
- Phutthalung Golf Club (id 240, playable, 855 km, Phatthalung): no website in data
- Happy City Golf Resort (id 193, playable, 859 km, Chiang Rai): official site yielded no verified landscape image >=600w
- Mae Kok Golf Course, Mueang Chiang Rai (id 158, playable, 889 km, Chiang Rai): website is social only (www.facebook.com), not scraped
- Hat Yai Resort and Golf Club (id 194, playable, 943 km, Songkhla): no website in data
- Southern Hills Golf and Country Club (id 267, playable, 948 km, Songkhla): official site yielded no verified landscape image >=600w
- Artitaya Country Club (Bangkok Royal Country Club) (id 165, playable, ? km, Nakhon Nayok): shared image removed: same URL also used for Gold Canyon Country Club; not proven course-specific
- Blue Star Golf Course (id 174, playable, ? km, Kanchanaburi): no website in data
- Chaophraya Dam Golf Course (id 177, playable, ? km, Chai Nat (Sapphaya / Sanphaya district, Tambon Taluk/Bang Luang, within Chao Phraya Dam grounds)): no website in data
- Tongthai Banrai Golf Course (id 285, playable, ? km, Songkhla): website is social only (www.facebook.com), not scraped
- Tungsong Golf Course (id 286, playable, ? km, Nakhon Si Thammarat): no website in data
- Koh Hong Golf Club (id 209, playable, ? km, Songkhla): no website in data
- Mida Golf Club (The Lion Hills Golf and Country Club) (id 222, playable, ? km, Kanchanaburi): no website in data
- Parichat International Golf Links (id 235, playable, ? km, Chonburi): official site yielded no verified landscape image >=600w
- Praphasi Golf Club (id 241, playable, ? km, Sakon Nakhon): no website in data
- Prime City Golf Club (id 243, playable, ? km, ?): no website in data
- Recruit Training Center Golf Course (id 246, playable, ? km, Chon Buri): no website in data
- Salaya Naval Golf Course (id 259, playable, ? km, Nakhon Pathom): no website in data
- The Royal Bangkok Sports Club (id 2, not playable, 8 km, Bangkok): official site yielded no verified landscape image >=600w
- Royal Dusit Golf Club (id 253, not playable, 12 km, Bangkok): no website in data
- Navatanee Golf Course (id 6, not playable, 19 km, Bangkok): official site yielded no verified landscape image >=600w
- Rajpruek Club (id 14, not playable, 23 km, Bangkok): official site yielded no verified landscape image >=600w
- Robinswood Golf Club (id 248, not playable, 49 km, Pathum Thani): official site yielded no verified landscape image >=600w
- Stone Hill Golf Club (id 269, not playable, 52 km, Pathum Thani): official site yielded no verified landscape image >=600w
- NCR Golf and Resort (id 227, not playable, 87 km, Nakhon Pathom): website is social only (www.facebook.com), not scraped
- Burapha Golf Club (id 35, not playable, 90 km, Chon Buri): official site yielded no verified landscape image >=600w
- Sriracha International Golf Club (id 61, not playable, 107 km, Chonburi): no website in data
- Chonbury Century Country Club (id 69, not playable, 120 km, Chon Buri (Ban Bueng, Khlong Kiu) - now Pattavia Century Golf Club, renamed/upgraded 2014, originally Chonburi (not Chonbury) Century): official site yielded no verified landscape image >=600w
- Great Lake Golf and Country Club (id 192, not playable, 135 km, Rayong): no website in data
- King Naga Golf Club (id 78, not playable, 138 km, Rayong): website is social only (www.facebook.com), not scraped
- Mae Klong Dam Golf Course (id 79, not playable, 138 km, Kanchanaburi): no website in data
- Emerald Golf Club (id 92, not playable, 153 km, Rayong): official site yielded no verified landscape image >=600w
- ACDC Golf Course (id 161, not playable, 156 km, Chon Buri (Sattahip District)): no website in data
- Chao Phraya Golf Course (id 107, not playable, 214 km, Chai Nat): no website in data
- Sri Nakarin Dam Golf Course (id 268, not playable, 219 km, Kanchanaburi): shared image removed: same URL also used for Khuean Sinakharin Golf Course; not proven course-specific
- Iyara Golf Course (id 196, not playable, 246 km, Uthai Thani): no website in data
- Tiger Wing Golf Club (id 284, not playable, 262 km, Nakhon Ratchasima): website is social only (www.facebook.com), not scraped
- Suer Park Golf Club (id 111, not playable, 274 km, Nakhon Ratchasima): website is social only (www.facebook.com), not scraped
- OZone (id 114, not playable, 359 km, Chaiyaphum): no website in data
- Dongpukurd Golf Course (id 116, not playable, 441 km, Phitsanulok): no website in data
- Roi Et Golf Club (id 249, not playable, 523 km, Roi Et): no website in data
- Wing 21 Golf Club (id 292, not playable, 613 km, Ubon Ratchathani): no website in data
- สนามส่งเสริมกีฬากอล์ฟ กองบิน 21 (id 130, not playable, 628 km, Ubon Ratchathani): no website in data
- Phuket Country Club (id 239, not playable, 689 km, Phuket): official site yielded no verified landscape image >=600w
- Mukdahan Golf Course (id 135, not playable, 695 km, Mukdahan): website is social only (facebook.com), not scraped
- Phu Kradae Golf Course (Nakhon Phanom University Course) (id 238, not playable, 756 km, Nakhon Phanom): website is social only (www.facebook.com), not scraped
- Friendship Meadows Country Club (id 188, not playable, ? km, Nakhon Ratchasima): no website in data
- Jungle Golf Club (id 199, not playable, ? km, Nakhon Ratchasima): no website in data
- Thai Muang Beach Golf (id 278, not playable, ? km, Phang Nga (Thai Mueang Beach)): official site yielded no verified landscape image >=600w

## Caveats for integration

- Official-website images are hotlinks to the owner server. They can move, block hotlinking later, or be replaced by the owner. Rights stay with the owner; display the credit. Commons/Wikipedia images carry their stated free licence and credit.
- An official homepage hero/og image is treated as course-specific because the course itself publishes it as its lead image; it was not visually inspected hole-by-hole. Shared group images were removed by the duplicate guard.
- Facebook-only and no-website courses could only be sourced from Commons/Wikipedia under the allowed sources, which is why most of those are null.
