# KickAz: davam faylı (yeni Claude söhbəti üçün)

Bu faylı oxuyan Claude: istifadəçi layihə zipini və bu faylı yüklədi və "davam elə" dedi. Əvvəlcə bu faylın hamısını oxu, sonra zipin içindəki kodu yoxla, sonra "5. Növbəti addımlar" bölməsindən davam et. Lazımsız sual vermə, texniki qərarları özün ver.

## 1. Əsas məqsəd

KickAz: Azərbaycan bazarı üçün premium futbol LiveScore platforması (Sofascore/Flashscore səviyyəsində təcrübə, özünəməxsus dizayn). Məlumat mənbəyi API-Football (v3). İstifadəçi proqramçı deyil, əsas cihazı iPhone-dur.

Prioritetlər (sıra ilə): 1) möhtəşəm dizayn, 2) sürət, 3) düzgün canlı nəticələr, 4) az API sorğusu, 5) mobil təcrübə, 6) PWA və bildirişlər, 7) asan idarəetmə.

## 2. İstifadəçi ilə iş qaydaları (vacib)

- Cavab dili: Azərbaycan dili, sadə və qısa. İstifadəçi telefondadır.
- **Zip atma.** Kodu birbaşa söhbətdə, hər fayl ayrıca kod blokunda və üstündə dəqiq yolu ilə yaz. İstifadəçi GitHub saytında "Add file → Create new file" ilə əl ilə yapışdırır.
- Fayl sayını lazımsız artırma, istifadəçi "ayrı-ayrı fayllar yorur" dedi. Köhnə faylı dəyişirsə, hansı sətri nə ilə əvəz edəcəyini dəqiq göstər.
- Lazımsız təsdiq istəmə. Real xətanı görmədən "işləyir" demə. Yoxlamadığını açıq de.
- Saxta məlumat, işləməyən düymə, boş səhifə buraxma. API-də olmayan məlumatı göstərmə.
- Pullu xidməti əvvəlcədən qeyd et, pulsuz alternativi göstər. iPhone-dan mümkün olmayan işi mümkün kimi təqdim etmə (Node.js quraşdırmaq və lokal test üçün kompüter lazımdır).

## 3. Dizayn sistemi (dəyişmə)

- Rənglər: qara `#090909`, səth `#111111`, qalxmış `#191919`, xətt `#262626`, qırmızı `#E50925`, ağ `#FFFFFF`, mətn `#F2F2F2`, solğun `#8E8E93`.
- Şriftlər: Barlow Condensed (başlıq, hesab), Manrope (mətn).
- Əsas motiv: futbol meydançası xətləri. Canlı kartların arxasında incə qırmızı mərkəz dairəsi və orta xətt. Canlı göstərici pulsasiya edir. Qol olanda hesab böyüyüb qırmızılaşır.
- Alt menyu: Ana səhifə, Canlı, Oyunlar, Favoritlər, Liqalar. Mobil birinci, desktop ikinci (2 sütun).
- Animasiyalar yüngül olmalıdır, `prefers-reduced-motion` nəzərə alınır. Boş vəziyyətdə istifadəçiyə nə edəcəyini yaz.
- Dizaynı generic şablon görünüşünə salma. Dizayn nümunəsi artifact-ı: https://claude.ai/artifact/EY7UhJ6CUw6btYKyijXs9v

## 4. Texniki qərarlar və indiki vəziyyət

Texnologiya: Node.js 18+, Express, vanilla HTML/CSS/JS (framework yoxdur). API açarı yalnız serverdə (`.env` və ya hosting Variables).

**API planı: PULSUZ.** Gündə 100 sorğu, dəqiqədə 10, limit 00:00 UTC-də sıfırlanır, loqolar limitə daxil deyil (rəsmi mənbələrdən yoxlanıb). Pulsuz plan real canlı rejim vermir. Canlı siyahı 20 dəqiqədə bir yenilənir, hər səhifədə "son yenilənmə" vaxtı göstərilir. Plan dəyişəndə yalnız `.env`-də `API_PLAN=pro` yazılır.

Backend (hazırdır, `server/`):
- `config.js`: plan limitləri və cache müddətləri. Canlı 20 dəq, bugünkü siyahı 30 dəq, gələcək 6 saat, keçmiş 12 saat, bitmiş matç 30 gün.
- `cache/store.js`: yaddaş cache və hər dəqiqə diskə snapshot (Redis yoxdur).
- `services/apiFootball.js`: eyni sorğuları birləşdirir, limit qoruması (12 sorğu ehtiyat), xəta olsa köhnə etibarlı məlumat qaytarır.
- `services/usage.js`: gündəlik istifadə, qalan limit, cache faizi, xətalar.
- `routes/api.js`: `/api/live`, `/api/fixtures?date=`, `/api/fixture/:id` (hadisələr, statistika, heyət tək sorğuda), `/api/standings?league=&season=`, `/api/admin/usage` (başlıq: `x-admin-token`).
- `index.js`: Helmet, compression, rate limit, statik fayllar.

Frontend (ana səhifə hazırdır, `public/`): `index.html`, `css/app.css`, `js/app.js`. Tarix zolağı, canlı kartlar, liqa qrupları, favoritlər (LocalStorage `kickaz:fav`), liqa seçimi, offline fallback (`kickaz:last:*`), skeleton, "son yenilənmə" yazısı.

## 5. Növbəti addımlar (bu sıra ilə)

0. **Əvvəl yoxla:** istifadəçi sayt açılmır problemini yaşadı. Səbəb: public qovluğu `server/public/` içinə düşmüşdü, server isə `server/index.js`-də `path.join(__dirname, '../public')` axtarırdı. Düzəliş: həmin sətri `path.join(__dirname, 'public')` etmək. Zipdə bunun düzəlib-düzəlmədiyini yoxla. Düzəlməyibsə, əvvəlcə bunu istifadəçiyə söylə. Hosting platforması bəlli deyil, soruş. İstifadəçidən real xəta mətnini istə.
1. **Real testin nəticələrini al.** Kod heç vaxt işə salınmayıb (Claude-un mühitində internet yox idi). API açarı ilə işləmədiyi təsdiqlənməyib. Pulsuz planın cari mövsüm məlumatına çıxışı təsdiqlənməyib. Azərbaycan Premyer Liqasının nömrəsi (`419`) yoxlanmayıb. `public/js/app.js`-də `PRIORITY` və `LEAGUES` sətirləri bunu istifadə edir.
2. **Matç səhifəsi** (`public/match.html`, `js/match.js`): hesab, komandalar, hadisə timeline, kartlar, əvəzetmələr, statistika qrafikləri (topa sahiblik, zərbələr, künc, faul, ofsayd), heyət, ehtiyat, hakim, stadion. Yalnız API-də olanı göstər. Oyun sətirinə basanda açılsın.
3. **Turnir cədvəli və liqa səhifəsi** (`/api/standings`), komanda səhifəsi (əlavə route lazımdır, limiti xərcləməsin).
4. **Favorit komandalar və liqalar** (indi yalnız oyun favoritləri var), ana səhifədə "Favoritlər" bölməsi.
5. **Admin paneli** (`public/admin.html`): `/api/admin/usage` məlumatını göstərsin (istifadə, qalan limit, cache faizi, son sorğular, xətalar).
6. **PWA:** `manifest.json`, icons, `sw.js` (service worker), offline səhifə, Android install təklifi, iOS təlimat ekranı, ilk giriş qarşılama ekranı, yadda saxla və təkrar göstərmə.
7. **Push bildirişlər:** VAPID, `web-push` paketi, abunəlik saxlanması (`data/subscriptions.json`), təkrar bildirişin qarşısı. Pulsuz planda qol bildirişi mümkün deyil (20 dəq gecikmə). Yalnız "oyun başlayır" və "oyun bitdi" qur, bunu istifadəçiyə açıq de. iOS: 16.4+ və yalnız ana ekrana əlavə olunmuş PWA.
8. **Test və optimallaşdırma:** Lighthouse, əlçatanlıq, bütün düymələr, səhifə keçidləri.
9. **Hosting və `tutorial.txt`** (layihənin kökündə, Azərbaycan dilində): hosting müqayisəsi (Render pulsuz plan 15 dəq sonra yuxuya gedir, push üçün uyğun deyil. Railway/Fly.io təxminən 5 dollar/ay, Oracle Always Free pulsuz amma çətin), domain, SSL, API açarı, `.env`, VAPID açarlarının yaradılması, iPhone və Android təlimatı, kompüter tələb olunan mərhələlər ayrıca qeyd olunmalıdır, xətaların həlli.

## 6. Təhlükəsizlik qaydaları

API açarı, `ADMIN_TOKEN`, VAPID private key heç vaxt koda yazılmır. `.env` GitHub-a yüklənmir, yalnız `.env.example`. Hostingdə Variables bölməsindən verilir.

## 7. Yeni söhbətdə başlamaq üçün

İstifadəçi zipi yükləyib "davam elə" yazacaq. Sən: bu faylı oxu, zipin quruluşunu yoxla (`package.json`, `server/`, `public/`), 5-ci bölmənin 0-cı bəndindəki problemi yoxla, sonra növbəti addıma keç. Hər mesajda kodu birbaşa, fayl yolları ilə ver.
