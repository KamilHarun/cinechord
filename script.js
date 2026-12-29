/* ============================================================
   CineChord Index - Main JavaScript
   Version: 6.5 - açılış ekranı (CineChord) + diaqonal pərdə keçidi,
                  Version: 6.4 - EN / AZ / RU dil dəstəyi,
                  Poster slider admin paneldəki Home Slides-dan oxuyur,
                  hərəkətli header loqosu,
                  hərf-hərf animasiyalı slayd başlığı (Jost, incə)
   ============================================================ */

const SHOWREEL_VIDEO_URL = "https://res.cloudinary.com/dwybvusv6/video/upload/f_auto,q_auto,vc_auto/CineChord_Showreel_1_1_o3bvnx";

window.CONFIG = {
    videos: [
        SHOWREEL_VIDEO_URL,
        'videos/ABB-TamGenc-Card.mp4',
        'videos/Bakcell-099.mp4',
        'videos/Yaz-furseti-kampaniyasi.mp4',
        'videos/Yeni-dovr.mp4'
    ],
    titles: ['SHOWREEL', 'ABB TAM GENC', 'BAKCELL 099', 'ABB YAZ FÜRSƏTİ', 'BAKCELL YENİ DÖVR']
};
window.currentIndex = 0;

// Global translations object
window.translations = null;
window.currentLang = 'en';

// Posterə klik edəndə video modalı açır
window.openMainVideo = function() {
    const previewContainer = document.getElementById('previewContainer');
    const previewVideo = document.getElementById('previewVideo');
    const videoLoading = document.querySelector('.video-loading');
    const previewTitle = document.getElementById('previewTitle');

    if (previewContainer && previewVideo) {
        if (videoLoading) videoLoading.style.display = 'block';

        previewVideo.src = window.CONFIG.videos[window.currentIndex];
        if (previewTitle) previewTitle.textContent = window.CONFIG.titles[window.currentIndex];

        previewContainer.classList.remove('is-paused');
        previewContainer.classList.add('active');
        document.body.style.overflow = 'hidden';

        const playPromise = previewVideo.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                if (videoLoading) videoLoading.style.display = 'none';
            }).catch(() => {
                if (videoLoading) videoLoading.style.display = 'none';
            });
        }
    }
};

window.__ccErrs = [];
window.addEventListener('error', e => { window.__ccErrs.push(e.message); });
(function() {
    'use strict';

    /* ============================================================
       1. CONFIGURATION & CONSTANTS
       ============================================================ */

    const CONFIG = {
        PAGE_LOAD_DELAY: 100,
        NAVIGATION_DELAY: 600,
        FALLBACK_DELAY: 1600,
        RESIZE_DEBOUNCE: 250,
        INACTIVITY_DELAY: 3000 // 3 saniyə
    };

    const SUPPORTED_LANGS = ['en', 'az', 'ru'];

    const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ============================================================
       2. DOM ELEMENT REFERENCES
       ============================================================ */

    const elements = {
        pageTransition: document.querySelector('.page-transition'),
        loadingScreen: document.querySelector('.loading-screen'),
        loaderContent: document.querySelector('.loader-content'),
        loaderFill: document.querySelector('.loader-bar-fill'),
        loaderText: document.querySelector('.loader-percentage'),
        loaderLogo: document.querySelector('.loader-logo'),
        loaderAuthor: document.querySelector('.loader-author'),
        centerLogo: document.querySelector('.center-logo'),
        videoContainer: document.getElementById('videoContainer'),
        previewContainer: document.getElementById('previewContainer'),
        previewVideo: document.getElementById('previewVideo'),
        closePreview: document.getElementById('closePreview'),
        modalPlayContainer: document.getElementById('modalPlayBtnContainer'),
        playPauseBtn: document.getElementById('playPauseBtn'),
        playIcon: document.getElementById('playIcon'),
        pauseIcon: document.getElementById('pauseIcon'),
        rewindBtn: document.getElementById('rewindBtn'),
        forwardBtn: document.getElementById('forwardBtn'),
        progressSlider: document.getElementById('progressSlider'),
        progressPlayed: document.getElementById('progressPlayed'),
        currentTimeEl: document.getElementById('currentTime'),
        durationTimeEl: document.getElementById('durationTime'),
        volumeSlider: document.getElementById('volumeSlider'),
        fullscreenBtn: document.getElementById('fullscreenBtn')
    };

    // UI_ELEMENTS - loader bitəndə aşağıdan yuxarı çıxan elementlər
    const UI_ELEMENTS = [
        ".center-logo",
        ".right-floating-nav",
        ".bottom-right-socials",
        ".lang-selector"
    ];

    /* ============================================================
       3. STATE VARIABLES
       ============================================================ */

    let activityTimeout = null;

    /* ============================================================
       4. UTILITY FUNCTIONS
       ============================================================ */

    function formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    /* ============================================================
       5. TRANSLATION SYSTEM (EN / AZ / RU)
       ============================================================ */

    // Həm fallback, həm də home.json-da çatışmayan açarları doldurmaq üçün
    const DEFAULT_TRANSLATIONS = {
        en: {
            menu: "MENU",
            close: "CLOSE",
            home: "HOME",
            work: "WORK",
            service: "SERVICE",
            archive: "ARCHIVE",
            backstage: "BACKSTAGE",
            about: "ABOUT",
            contact: "CONTACT",
            designed_by: "Designed By Harunov",
            previous: "previous",
            next: "next",
            previous_aria: "Previous poster",
            next_aria: "Next poster",
            play_video: "Play video",
            scroll: "scroll",
            language: "Language",
            page_title: "Cine Chord - Home",
            page_description: "Cine Chord - Portfolio of Director Rauf Gurbanaliyev. Explore works, services, and creative visual experiences."
        },
        az: {
            menu: "MENYU",
            close: "BAĞLA",
            home: "ANA SƏHİFƏ",
            work: "İŞLƏR",
            service: "XİDMƏTLƏR",
            archive: "ARXİV",
            backstage: "KULİS",
            about: "HAQQIMIZDA",
            contact: "ƏLAQƏ",
            designed_by: "Dizayn: Harunov",
            previous: "əvvəlki",
            next: "növbəti",
            previous_aria: "Əvvəlki poster",
            next_aria: "Növbəti poster",
            play_video: "Videonu oynat",
            scroll: "aşağı sürüşdür",
            language: "Dil",
            page_title: "Cine Chord - Ana səhifə",
            page_description: "Cine Chord - Rejissor Rauf Qurbanəliyevin portfoliosu. İşlərimizi, xidmətlərimizi və yaradıcı vizual təcrübələri kəşf edin."
        },
        ru: {
            menu: "МЕНЮ",
            close: "ЗАКРЫТЬ",
            home: "ГЛАВНАЯ",
            work: "РАБОТЫ",
            service: "УСЛУГИ",
            archive: "АРХИВ",
            backstage: "ЗАКУЛИСЬЕ",
            about: "О НАС",
            contact: "КОНТАКТЫ",
            designed_by: "Дизайн: Harunov",
            previous: "назад",
            next: "далее",
            previous_aria: "Предыдущий постер",
            next_aria: "Следующий постер",
            play_video: "Воспроизвести видео",
            scroll: "листайте",
            language: "Язык",
            page_title: "Cine Chord - Главная",
            page_description: "Cine Chord - портфолио режиссёра Рауфа Гурбанальева. Знакомьтесь с работами, услугами и креативными визуальными проектами."
        }
    };

    function mergeDefaults(loaded) {
        Object.keys(DEFAULT_TRANSLATIONS).forEach(lang => {
            if (!loaded[lang]) loaded[lang] = {};
            Object.keys(DEFAULT_TRANSLATIONS[lang]).forEach(key => {
                if (!(key in loaded[lang])) loaded[lang][key] = DEFAULT_TRANSLATIONS[lang][key];
            });
        });
        return loaded;
    }

    async function loadTranslations() {
        try {
            const response = await fetch('lang/home.json');
            if (!response.ok) throw new Error('Translation file not found');
            window.translations = mergeDefaults(await response.json());
            console.log('Translations loaded:', window.translations);
            return window.translations;
        } catch (error) {
            console.error('Error loading translations:', error);
            window.translations = mergeDefaults({});
            return window.translations;
        }
    }

    // Cari dildə açarın tərcüməsini qaytarır (yoxdursa fallback)
    function tr(key, fallback) {
        const t = window.translations && window.translations[window.currentLang];
        return (t && t[key]) || fallback;
    }

    function applyTranslations(lang) {
        if (!window.translations || !window.translations[lang]) {
            console.warn('Translations not available for:', lang);
            return;
        }

        const t = window.translations[lang];
        window.currentLang = lang;

        // Tam ekran menyu linkləri ([data-key] ilə)
        document.querySelectorAll('.fm-link[data-key]').forEach(link => {
            const key = link.getAttribute('data-key');
            if (!key || !t[key]) return;
            const txt = link.querySelector('.fm-text');
            if (txt) {
                txt.textContent = t[key];
                txt.setAttribute('data-text', t[key]);
            }
            link.setAttribute('aria-label', t[key]);
        });

        // .fm-link olmayan digər [data-key] elementləri (məs. hamburger MENU yazısı)
        document.querySelectorAll('[data-key]:not(.fm-link)').forEach(el => {
            const key = el.getAttribute('data-key');
            if (t[key]) el.textContent = t[key];
        });

        const loaderAuthorSpan = document.querySelector('.loader-author span');
        if (loaderAuthorSpan) {
            loaderAuthorSpan.textContent = t.designed_by;
        }

        // Başlıq və meta description
        if (t.page_title) document.title = t.page_title;
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc && t.page_description) metaDesc.setAttribute('content', t.page_description);

        // Dil seçicisi aria
        const globeBtn = document.getElementById('langGlobeBtn');
        if (globeBtn && t.language) globeBtn.setAttribute('aria-label', t.language);

        // Poster slayderindəki düymələr
        const prevBtn = document.querySelector('.hp-side.prev');
        const nextBtn = document.querySelector('.hp-side.next');
        const scrollEl = document.querySelector('.hp-scroll span');
        if (scrollEl && t.scroll) scrollEl.textContent = t.scroll;
        if (prevBtn) { prevBtn.textContent = t.previous; prevBtn.setAttribute('aria-label', t.previous_aria); }
        if (nextBtn) { nextBtn.textContent = t.next; nextBtn.setAttribute('aria-label', t.next_aria); }
        const track = document.querySelector('.hp-track');
        if (track && t.play_video) track.setAttribute('aria-label', t.play_video);

        if (typeof mobileMenu !== 'undefined' && mobileMenu) mobileMenu.setAttribute('aria-label', t.menu);

        // body class + html lang
        document.body.classList.remove('lang-en', 'lang-az', 'lang-ru');
        document.body.classList.add('lang-' + lang);
        document.documentElement.setAttribute('lang', lang);

        document.dispatchEvent(new CustomEvent('translationsApplied'));
        console.log('Translations applied for:', lang);
    }

    /* ============================================================
       6. PAGE TRANSITION SYSTEM
       ============================================================ */

    function initPageTransition() {
        if (!elements.pageTransition) return;

        setTimeout(() => {
            elements.pageTransition.classList.add('page-loaded');
        }, CONFIG.PAGE_LOAD_DELAY);
    }

    function navigateWithTransition(href) {
        if (!href) return;

        if (href.startsWith('mailto') || href.startsWith('tel')) {
            window.location.href = href;
            return;
        }

        if (elements.pageTransition) {
            elements.pageTransition.classList.remove('page-loaded');
        }

        document.querySelectorAll('video').forEach(v => v.pause());

        setTimeout(() => {
            window.location.href = href;
        }, CONFIG.NAVIGATION_DELAY);

        setTimeout(() => {
            if (!document.hidden) {
                window.location.href = href;
            }
        }, CONFIG.FALLBACK_DELAY);
    }

    /* ============================================================
       7. HEADER LOGO - hərəkətli video, video bitəndən sonra yenidən oynayır
       ------------------------------------------------------------
       - Loader bitəndə ("cinechord:reveal") ilk dəfə oynayır
       - Sonra hər LOGO_INTERVAL ms-dən bir başdan başlayır
       - Video yüklənməsə, köhnə PNG loqoya qayıdır (photos/CineChord.png)
       ============================================================ */

    const LOGO_INTERVAL = 12000; // video bitəndən sonra neçə ms gözləsin (12000 = 12 san)

    function initHeaderLogo() {
        const v = document.querySelector('.center-logo .logo-video');
        if (!v) return;

        let timer = null;

        // Fayl tapılmasa / format dəstəklənməsə PNG-yə qayıt
        const fallbackToImage = () => {
            if (!v.parentNode) return;
            clearInterval(timer);
            const img = document.createElement('img');
            img.className = 'logo-img';
            img.src = 'photos/CineChord.png';
            img.alt = 'Cine Chord Logo';
            v.replaceWith(img);
        };
        const src = v.querySelector('source');
        if (src) src.addEventListener('error', fallbackToImage);
        v.addEventListener('error', fallbackToImage);

        const replay = () => {
            if (document.hidden) { clearTimeout(timer); timer = setTimeout(replay, 2000); return; }
            try { v.currentTime = 0; } catch (e) {}
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
        };

        let started = false;
        const start = () => {
            if (started) return;
            started = true;
            replay();
            // video bitəndən sonra LOGO_INTERVAL qədər gözləyib yenidən oynat
            if (!REDUCE_MOTION) {
                v.addEventListener('ended', () => {
                    clearTimeout(timer);
                    timer = setTimeout(replay, LOGO_INTERVAL);
                });
            }
        };

        // loader bitəndə başlasın; gəlməsə ehtiyat vaxtı
        window.addEventListener('cinechord:reveal', start);
        setTimeout(start, 9000);
    }

    /* ============================================================
       8. GLOBE LANGUAGE SELECTOR (EN / AZ / RU)
       ============================================================ */

    function initLanguageSelector() {
        const langSelector = document.getElementById('langSelector');
        const langGlobeBtn = document.getElementById('langGlobeBtn');
        const langOptions = document.querySelectorAll('.lang-option');
        const currentLangText = document.getElementById('currentLangText');

        if (!langSelector || !langGlobeBtn) return;

        let savedLang = localStorage.getItem('selectedLang') || 'en';
        if (!SUPPORTED_LANGS.includes(savedLang)) savedLang = 'en';
        window.currentLang = savedLang;

        applyTranslations(savedLang);

        langOptions.forEach(option => {
            if (option.dataset.lang === savedLang) {
                option.classList.add('active');
                if (currentLangText) {
                    currentLangText.textContent = savedLang.toUpperCase();
                }
            } else {
                option.classList.remove('active');
            }
        });

        langGlobeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            langSelector.classList.toggle('active');
        });

        langOptions.forEach(option => {
            option.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                const lang = option.dataset.lang;

                if (option.classList.contains('active')) {
                    langSelector.classList.remove('active');
                    return;
                }

                langOptions.forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');

                if (currentLangText) {
                    currentLangText.textContent = lang.toUpperCase();
                }

                localStorage.setItem('selectedLang', lang);

                applyTranslations(lang);

                setTimeout(() => {
                    langSelector.classList.remove('active');
                }, 200);

                document.dispatchEvent(new CustomEvent('languageChanged', {
                    detail: { language: lang }
                }));

                console.log('Language changed to:', lang);
            });
        });

        document.addEventListener('click', (e) => {
            if (!langSelector.contains(e.target)) {
                langSelector.classList.remove('active');
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && langSelector.classList.contains('active')) {
                langSelector.classList.remove('active');
            }
        });
    }

    /* ============================================================
       9. GSAP ANIMATIONS
       ============================================================ */

    function initGSAP() {
        if (typeof gsap === 'undefined') return;

        gsap.set(".hero-section", { autoAlpha: 1 });

        gsap.set(UI_ELEMENTS, {
            y: 50,
            autoAlpha: 0
        });
    }


    /* ============================================================
       LOADING SCREEN: atomlardan yığılan yükləmə xətti
       - fon: solğun, yavaş axan atom sahəsi
       - yükləmə: atomlar ekranın hər yerindən axıb logonun altında xətt düzür,
         faiz artdıqca xətt soldan sağa tamamlanır
       - bitəndə atomlar yumşaq dağılır (pərdə qalxarkən)
       ============================================================ */
    function initLoaderAtoms() {
        const scr = elements.loadingScreen;
        if (!scr || scr.querySelector('canvas.ld-atoms')) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const cv = document.createElement('canvas');
        cv.className = 'ld-atoms';
        cv.setAttribute('aria-hidden', 'true');
        cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;display:block;z-index:0;';
        scr.insertBefore(cv, scr.firstChild);
        const cx = cv.getContext('2d');
        const LOW = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || Math.min(window.innerWidth, window.innerHeight) < 600;
        const dpr = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
        const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
        let W = 0, H = 0, bar = { x: 0, y: 0, w: 200 };
        let bg = [], line = [], last = performance.now(), t = 0, endT = -1, born = performance.now();

        const fit = () => {
            W = scr.clientWidth || window.innerWidth; H = scr.clientHeight || window.innerHeight;
            cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
            cx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const b = (document.querySelector('.loader-bar-bg') || document.body).getBoundingClientRect();
            bar = { x: b.left, y: b.top + b.height / 2, w: Math.max(120, b.width) };
            const nb = LOW ? 40 : 80;
            bg = Array.from({ length: nb }, () => {
                const a = rnd(0, TAU), sp = rnd(2, 9);
                return { x: rnd(0, W), y: rnd(0, H), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(0.5, 1.3), or: Math.random() < 0.12 };
            });
            const nl = LOW ? 36 : 64;
            line = Array.from({ length: nl }, (_, i) => {
                const u = i / (nl - 1);
                const ang = rnd(0, TAU), dist = rnd(0.18, 0.5) * Math.min(W, H) + 60;
                return {
                    u, sx: bar.x + bar.w / 2 + Math.cos(ang) * dist * 1.6, sy: bar.y + Math.sin(ang) * dist,
                    s: 0, ph: rnd(0, TAU), wb: rnd(10, 26), r: i % 4 === 0 ? 1.9 : 1.2, or: i % 9 === 4,
                    vx: 0, vy: 0, x: 0, y: 0, init: false
                };
            });
        };
        fit();
        window.addEventListener('resize', fit);

        const progress = () => {
            const f = elements.loaderFill;
            const v = f ? parseFloat(f.style.width) : 0;
            return isNaN(v) ? 0 : Math.max(0, Math.min(1, v / 100));
        };

        function tick(now) {
            if (scr.style.display === 'none' || !document.body.contains(scr)) { cv.remove(); window.removeEventListener('resize', fit); return; }
            const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
            const p = progress();
            if (p >= 1 && endT < 0) endT = t;
            const endK = endT < 0 ? 0 : Math.min(1, (t - endT) / 0.9);
            cx.clearRect(0, 0, W, H);
            const fadeIn = Math.min(1, (now - born) / 900);

            // fon atomları + yüngül xətlər
            for (const a of bg) {
                a.x += a.vx * dt; a.y += a.vy * dt;
                if (a.x < -10) a.x = W + 10; else if (a.x > W + 10) a.x = -10;
                if (a.y < -10) a.y = H + 10; else if (a.y > H + 10) a.y = -10;
            }
            cx.lineWidth = 0.6;
            const L2 = 120 * 120;
            for (let i = 0; i < bg.length; i++) for (let k = i + 1; k < bg.length; k++) {
                const dx = bg[i].x - bg[k].x, dy = bg[i].y - bg[k].y, dd = dx * dx + dy * dy;
                if (dd < L2) {
                    cx.strokeStyle = 'rgba(255,255,255,' + (0.09 * fadeIn * (1 - endK) * (1 - Math.sqrt(dd) / 120)) + ')';
                    cx.beginPath(); cx.moveTo(bg[i].x, bg[i].y); cx.lineTo(bg[k].x, bg[k].y); cx.stroke();
                }
            }
            for (const a of bg) {
                cx.fillStyle = (a.or ? 'rgba(255,165,0,' : 'rgba(255,255,255,') + (0.5 * fadeIn * (1 - endK)) + ')';
                cx.beginPath(); cx.arc(a.x, a.y, a.r, 0, TAU); cx.fill();
            }

            // yükləmə xətti: atomlar axıb öz yerinə oturur
            const pts = [];
            for (const a of line) {
                const want = p >= a.u - 0.02 ? 1 : 0;
                a.s += (want - a.s) * (1 - Math.exp(-(want ? 5.5 : 1) * dt));
                const wob = Math.sin(t * 1.4 + a.ph);
                // oturmamışlar: ekranda sakit sürüşür
                const fx = a.sx + Math.cos(t * 0.35 + a.ph) * a.wb, fy = a.sy + Math.sin(t * 0.3 + a.ph) * a.wb;
                const tx = bar.x + a.u * bar.w, ty = bar.y + wob * 1.2;
                const e = a.s * a.s * (3 - 2 * a.s);
                let x = fx + (tx - fx) * e, y = fy + (ty - fy) * e;
                if (endK > 0) {
                    // bitəndə xəttin atomları yuxarı-yanlara yumşaq dağılır
                    if (!a.init) { a.init = true; const ang = rnd(-Math.PI * 0.95, -Math.PI * 0.05); a.vx = Math.cos(ang) * rnd(60, 220); a.vy = Math.sin(ang) * rnd(60, 220); a.x = x; a.y = y; }
                    a.x += a.vx * dt; a.y += a.vy * dt; x = a.x; y = a.y;
                }
                pts.push({ x, y, e, r: a.r, or: a.or });
            }
            const al = fadeIn * (1 - endK);
            cx.lineWidth = 1;
            for (let i = 0; i < pts.length - 1; i++) {
                const k = Math.min(pts[i].e, pts[i + 1].e);
                if (k < 0.8 || Math.hypot(pts[i].x - pts[i + 1].x, pts[i].y - pts[i + 1].y) > 60) continue;                    // yalnız yerinə oturanlar xətlə birləşir
                const kk = (k - 0.8) / 0.2;
                cx.strokeStyle = 'rgba(255,165,0,' + (0.85 * kk * al) + ')';
                cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[i + 1].x, pts[i + 1].y); cx.stroke();
            }
            for (const q of pts) {
                const ka = 0.35 + 0.65 * q.e;
                cx.fillStyle = (q.or || q.e > 0.9 ? 'rgba(255,200,90,' : 'rgba(255,255,255,') + (ka * al) + ')';
                cx.beginPath(); cx.arc(q.x, q.y, q.r * (0.8 + 0.5 * q.e), 0, TAU); cx.fill();
            }
            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    function runLoadingAnimation() {
        if (typeof gsap === 'undefined') {
            revealSite();
            return;
        }

        try { initLoaderAtoms(); } catch (e) { console.warn('loader atoms', e); }
        const tl = gsap.timeline();
        tl.fromTo(elements.loaderLogo, { scale: 0.8 }, { scale: 1, duration: 1, ease: "power2.out" }, 0)
          .fromTo(elements.loaderText, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: "power3.out" }, 0.5)
          .to(elements.loaderAuthor, { opacity: 1, duration: 0.4 }, "-=0.8")
          .to(elements.loaderFill, {
            width: "100%",
            duration: 1.8,
            ease: "power2.inOut",
            onUpdate: function() {
                let prog = Math.round(this.progress() * 100);
                if (elements.loaderText) elements.loaderText.textContent = prog + "%";
            },
            onComplete: () => {
                // keçid: yazı yüngülcə qalxıb solur, pərdə qalxarkən (yarıda) sayt artıq açılmağa başlayır
                const out = gsap.timeline({
                    onComplete: () => {
                        if (elements.loadingScreen) elements.loadingScreen.style.display = "none";
                    }
                });
                if (elements.loaderContent) out.to(elements.loaderContent, { autoAlpha: 0, y: -24, duration: 0.55, ease: "power2.in" }, 0);
                out.to(elements.loadingScreen, { y: "-100%", duration: 1.25, ease: "power3.inOut" }, 0.2);
                out.add(() => revealSite(), 0.75);
            }
        });
    }

    function revealSite(isPageTransition = false) {
        if (typeof gsap === 'undefined') {
            // gsap yoxdursa da hərflər, posterlər və loqo başlasın
            window.dispatchEvent(new Event('cinechord:reveal'));
            return;
        }

        const mainTl = gsap.timeline({
            onStart: () => {
                // Hero hərflərini, poster slayderini və header loqosunu başlat
                window.dispatchEvent(new Event('cinechord:reveal'));
            }
        });

        if (isPageTransition && elements.loadingScreen) {
            mainTl.to(elements.loadingScreen, {
                y: "100%",
                duration: 0.9,
                ease: "expo.inOut"
            }, 0);
        }

        const startDelay = isPageTransition ? "-=0.7" : 0;

        mainTl.to(".center-logo", { y: 0, autoAlpha: 1, duration: 0.9, ease: "power2.out", onComplete: () => gsap.set(".center-logo", { clearProps: "transform,willChange" }) }, startDelay);
        mainTl.to(".lang-selector", { y: 0, autoAlpha: 1, duration: 0.85, ease: "power2.out" }, startDelay + 0.05);
        mainTl.to(".right-floating-nav", { y: 0, autoAlpha: 1, duration: 0.85, ease: "power2.out" }, startDelay + 0.15);
        mainTl.to(".bottom-right-socials", { y: 0, autoAlpha: 1, duration: 0.85, ease: "power2.out" }, startDelay + 0.2);
    }

    /* ============================================================
       10. LOADING SCREEN LOGIC
       ============================================================ */

    function initLoadingScreen() {
        const hasIntroShown = sessionStorage.getItem('introShown');

        if (hasIntroShown) {
            if (elements.loaderContent) {
                elements.loaderContent.style.display = "none";
                if (typeof gsap !== 'undefined') {
                    gsap.set(elements.loaderContent, { autoAlpha: 0 });
                }
            }
            if (elements.loadingScreen && typeof gsap !== 'undefined') {
                gsap.set(elements.loadingScreen, { y: "0%", display: "flex", opacity: 1 });
            }
            setTimeout(() => revealSite(true), 50);
        } else {
            sessionStorage.setItem('introShown', 'true');
            if (elements.loaderContent && typeof gsap !== 'undefined') {
                gsap.set(elements.loaderContent, { autoAlpha: 1, visibility: "visible" });
                gsap.set(elements.loaderLogo, { opacity: 1 });
                gsap.set(elements.loaderAuthor, { visibility: "visible" });
            }
            // loader loqo videosu görünən olandan sonra məcburi başlasın
            if (elements.loaderLogo && elements.loaderLogo.play) {
                elements.loaderLogo.currentTime = 0;
                elements.loaderLogo.play().catch(() => {});
            }
            runLoadingAnimation();
        }
    }

    /* ============================================================
       11. NAVIGATION
       ============================================================ */

    function setupNavButtons() {
        const internalLinks = document.querySelectorAll('a:not([href^="#"]):not([target="_blank"])');

        internalLinks.forEach(link => {
            if (link.closest('.mobile-menu')) return;

            link.addEventListener('click', function(e) {
                const href = this.getAttribute('href');

                if (!href || href === '#') return;
                if (href.startsWith('mailto') || href.startsWith('tel')) return;

                e.preventDefault();
                navigateWithTransition(href);
            });
        });
    }

    function initNavigation() {
        setupNavButtons();
    }

    /* ============================================================
       12. HERO POSTER SLIDER
       ------------------------------------------------------------
       - Mənbə: admin paneldəki "Ana Səhifə Slaydları" (yalnız dərc
         olunanlar, admin paneldəki sıra ilə)
       - Sağdan sola avtomatik dəyişir (sonsuz dövr)
       - Posterə klik → həmin slaydın videosu modalda açılır
       - Aşağı solda: slaydın başlığı (title) + alt başlığı (subtitle)
         hərf-hərf aşağıdan qalxan animasiya ilə
       - Sol kənarda "previous", sağ kənarda "next" (şaquli kiçik yazı)
       - Klaviatura oxları, mouse təkəri və telefonda swipe də işləyir
       - Hər dəyişəndə "cinechord:posterchange" göndərir,
         cinechord-letters.js hərfləri buna görə hərəkət etdirir
       ============================================================ */

    // Admin paneldəki Home Slides (public endpoint: yalnız published slaydlar)
    const HP_API = 'https://cinechord-admin-production.up.railway.app/api/home-slides';
    const HP_MAX = 10;                        // ana ekranda ən çox neçə slayd olsun (sortOrder-ə görə ilk N)
    const HP_CACHE_KEY = 'homeSlidesCache';   // köhnə Backstage cache-i ilə qarışmasın
    const HP_FETCH_WAIT = 3000;               // təzə cavabı maksimum neçə ms gözləsin (loader bu vaxt gedir)

    // Backend alınmasa / heç bir slayd dərc olunmayıbsa istifadə olunan ehtiyat siyahı.
    // video yazmasan CONFIG.videos (eyni sıra) istifadə olunur.
    const HP_FALLBACK = [
        { src: 'posters/showreel.jpg',          name: 'SHOWREEL',          production: 'cinechord', video: '' },
        { src: 'posters/abb-tam-genc.jpg',      name: 'ABB TAM GENC',      production: 'cinechord', video: '' },
        { src: 'posters/bakcell-099.jpg',       name: 'BAKCELL 099',       production: 'cinechord', video: '' },
        { src: 'posters/abb-yaz-fursati.jpg',   name: 'ABB YAZ FÜRSƏTİ',   production: 'cinechord', video: '' },
        { src: 'posters/bakcell-yeni-dovr.jpg', name: 'BAKCELL YENİ DÖVR', production: 'cinechord', video: '' }
    ];

    const HP_OPT = {
        interval: 5500,                        // növbəti postərə keçid (ms)
        duration: REDUCE_MOTION ? 300 : 2600,  // oxla/klik keçidin müddəti (ms): böyüt = daha yavaş
        commitAcc: 280,                        // təkərdən yığılan güc bu həddi keçəndə keçid tamamlanır (kiçilt = asan keçir)
        fullAcc: 760,                           // bu qədər güc = pərdə tam açıq
        easing: 'cubic-bezier(.76,0,.24,1)',   // yumşaq başlayıb yumşaq dayanır
        outShift: 100,                         // köhnə poster sola neçə % getsin (100 = düz lent kimi, 35 = parallax)
        fallbackStart: 9000,                   // "cinechord:reveal" gəlməsə, bu qədər ms sonra başlasın
        touchDuration: 800,                    // telefonda sürüşdürmə keçidinin müddəti (ms): kiçilt = daha sürətli
        autoplay: false
    };

    const HP_HERO = 'CİneChord';   // açılış ekranının mərkəzindəki yazı

    const hp = {
        items: [], slides: [], n: 0, cur: 0,
        busy: false, started: false, built: false, revealed: false,
        timer: null, captionTimer: null,
        host: null, track: null, caption: null,
        brandEl: null, subEl: null, heroEl: null, fillEl: null, lineEl: null, scrollEl: null, writing: false
    };

    const hpPreviewOpen = () => !!(elements.previewContainer && elements.previewContainer.classList.contains('active'));

    function hpInjectStyle() {
        if (document.getElementById('hp-style')) return;
        if (!document.getElementById('hp-font-link')) {
            const l = document.createElement('link');
            l.id = 'hp-font-link';
            l.rel = 'stylesheet';
            l.href = 'https://fonts.googleapis.com/css2?family=Jost:wght@300;400&family=Gabarito:wght@600;700&display=swap';
            document.head.appendChild(l);
        }
        const s = document.createElement('style');
        s.id = 'hp-style';
        s.textContent = `
.hp-track{position:absolute;top:0;left:0;width:100%;height:100%;z-index:0;overflow:hidden;background:#000;cursor:pointer;}
.hp-slide{position:absolute;top:0;left:0;width:100%;height:100%;overflow:hidden;visibility:hidden;will-change:transform;backface-visibility:hidden;}
.hp-slide.is-current{visibility:visible;}
.hp-slide.is-entering{visibility:visible;z-index:2;}
.hp-slide img{width:100%;height:100%;object-fit:cover;display:block;user-select:none;-webkit-user-drag:none;transform:translate3d(var(--bx,0px),var(--by,0px),0) scale(1.06);}

/* Aşağı sol: başlıq + alt başlıq */
.hero-caption{position:absolute;left:clamp(20px,3vw,50px);bottom:var(--hp-caption-bottom,50px);z-index:25;
  display:flex;flex-direction:column;align-items:flex-start;gap:10px;
  font-family:'Gabarito','Montserrat',sans-serif;color:#fff;text-transform:lowercase;
  mix-blend-mode:difference;pointer-events:none;user-select:none;opacity:0;
  transition:opacity .8s ease;max-width:80vw;}

.hp-brand{display:block;font-family:var(--hp-font,'Jost','Gabarito',sans-serif);font-weight:300;
  font-size:clamp(34px,4.4vw,80px);line-height:1.05;letter-spacing:.005em;}
.hp-sub{display:flex;align-items:center;gap:12px;font-family:var(--hp-font,'Jost','Gabarito',sans-serif);font-weight:400;
  font-size:clamp(13px,1.05vw,19px);line-height:1.2;letter-spacing:.28em;}

/* hər sətir maska kimi işləyir, hərflər aşağıdan qalxır */
.hc-line{display:inline-block;overflow:hidden;padding-bottom:.14em;margin-bottom:-.14em;}
.hc-ch{display:inline-block;white-space:pre;transform:translateY(120%);
  transition:transform .35s cubic-bezier(.7,0,.84,0);}
.hero-caption.is-in .hc-ch{transform:translateY(0);
  transition:transform .9s cubic-bezier(.16,1,.3,1);
  transition-delay:calc(var(--i) * 40ms + 120ms);}

/* alt başlığın qarşısında uzanan xətt */
.hp-sub::before{content:"";flex:none;height:1px;width:0;background:#fff;transition:width .4s ease;}
.hero-caption.is-in .hp-sub::before{width:clamp(28px,3vw,56px);
  transition:width 1s cubic-bezier(.16,1,.3,1) .35s;}

.hp-brand:empty,.hp-sub:empty{display:none;}
.hp-sub:empty::before{display:none;}

/* Açılış ekranı: mərkəzdə CİNECHORD; kursor ətrafında hərflər konturlanır */
.hp-introbg{filter:brightness(.5) saturate(1.1);}
.hp-tint{position:absolute;inset:0;background:#0b3d1e;mix-blend-mode:multiply;opacity:.5;pointer-events:none;}
.hp-shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 0,rgba(0,0,0,.55) 100%);pointer-events:none;}
.hp-hero{opacity:0;position:absolute;left:0;right:0;top:50%;transform:translate(var(--px,0px),calc(-50% + var(--py,0px)));margin:0;padding:0 3vw;z-index:3;
  display:grid;justify-content:center;pointer-events:none;
  font:700 clamp(30px,8.6vw,210px)/1 var(--hp-hero-font,'Gabarito','Bai Jamjuree',sans-serif);
  text-transform:uppercase;letter-spacing:.04em;white-space:nowrap;}
.hp-hl{grid-area:1/1;display:inline-block;margin-right:-.01em;padding:.25em 0;margin-top:-.25em;margin-bottom:-.25em;}   /* İ-nin nöqtəsi (mask qutusundan yuxarı çıxır) kəsilməsin */
.hp-fill{color:#fff;
  -webkit-mask-image:linear-gradient(#000,#000);mask-image:linear-gradient(#000,#000);
  mask-composite:subtract,add,add,add,add,add,add,add;
  -webkit-mask-composite:source-out,source-over,source-over,source-over,source-over,source-over,source-over,source-over;}
.hp-line{display:none;color:transparent;-webkit-text-stroke:1px rgba(255,255,255,.8);
  -webkit-mask-image:radial-gradient(circle 1px at -9999px -9999px,#000 0,transparent 1px);mask-image:radial-gradient(circle 1px at -9999px -9999px,#000 0,transparent 1px);}
.hp-fx{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:20;}

/* Aşağıda: scroll göstəricisi */
.hp-tag{position:absolute;left:0;right:0;top:calc(50% + 5.9vw);text-align:center;z-index:3;pointer-events:none;opacity:0;
  font:400 clamp(9px,.95vw,15px)/1 'Jost','Montserrat',sans-serif;letter-spacing:.55em;text-indent:.55em;color:rgba(255,255,255,.82);
  text-shadow:0 1px 12px rgba(0,0,0,.45);transition:opacity 1.4s ease;}
.hp-tag.is-on{opacity:1;}
.hp-scroll{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);z-index:26;display:flex;flex-direction:column;
  align-items:center;gap:10px;color:#fff;font-family:'Jost','Gabarito',sans-serif;font-weight:400;font-size:11px;letter-spacing:.34em;
  text-transform:uppercase;pointer-events:none;user-select:none;opacity:0;transition:opacity .8s ease;}
.hp-in .hp-scroll{opacity:.9;}
.hp-in .hp-scroll.is-hidden{opacity:0;}
.hp-scroll i{position:relative;display:block;width:1px;height:42px;background:rgba(255,255,255,.25);overflow:hidden;}
.hp-scroll i::after{content:"";position:absolute;left:0;top:0;width:100%;height:50%;background:#fff;animation:hpscroll 1.8s cubic-bezier(.65,0,.35,1) infinite;}
@keyframes hpscroll{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}

.hp-in .hero-caption{opacity:1;}
.hero-section .hero-overlay{transition:opacity .9s ease;}
.hero-section.hp-intro-on .hero-overlay{opacity:0 !important;}

@media (max-width:768px){
  .hp-scroll{bottom:92px;}
  .hero-caption{left:20px;bottom:var(--hp-caption-bottom,90px);gap:8px;}
  .hp-brand{font-size:clamp(26px,8vw,40px);}
  .hp-sub{font-size:12px;letter-spacing:.14em;}
}
@media (prefers-reduced-motion:reduce){
  .hc-ch,.hero-caption.is-in .hc-ch{transition:none;transition-delay:0s;}
}`;

        document.head.appendChild(s);
    }

    /* ---------- Məlumat: admin paneldəki Home Slides ---------- */

    // Public API-dən gələn slaydları ekran formatına çevirir.
    // Poster və video olmayan slayd göstərilmir.
    function hpMapApi(data) {
        return data
            .slice()
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .filter(d => d.posterUrl && d.videoUrl)
            .slice(0, HP_MAX)
            .map(d => ({
                src: d.posterUrl,
                video: d.videoUrl,
                name: d.title || '',
                production: d.subtitle || ''
            }));
    }

    function hpReadCache() {
        try {
            const raw = localStorage.getItem(HP_CACHE_KEY);
            const arr = raw ? JSON.parse(raw) : null;
            return Array.isArray(arr) && arr.length ? arr : null;
        } catch (e) { return null; }
    }

    // Uğurlu olarsa massiv qaytarır (boş ola bilər), xəta olarsa null
    async function hpFetchFresh() {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 8000);
        try {
            const res = await fetch(HP_API, { signal: ctrl.signal });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            if (!Array.isArray(data)) throw new Error('gözlənilməz cavab');
            const mapped = hpMapApi(data);
            try {
                if (mapped.length) localStorage.setItem(HP_CACHE_KEY, JSON.stringify(mapped));
                else localStorage.removeItem(HP_CACHE_KEY);   // hamısı gizlədilibsə köhnə cache qalmasın
            } catch (e) {}
            return mapped;
        } catch (e) {
            console.warn('[CineChord] Home slides API alınmadı:', e);
            return null;
        } finally {
            clearTimeout(t);
        }
    }

    async function hpLoadItems() {
        if (!HP_API) return HP_FALLBACK.slice();

        const fresh = hpFetchFresh();
        const wait = new Promise(r => setTimeout(() => r(undefined), HP_FETCH_WAIT));
        const first = await Promise.race([fresh, wait]);

        // server cavab verdi: həmişə ən təzə məlumat
        if (Array.isArray(first)) return first.length ? first : HP_FALLBACK.slice();

        // yavaş cavab və ya xəta: son uğurlu cache, o da yoxdursa ehtiyat siyahı
        return hpReadCache() || HP_FALLBACK.slice();
    }

    // Posterə klik openMainVideo ilə açılır, o isə CONFIG.videos / titles-dən oxuyur.
    // Ona görə onları slaydlarla eyni sıraya salırıq.
    function hpSyncConfig() {
        const cfg = window.CONFIG;
        const oldV = (cfg.videos || []).slice();
        cfg.videos = hp.items.map((p, i) => p.video || oldV[i] || '');
        cfg.titles = hp.items.map(p => p.name || '');
    }

    /* ---------- Yazı animasiyası ---------- */

    // Mətni hərflərə bölür; hər hərf sətir maskası içində aşağıdan qalxır
    function hpSplit(el, text) {
        el.textContent = '';
        if (!text) return;
        const line = document.createElement('span');
        line.className = 'hc-line';
        line.setAttribute('role', 'text');
        line.setAttribute('aria-label', text);
        [...text].forEach((ch, i) => {
            const s = document.createElement('span');
            s.className = 'hc-ch';
            s.style.setProperty('--i', i);
            s.setAttribute('aria-hidden', 'true');
            s.textContent = ch;
            line.appendChild(s);
        });
        el.appendChild(line);
    }

    function hpSetCaption(i, animate) {
        const apply = () => {
            const p = i === 0 ? {} : hp.items[i - 1];
            hpSplit(hp.brandEl, p.name || '');
            hpSplit(hp.subEl, p.production || '');
        };

        if (!animate) { apply(); return; }

        clearTimeout(hp.captionTimer);

        // köhnə yazı aşağı düşür
        hp.caption.classList.remove('is-in');
        if (hp.playSet) hp.playSet(false);

        // poster sürüşməsinin ortasında yeni yazı hərf-hərf qalxır
        hp.captionTimer = setTimeout(() => {
            apply();
            requestAnimationFrame(() => requestAnimationFrame(() => {
                if (i > 0) hp.caption.classList.add('is-in');
                if (hp.playSet) hp.playSet(i > 0);   // PLAY başlıqla eyni anda gəlir
            }));
        }, Math.max(380, HP_OPT.duration * 0.45));
    }

    /* ---------- Qurulum ---------- */

    function hpBuild() {
        hp.host = document.querySelector('.hero-section');
        const container = elements.videoContainer;
        if (!container || !hp.host) {
            console.warn('[CineChord] #videoContainer və ya .hero-section tapılmadı');
            return false;
        }

        // köhnə video fon qalıbsa sil
        container.querySelectorAll('video.hero-bg').forEach(v => v.remove());

        hp.n = hp.items.length;
        hp.track = document.createElement('div');
        hp.track.className = 'hp-track';
        hp.track.setAttribute('role', 'button');
        hp.track.setAttribute('aria-label', tr('play_video', 'Play video'));

        hp.items.forEach(p => {
            const slide = document.createElement('div');
            slide.className = 'hp-slide';
            const img = new Image();
            img.crossOrigin = 'anonymous';   // hərflər fonun rəngini oxuya bilsin (src-dən ƏVVƏL)
            img.alt = '';
            img.decoding = 'async';
            img.draggable = false;
            img.src = p.src;
            slide.appendChild(img);
            hp.track.appendChild(slide);
            hp.slides.push(slide);
        });
        // açılış ekranı: mərkəzdə CineChord (birinci posterin tünd fonu üstündə)
        const intro = document.createElement('div');
        intro.className = 'hp-slide hp-intro';
        const ibg = new Image();
        ibg.crossOrigin = 'anonymous';
        ibg.className = 'hp-introbg';
        ibg.alt = '';
        ibg.decoding = 'async';
        ibg.draggable = false;
        ibg.src = hp.items[0].src;
        intro.appendChild(ibg);
        intro.insertAdjacentHTML('beforeend', '<div class="hp-tint"></div><div class="hp-shade"></div>');
        const hero = document.createElement('h1');
        hero.className = 'hp-hero';
        hero.setAttribute('aria-label', HP_HERO);
        hero.innerHTML = '<span class="hp-hl hp-fill" aria-hidden="true"></span><span class="hp-hl hp-line" aria-hidden="true"></span>';
        hero.querySelectorAll('.hp-hl').forEach(el => { el.textContent = HP_HERO; });
        hp.heroEl = hero;
        hp.fillEl = hero.querySelector('.hp-fill');
        hp.lineEl = hero.querySelector('.hp-line');
        intro.appendChild(hero);
        const tag = document.createElement('div');
        tag.className = 'hp-tag';
        tag.textContent = 'WE CRAFT VISUAL STORIES';
        intro.appendChild(tag);
        hp.tagEl = tag;
        hp.track.insertBefore(intro, hp.track.firstChild);
        hp.slides.unshift(intro);
        hp.slides[0].classList.add('is-current');
        hp.n = hp.items.length + 1;

        // overlay-in altında dursun ki, qaraltma poster üstündə qalsın
        const overlay = container.querySelector('.hero-overlay');
        if (overlay) container.insertBefore(hp.track, overlay); else container.appendChild(hp.track);

        // posterə klik → video açılır
        hp.track.addEventListener('click', () => {
            if (hp.busy) return;
            if (hp.cur === 0) { hpGo(1); return; }
            window.currentIndex = hp.cur - 1;
            window.openMainVideo();
        });

        // aşağıda scroll göstəricisi (yalnız açılış ekranında görünür)
        hp.scrollEl = document.createElement('div');
        hp.scrollEl.className = 'hp-scroll';
        hp.scrollEl.setAttribute('aria-hidden', 'true');
        hp.scrollEl.innerHTML = '<span data-key="scroll"></span><i></i>';
        hp.scrollEl.firstChild.textContent = tr('scroll', 'scroll');
        hp.host.appendChild(hp.scrollEl);

        // aşağı sol yazı
        hp.caption = document.createElement('div');
        hp.caption.className = 'hero-caption';
        hp.caption.innerHTML = '<span class="hp-brand"></span><span class="hp-sub"></span>';
        hp.host.appendChild(hp.caption);
        hp.brandEl = hp.caption.querySelector('.hp-brand');
        hp.subEl = hp.caption.querySelector('.hp-sub');
        hpSetCaption(0, false);

        window.currentIndex = 0;
        return true;
    }

    /* ---------- Keçid (sağdan sola) ---------- */

    /* ---------- Poster keçidi: tək sürətlə yox, təkərin gücünə görə idarə olunan "dartılma" ----------
       Zəif təkər: pərdə azca açılıb geri qayıdır. Güclü fırlatma: keçid tamamlanır, sonu çox yavaş və hamar oturur. */
    const hpEase = {
        out: t => 1 - Math.pow(1 - t, 3.4),                                   // sona doğru çox yavaş oturur
        back: t => 1 - Math.pow(1 - t, 3),
        prog: t => { const q = t * t * (3 - 2 * t); return q * 0.4 + (1 - Math.pow(1 - t, 4)) * 0.6; }
    };
    const HP_TL = 1000;
    const hpG = { on: false, dir: 0, next: 0, from: null, to: null, anims: null, p: 0, tp: 0, acc: 0, mode: 'idle', t0: 0, dur: 0, p0: 0, ease: null, raf: 0, idle: 0, last: 0 };

    function hpGBegin(dir, next) {
        const from = hp.slides[hp.cur], to = hp.slides[next];
        to.classList.add('is-entering');
        const o = { duration: HP_TL, easing: 'linear', fill: 'both' };
        const s0 = dir > 0 ? 'polygon(0% 120%,100% 100%,100% 200%,0% 200%)' : 'polygon(0% -100%,100% -100%,100% -20%,0% 0%)';
        const s1 = dir > 0 ? 'polygon(0% 0%,100% -20%,100% 200%,0% 200%)' : 'polygon(0% -100%,100% -100%,100% 100%,0% 120%)';
        const sh = dir > 0 ? 7 : -7;
        const pv = n => parseFloat(hp.host.style.getPropertyValue(n)) || 0, bx = pv('--bx'), by = pv('--by');
        const anims = [
            to.animate([{ clipPath: s0 }, { clipPath: s1 }], o),
            from.querySelector('img').animate([{ transform: `translate3d(${bx}px,${by}px,0) scale(1.06)` }, { transform: `translate3d(${bx}px,calc(${by}px + ${-sh}%),0) scale(1.12)` }], o),
            to.querySelector('img').animate([{ transform: `translate3d(${bx}px,calc(${by}px + ${sh}%),0) scale(1.12)` }, { transform: `translate3d(${bx}px,${by}px,0) scale(1.06)` }], o)
        ];
        anims.forEach(a => { a.pause(); a.currentTime = 0; });
        Object.assign(hpG, { on: true, dir, next, from, to, anims, p: 0, tp: 0, acc: 0, mode: 'drag', last: performance.now() });
        hp.busy = true;
        if (hp.cur === 0 && next !== 0 && hp.cancelWrite) hp.cancelWrite();   // yazılma yarımçıq qalıbsa, atom/kontur posterin üstündə qalmasın
        clearTimeout(hp.timer);
        if (!hpG.raf) hpG.raf = requestAnimationFrame(hpGTick);
    }

    function hpGTick(now) {
        hpG.raf = 0;
        if (!hpG.on) return;
        const dt = Math.min(0.05, (now - hpG.last) / 1000); hpG.last = now;
        if (hpG.mode === 'drag') {
            hpG.p += (hpG.tp - hpG.p) * (1 - Math.exp(-6 * dt));
        } else {
            const u = Math.min(1, (now - hpG.t0) / hpG.dur), e = hpG.ease(u);
            hpG.p = hpG.mode === 'commit' ? hpG.p0 + (1 - hpG.p0) * e : hpG.p0 * (1 - e);
            if (u >= 1) { hpGEnd(); return; }
        }
        hpG.anims.forEach(a => { a.currentTime = hpG.p * HP_TL; });
        // posterə keçəndə CİNECHORD yazısı + taglayn poster açıldıqca sönür (posterin üstündə qalmasın)
        if (hp.cur === 0 && hpG.next !== 0) {
            const fo = Math.max(0, 1 - hpG.p * 2.6);
            if (hp.heroEl) hp.heroEl.style.opacity = fo >= 1 ? '1' : fo.toFixed(3);
            if (hp.tagEl) hp.tagEl.style.opacity = fo >= 1 ? '' : fo.toFixed(3);
        }
        hpG.raf = requestAnimationFrame(hpGTick);
    }

    function hpGCommit(dur) {
        if (!hpG.on || hpG.mode === 'commit') return;
        const { dir, next } = hpG;
        clearTimeout(hpG.idle);
        hpG.mode = 'commit'; hpG.p0 = hpG.p; hpG.t0 = performance.now();
        hpG.dur = dur || (REDUCE_MOTION ? 300 : 1500 + (1 - hpG.p) * 1900);
        hpG.ease = hpG.p0 > 0.02 ? hpEase.out : hpEase.prog;
        if (hp.scrollEl) hp.scrollEl.classList.toggle('is-hidden', next !== 0);
        hp.host.classList.toggle('hp-intro-on', next === 0);
        if (next === 0) {
            if (hp.tagEl) { hp.tagEl.classList.remove('is-on'); hp.tagEl.style.opacity = ''; }
            setTimeout(() => hpWrite(), hpG.dur * 0.5);
        }
        window.currentIndex = Math.max(0, next - 1);
        hpSetCaption(next, true);
        window.dispatchEvent(new CustomEvent('cinechord:posterchange', { detail: { dir, index: next } }));
    }

    function hpGBack() {
        if (!hpG.on || hpG.mode !== 'drag') return;
        clearTimeout(hpG.idle);
        hpG.mode = 'back'; hpG.p0 = hpG.p; hpG.t0 = performance.now();
        hpG.dur = 1000 + hpG.p * 900; hpG.ease = hpEase.back;
    }

    function hpGEnd() {
        const g = hpG;
        g.anims.forEach(a => a.cancel());
        const done = g.mode === 'commit';
        if (done) {
            g.from.classList.remove('is-current');
            g.to.classList.remove('is-entering');
            g.to.classList.add('is-current');
            hp.cur = g.next;
        } else {
            g.to.classList.remove('is-entering');
        }
        g.on = false; g.mode = 'idle'; g.acc = 0; g.p = 0; g.tp = 0;
        hp.busy = false;
        if (hp.playSet) hp.playSet(hp.cur > 0);
        if (done && hp.cur === 0 && !hp.writing && hp.heroEl && hp.heroEl.style.opacity === '0') hpWrite();   // ehtiyat: yazı yaranmayıbsa başlat
        if (done) hpSchedule();
    }

    // oxlar / klaviatura / klik: eyni mexanizm, tam keçid
    function hpGo(dir, target, dur) {
        if (!hp.built || hp.busy || hp.n < 2) return;
        const next = typeof target === 'number' ? target : (hp.cur + dir + hp.n) % hp.n;
        if (next === hp.cur) return;
        hpGBegin(dir, next);
        hpGCommit(REDUCE_MOTION ? 300 : (dur || HP_OPT.duration));
    }

    // mouse təkəri: yığılan güc (acc) pərdəni dartır; kifayət etmirsə geri qayıdır, güclüdürsə keçid tamamlanır
    const hpPre = { acc: 0, t: 0, dir: 0 };
    function hpWheel(e) {
        const dir = e.deltaY > 0 ? 1 : -1;
        if (!hpG.on) {
            if (hp.busy || !hp.built || hp.n < 2) return;
            // ölü zona: kiçik/təsadüfi təkər hərəkəti postere toxunmasın
            const nw = performance.now();
            if (!hpPre.t || nw - hpPre.t > 450 || hpPre.dir !== dir) hpPre.acc = 0;
            hpPre.t = nw; hpPre.dir = dir; hpPre.acc += Math.min(Math.abs(e.deltaY), 140);
            if (hpPre.acc < 20) return;
            hpPre.acc = 0;
            hpGBegin(dir, (hp.cur + dir + hp.n) % hp.n);
        }
        if (hpG.mode === 'commit') return;
        if (hpG.mode === 'back') {
            if (dir !== hpG.dir) return;
            hpG.mode = 'drag'; hpG.acc = hpG.p * HP_OPT.fullAcc;
        }
        const d = Math.min(Math.abs(e.deltaY), 140) * (dir === hpG.dir ? 1 : -1);
        hpG.acc = Math.max(0, hpG.acc + d);
        hpG.tp = Math.pow(Math.min(1, hpG.acc / HP_OPT.fullAcc), 1.0);   // ilk yarıda müqavimət: çox az hərəkət edir
        clearTimeout(hpG.idle);
        if (hpG.tp >= 1) { hpGCommit(); return; }
        hpG.idle = setTimeout(() => { if (hpG.acc >= HP_OPT.commitAcc) hpGCommit(); else hpGBack(); }, 380);
    }

    /* ---------- Avtomatik dəyişmə ---------- */

    function hpSchedule() {
        clearTimeout(hp.timer);
        if (!hp.started || !hp.built || !HP_OPT.autoplay) return;
        hp.timer = setTimeout(() => {
            // video modalı açıqdırsa və ya tab gizlidirsə gözlə
            if (document.hidden || hpPreviewOpen()) { hpSchedule(); return; }
            hpGo(1);
        }, HP_OPT.interval);
    }

    function hpStart() {
        if (hp.started || !hp.built) return;
        hp.started = true;
        hp.host.classList.add('hp-in');
        hp.host.classList.add('hp-intro-on');
        // ilk yazı hərf-hərf qalxsın
        requestAnimationFrame(() => hp.caption && hp.caption.classList.add('is-in'));
        setTimeout(() => hpWrite(), 250);
        // təhlükəsizlik: effekt qurulmasa da yazı görünsün
        setTimeout(() => { if (hp.heroEl && !hp.writing && hp.heroEl.style.opacity === '') hp.heroEl.style.opacity = '1'; if (hp.tagEl) hp.tagEl.classList.add('is-on'); }, 6500);
        hpSchedule();
    }

    // Kursor effekti: hərflər konturlanır, ətrafda atomlar gəzir, kənar orqanik dalğalanır
    let hpSweep = () => {};
    let hpWrite = () => { if (hp.heroEl) hp.heroEl.style.opacity = '1'; };

    function hpInitFx() {
        if (REDUCE_MOTION) { if (hp.heroEl) hp.heroEl.style.opacity = '1'; return; }
        const cv = document.createElement('canvas');
        cv.className = 'hp-fx';
        hp.host.appendChild(cv);
        const cx = cv.getContext('2d');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        let W = 0, H = 0;
        const size = () => {
            W = hp.host.clientWidth; H = hp.host.clientHeight;
            cv.width = W * dpr; cv.height = H * dpr;
            cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        size();
        window.addEventListener('resize', size);

        const R = () => {   // statik dayananda dairə təxminən 3 hərfi tutsun
            const tw = hp.fillEl ? hp.fillEl.offsetWidth : 0;
            return tw ? Math.max(28, tw / HP_HERO.length * 1.8) : Math.max(60, Math.min(118, W * 0.06));
        };
        // atomlar: yazının ətrafındakı görünməz konteynerdə SABİT yerlərdə dayanır (kursora bağlı deyil).
        // Yalnız kursor yaxınlaşanda üzə çıxırlar; kursor getdikcə yerində sönürlər → heç vaxt arxasınca sürünmürlər.
        let atoms = [], fKey = '';
        const buildField = () => {
            const e = hp.fillEl;
            if (!e || !e.offsetWidth) return;
            const key = W + 'x' + H + '|' + e.offsetWidth + 'x' + e.offsetHeight;
            if (key === fKey) return;
            const b = e.getBoundingClientRect(), h = hp.host.getBoundingClientRect();
            if (!b.width) return;
            fKey = key;
            const m = R() * 0.85;
            const x0 = b.left - h.left - m, y0 = b.top - h.top - m * 0.7;
            const w = b.width + m * 2, hh = b.height + m * 1.4;
            const cell = 31 * Math.max(0.35, R() / 127), cols = Math.ceil(w / cell), rows = Math.ceil(hh / cell);
            atoms = [];
            for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
                const k = Math.random();
                const hx0 = x0 + (i + Math.random()) * cell, hy0 = y0 + (j + Math.random()) * cell;
                // yumşaq elliptik kənar: düzbucaqlı konteyner hiss olunmasın
                const nd = Math.hypot((hx0 - (x0 + w / 2)) / (w / 2), (hy0 - (y0 + hh / 2)) / (hh / 2));
                const ef = 1 - Math.min(1, Math.max(0, (nd - 0.42) / 0.58)); const efs = ef * ef * (3 - 2 * ef);
                if (efs < 0.03 || Math.random() > 0.35 + 0.65 * efs) continue;
                atoms.push({
                    ef: efs,
                    hx: hx0, hy: hy0,
                    r: k < 0.1 ? 2.5 + Math.random() * 1.5 : k < 0.4 ? 1.5 + Math.random() * 1.0 : 0.8 + Math.random() * 0.8,
                    ph: Math.random() * 6.283, fq: (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .8), wb: 20 + Math.random() * 34, w2: 0.5 + Math.random() * 1.1, p2: Math.random() * 6.283,
                    g: .55 + Math.random() * .95, side: Math.random() < .5 ? -1 : 1,
                    tw: Math.random() * 6.283, x: 0, y: 0, vx: 0, vy: 0, init: false
                });
            }
        };
        // kənarı dalğalanan "qeyri-dairəvi" ləkə: mərkəz + 6 yan dairə
        const blobs = Array.from({ length: 6 }, (_, i) => ({
            a: i * 1.047 + Math.random() * .5, w: (Math.random() < .5 ? -1 : 1) * (.25 + Math.random() * .4),
            dd: .3 + Math.random() * .25, fd: .5 + Math.random() * .7, pd: Math.random() * 6.283,
            rr: .5 + Math.random() * .2, fr: .6 + Math.random() * .8, pr: Math.random() * 6.283
        }));

        const st = { px: -9999, py: -9999, inside: false, sx: -9999, sy: -9999, rad: 0, act: 0, out: true, wr: null, ox: 0, oy: 0, mvx: 0, mvy: 0, en: 0, at: 0, bt: 0, lastT: 0, lastX: 0, lastY: 0 };
        let sweep = null, last = performance.now();

        hp.cancelWrite = () => { st.wr = null; hp.writing = false; };
        hpSweep = () => {
            if (hp.cur !== 0 || !hp.fillEl) return;
            const b = hp.fillEl.getBoundingClientRect(), h = hp.host.getBoundingClientRect();
            sweep = { t0: performance.now(), dur: 2800, x0: b.left - h.left - 140, x1: b.right - h.left + 140, y: b.top - h.top + b.height * 0.5 };
            st.sx = sweep.x0; st.sy = sweep.y;
        };

        // yazının yaranması: ekranın kənarlarından zərrəciklər axıb hərflərə yığılır, sonra yazı dolur
        const buildForm = () => {
            const cs = getComputedStyle(hp.fillEl), fs = parseFloat(cs.fontSize) || 100;
            const b = hp.fillEl.getBoundingClientRect(), h = hp.host.getBoundingClientRect();
            const ox = b.left - h.left, oy = b.top - h.top;
            const w = Math.ceil(b.width) + 4, hh = Math.ceil(b.height) + 4;
            const oc = document.createElement('canvas'); oc.width = w; oc.height = hh;
            const o = oc.getContext('2d');
            o.font = cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
            try { o.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; } catch (e) {}
            o.textAlign = 'left'; o.textBaseline = 'alphabetic';
            const m = o.measureText('H');
            const asc = m.fontBoundingBoxAscent || fs * 0.8, desc = m.fontBoundingBoxDescent || fs * 0.2;
            o.fillStyle = '#fff';
            o.fillText(HP_HERO.toUpperCase(), 0, (b.height - (asc + desc)) / 2 + asc);
            const data = o.getImageData(0, 0, w, hh).data;
            const step = Math.max(5, Math.round(fs / 21));
            const pts = [];
            for (let y = 0; y < hh; y += step) {
                for (let x = 0; x < w; x += step) {
                    if (data[((y * w) + x) * 4 + 3] > 128) {
                        const tx = ox + x + (Math.random() - .5) * 2, ty = oy + y + (Math.random() - .5) * 2;
                        // başlanğıc: ekranın təsadüfi kənarı
                        const side = Math.floor(Math.random() * 4);
                        const sx = side === 0 ? -30 : side === 1 ? W + 30 : Math.random() * W;
                        const sy = side === 2 ? -30 : side === 3 ? H + 30 : Math.random() * H;
                        const mxp = (sx + tx) / 2, myp = (sy + ty) / 2;
                        const dx = tx - sx, dy = ty - sy, len = Math.hypot(dx, dy) || 1;
                        const bend = (Math.random() - .5) * 0.8 * len;       // əyri axın
                        pts.push({
                            sx, sy, tx, ty,
                            cx: mxp - dy / len * bend, cy: myp + dx / len * bend,
                            delay: (x / w) * 0.9 + Math.random() * 0.6,
                            dur: 1.4 + Math.random() * 0.9,
                            node: false, r: 0
                        });
                    }
                }
            }
            const nn = Math.min(48, pts.length);
            for (let k = 0; k < nn; k++) { const p = pts[Math.floor(Math.random() * pts.length)]; p.node = true; p.r = 1.8 + Math.random() * 2.4; }
            let total = 0; pts.forEach(p => { total = Math.max(total, p.delay + p.dur); });
            return { t0: performance.now(), pts, total, ox, oy, w, hh, oc, step, tmp: (() => { const t = document.createElement('canvas'); t.width = w; t.height = hh; return t; })(), by: oy + (b.height - (asc + desc)) / 2 + asc, font: o.font, ls: cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing };
        };

        hpWrite = () => {
            if ((hp.cur !== 0 && !(hpG.on && hpG.next === 0)) || !hp.heroEl || !hp.fillEl) return;
            hp.writing = true;
            hp.heroEl.style.opacity = '0'; hp.heroEl.style.filter = '';
            try { st.wr = buildForm(); } catch (e) { st.wr = null; hp.writing = false; hp.heroEl.style.opacity = '1'; }
        };

        hp.playWake = () => { pl.wake = performance.now(); };
        hp.playSet = on => { pl.on = on; if (on) pl.wake = performance.now(); };
        hp.host.addEventListener('mousemove', e => {
            pl.wake = performance.now();
            const h = hp.host.getBoundingClientRect();
            const nx = e.clientX - h.left, ny = e.clientY - h.top, nt = performance.now();
            if (st.lastT) {
                const d = Math.max(8, nt - st.lastT) / 1000;
                const vx = (nx - st.lastX) / d, vy = (ny - st.lastY) / d;
                st.mvx += (vx - st.mvx) * 0.35; st.mvy += (vy - st.mvy) * 0.35;
            }
            st.lastT = nt; st.lastX = nx; st.lastY = ny;
            st.px = nx; st.py = ny;
            st.out = false;
        });
        hp.host.addEventListener('mouseleave', () => { st.out = true; });

        const tr_ = v => Math.max(-0.35, Math.min(0.35, v * 0.016)) * R();   // iz uzunluğu məhduddur
        const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const damp = (k, dt) => 1 - Math.exp(-k * dt);
        const SOLID = 'linear-gradient(#000,#000)';
        const circ = (x, y, r) => {
            r = Math.max(0.5, r);
            return 'radial-gradient(circle ' + r.toFixed(1) + 'px at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px,#000 0,#000 ' + Math.max(0, r - 1.5).toFixed(1) + 'px,transparent ' + r.toFixed(1) + 'px)';
        };

        // ---- poster üzərində PLAY: atom effekti ilə yaranır, 3 san hərəkətsizlikdən sonra geri dağılır, mouse tərpənəndə yenə gəlir ----
        const pl = { wake: 0, el: 0, form: null, key: '', on: false };
        const PL_T = 2.5;
        const sstp = v => v * v * (3 - 2 * v), c01p = v => Math.max(0, Math.min(1, v));
        const plBuild = () => {
            const fs = Math.max(30, Math.min(54, W * 0.027));
            const fam = "Jost, Gabarito, sans-serif";
            const font = '400 ' + fs + 'px ' + fam, lsv = fs * 0.02, ls = lsv.toFixed(1) + 'px';
            cx.save(); cx.font = font; try { cx.letterSpacing = ls; } catch (e) {}
            const tw = cx.measureText('play').width; cx.restore();
            const w = tw - lsv, ox = W / 2 - w / 2, by = H / 2 + fs * 0.3;
            const at = Array.from({ length: 30 }, (_, ii) => {
                const tx = ox + Math.random() * w, ty = by - fs * 0.3 + (Math.random() - .5) * fs * 0.7;
                const ang = Math.random() * 6.283, d = 50 + Math.random() * 90;
                return { sx: tx + Math.cos(ang) * d, sy: ty + Math.sin(ang) * d, tx, ty, delay: Math.random() * 0.35, dur: 0.55 + Math.random() * 0.4, r: ii % 4 === 0 ? 1.9 : 1.2 };
            }).sort((p, q) => p.tx - q.tx);
            pl.form = { fs, font, ls, ox, by, w, at, k: W + 'x' + H };
        };
        const plDraw = el => {
            if (!pl.form || pl.form.k !== W + 'x' + H) plBuild();
            const f = pl.form;
            const ta = sstp(c01p((el - 0.3) / 0.8)), atomA = 1 - sstp(c01p((el - 0.55) / 0.5));
            if (atomA > 0.01) {
                const pts = f.at.map(p => {
                    const u = c01p((el - p.delay) / p.dur), k = 1 - Math.pow(1 - u, 3);
                    return { x: p.sx + (p.tx - p.sx) * k, y: p.sy + (p.ty - p.sy) * k, r: p.r, al: u * atomA };
                });
                cx.lineWidth = 0.6;
                for (let i = 0; i < pts.length - 1; i++) {
                    cx.strokeStyle = 'rgba(255,255,255,' + (0.5 * Math.min(pts[i].al, pts[i + 1].al)) + ')';
                    cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[i + 1].x, pts[i + 1].y); cx.stroke();
                }
                pts.forEach(q => { cx.fillStyle = 'rgba(255,255,255,' + (0.9 * q.al) + ')'; cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill(); });
            }
            cx.save();
            cx.font = f.font; try { cx.letterSpacing = f.ls; } catch (e) {}
            cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
            cx.fillStyle = 'rgba(255,255,255,' + ta + ')';
            cx.shadowColor = 'rgba(0,0,0,' + (0.35 * ta) + ')'; cx.shadowBlur = 8;
            cx.fillText('play', f.ox, f.by);
            cx.restore();
        };
        const dust = Array.from({ length: 42 }, () => ({ u: Math.random(), v: Math.random(), r: Math.random() * 1.4 + 0.4, s: 0.006 + Math.random() * 0.016, dx: (Math.random() - .5) * 0.004, a: Math.random() * 0.22 + 0.05 }));
        st.bx = 0; st.by = 0;
        const tick = now => {
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            const t = now / 1000;
            cx.clearRect(0, 0, W, H);

            // atmosfer: çox az, solğun toz zərrəcikləri yuxarı süzülür
            if (hp.started && hp.cur === 0) {
                if (!dust.t0) dust.t0 = now;
                const da = Math.min(1, (now - dust.t0) / 2500);
                dust.forEach(d => {
                    d.v -= d.s * dt; if (d.v < -0.01) { d.v = 1.01; d.u = Math.random(); }
                    d.u += d.dx * dt;
                    cx.fillStyle = 'rgba(255,255,255,' + (d.a * da) + ')';
                    cx.beginPath(); cx.arc(d.u * W, d.v * H, d.r, 0, 6.283); cx.fill();
                });
            }
            // PLAY (yalnız posterlərdə)
            {
                const wantP = pl.on && hp.started && !(hpG.on && hpG.mode === 'drag') && (now - pl.wake < 3000);
                pl.el += (wantP ? 1 : -1.5) * dt;
                pl.el = Math.max(0, Math.min(PL_T, pl.el));
                if (pl.el > 0.001 && pl.on) plDraw(pl.el);
            }
            // arxadakı poster mouse ilə çox az sürüşür
            {
                const tbx = st.out || st.px < -9000 ? 0 : -(st.px / W - 0.5) * 26, tby = st.out || st.px < -9000 ? 0 : -(st.py / H - 0.5) * 16;
                st.bx += (tbx - st.bx) * damp(2.6, dt); st.by += (tby - st.by) * damp(2.6, dt);
                if (Math.abs(st.bx - (st.lbx || 0)) > 0.05 || Math.abs(st.by - (st.lby || 0)) > 0.05) {   // yalnız dəyişəndə (hər kadr stil hesablamasın)
                    st.lbx = st.bx; st.lby = st.by;
                    hp.host.style.setProperty('--bx', st.bx.toFixed(2) + 'px'); hp.host.style.setProperty('--by', st.by.toFixed(2) + 'px');
                }
            }

            let tx = st.px, ty = st.py, want = 0;
            // yalnız yazının üstündə və çox yaxın kənarında: məsafəyə görə yumşaq güc (0..1)
            if (!st.out && hp.cur === 0 && hp.fillEl && st.px > -9000) {
                const b = hp.fillEl.getBoundingClientRect(), h = hp.host.getBoundingClientRect();
                const x = st.px + h.left, y = st.py + h.top, m = R() * 0.45;
                const top = b.top + b.height * 0.14, bot = b.bottom - b.height * 0.14;
                const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(top - y, 0, y - bot);
                const p = Math.max(0, 1 - Math.hypot(dx, dy) / m);
                want = p * p * (3 - 2 * p);
            }
            if (sweep) {
                const p = Math.min(1, (now - sweep.t0) / sweep.dur);
                tx = sweep.x0 + (sweep.x1 - sweep.x0) * ease(p);
                ty = sweep.y + Math.sin(p * 7) * 14;
                want = hp.cur === 0 ? 1 : 0;
                if (p >= 1) sweep = null;
            }
            if (hp.cur !== 0 || (hpG.on && hpG.next !== 0)) want = 0;

            const r = R();
            st.act += (want - st.act) * damp(5, dt);
            st.rad += (r * want - st.rad) * damp(7, dt);
            // effekt görünmürkən mərkəz dərhal kursora yapışır → kənardan "uçub gəlmir"
            if (st.sx < -9000 || st.act < 0.05) { st.sx = tx; st.sy = ty; }
            st.sx += (tx - st.sx) * damp(14, dt);       // mərkəz (ləkə + atomlar) kursora demək olar ki, yapışıq
            st.sy += (ty - st.sy) * damp(14, dt);
            // kursorun sürəti: dayananda atomlar yavaşıyır, sürətlənəndə sürətlənir
            if (now - st.lastT > 90) { st.mvx *= Math.exp(-4 * dt); st.mvy *= Math.exp(-4 * dt); }
            const speed = Math.hypot(st.mvx, st.mvy);
            const target = Math.min(3, speed / 450);
            st.en += (target - st.en) * damp(target > st.en ? 3.6 : 1.5, dt);
            st.at += dt * (0.045 + st.en * 1.4);
            st.ct = (st.ct || 0) + dt * (24 + st.en * 160);   // xətlər dayananda da axır
            st.bt += dt * (0.085 + st.en * 0.7);

            // yazı kursora tərəf çox yüngül sürüşür
            if (hp.heroEl) {
                const gx = want > .3 ? (st.sx / W - .5) * 9 : 0, gy = want > .3 ? (st.sy / H - .5) * 6 : 0;
                st.ox += (gx - st.ox) * damp(3, dt); st.oy += (gy - st.oy) * damp(3, dt);
                hp.heroEl.style.setProperty('--px', st.ox.toFixed(2) + 'px');
                hp.heroEl.style.setProperty('--py', st.oy.toFixed(2) + 'px');
            }

            // maska: qeyri-müntəzəm, nəfəs alan ləkə
            if (hp.heroEl && hp.fillEl && hp.lineEl) {
                const b = hp.fillEl.getBoundingClientRect(), h = hp.host.getBoundingClientRect();
                const mx = st.sx - (b.left - h.left), my = st.sy - (b.top - h.top);
                const bt = st.bt, rad = st.rad, parts = [circ(mx, my, rad * (0.74 + 0.05 * Math.sin(bt * 1.3)))];
                blobs.forEach(o => {
                    const ang = o.a + bt * o.w, dist = rad * o.dd * (0.7 + 0.3 * Math.sin(bt * o.fd + o.pd));
                    parts.push(circ(mx + Math.cos(ang) * dist, my + Math.sin(ang) * dist, rad * o.rr * (0.85 + 0.15 * Math.sin(bt * o.fr + o.pr))));
                });
                const lineMask = parts.join(',');
                const fillMask = SOLID + ',' + lineMask;
                hp.fillEl.style.webkitMaskImage = hp.fillEl.style.maskImage = fillMask;
                hp.lineEl.style.webkitMaskImage = hp.lineEl.style.maskImage = lineMask;
            }

            // yazının yaranması: atomlar kənarlardan axıb yazının ətrafında toplanır, hərf xətləri sıfırdan (qırıq-qırıq, hərəkətli) yaranır,
            // sonra kontur → yarımşəffaf içlik → dolu ağ yazı
            if (st.wr && hp.heroEl) {
                const f = st.wr, el = (now - f.t0) / 1000, he = hp.heroEl;
                const c01 = v => Math.max(0, Math.min(1, v)), sst = v => v * v * (3 - 2 * v);
                if (!f.at) {
                    f.at = Array.from({ length: 1500 }, (_, ii) => {
                        const bp = f.pts[Math.floor(Math.random() * f.pts.length)], jr = f.hh * 0.16 * Math.sqrt(Math.random()), ja = Math.random() * 6.283;
                        const tx = bp.tx + Math.cos(ja) * jr, ty = bp.ty + Math.sin(ja) * jr;   // hərflərin formasında: düzbucaqlı bulud yox
                        const side = Math.floor(Math.random() * 4);
                        const sx = side === 0 ? -30 : side === 1 ? W + 30 : Math.random() * W;
                        const sy = side === 2 ? -30 : side === 3 ? H + 30 : Math.random() * H;
                        const dx = tx - sx, dy = ty - sy, len = Math.hypot(dx, dy) || 1, bend = (Math.random() - .5) * 0.8 * len;
                        return { sx, sy, tx, ty, cx: (sx + tx) / 2 - dy / len * bend, cy: (sy + ty) / 2 + dx / len * bend,
                            delay: Math.random() * 1.1, dur: 1.3 + Math.random() * 0.9,
                            node: ii < 48, r: ii < 48 ? 1.8 + Math.random() * 2.4 : 1.1,
                            ph: Math.random() * 6.283, fq: (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .9), wb: 8 + Math.random() * 22 };
                    });
                }
                const L0 = 1.1, Ld = 2.2, L1 = L0 + Ld;                   // xətlərin yaranma intervalı
                const prog = c01((el - L0) / Ld), gr = sst(c01((el - L0) / 1.9));
                const sa = sst(c01((el - L1 + 1.0) / 0.5));               // kontur + boz içlik
                const se = sst(c01((el - L1 + 0.9) / 0.55));               // birbaşa dolu yazıya keçid
                const atomA = 1 - sa;
                // atomlar
                const pts = [];
                const dotsA = [], dotsB = [];            // xırda nöqtələr iki qrupda: tam görünən və yeni doğulan (bir dəfəyə çəkilir)
                if (atomA > 0.01) f.at.forEach(p => {
                    const u = (el - p.delay) / p.dur;
                    if (u <= 0) return;
                    const k = u >= 1 ? 1 : 1 - Math.pow(1 - u, 4), q = 1 - k;
                    let x = q * q * p.sx + 2 * q * k * p.cx + k * k * p.tx;
                    let y = q * q * p.sy + 2 * q * k * p.cy + k * k * p.ty;
                    const ang = el * p.fq + p.ph, o = k * k;
                    x += Math.cos(ang) * p.wb * o; y += Math.sin(ang * 1.13) * p.wb * 0.8 * o;
                    if (p.node) pts.push({ x, y, r: p.r, node: true, al: Math.min(1, u * 4) * atomA });
                    else if (u >= 0.25) dotsA.push(x, y, p.r); else dotsB.push(x, y, p.r);
                });
                cx.lineWidth = 0.7;
                for (let i = 0; i < pts.length; i++) {
                    if (!pts[i].node) continue;
                    let b1 = -1, d1 = 1e9, b2 = -1, d2 = 1e9;
                    for (let j = 0; j < pts.length; j++) {
                        if (j === i || !pts[j].node) continue;
                        const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, dd = dx * dx + dy * dy;
                        if (dd < d1) { d2 = d1; b2 = b1; d1 = dd; b1 = j; } else if (dd < d2) { d2 = dd; b2 = j; }
                    }
                    [[b1, d1], [b2, d2]].forEach(([bj, bd], kk) => {
                        if (bj < 0 || bd > 26000 || (kk === 1 && (i + bj) % 2)) return;
                        cx.strokeStyle = 'rgba(255,255,255,' + (0.7 * Math.min(pts[i].al, pts[bj].al) * (0.4 + 0.6 * (1 - Math.sqrt(bd) / 165))) + ')';
                        cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[bj].x, pts[bj].y); cx.stroke();
                    });
                }
                [[dotsA, 0.85 * atomA], [dotsB, 0.4 * atomA]].forEach(([arr, al]) => {
                    if (!arr.length) return;
                    cx.fillStyle = 'rgba(255,255,255,' + al + ')';
                    cx.beginPath();
                    for (let i = 0; i < arr.length; i += 3) cx.rect(arr[i] - arr[i + 2], arr[i + 1] - arr[i + 2], arr[i + 2] * 2, arr[i + 2] * 2);
                    cx.fill();
                });
                pts.forEach(q => {
                    cx.fillStyle = 'rgba(255,255,255,' + Math.min(1, q.al) + ')';
                    cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill();
                });
                // hərf xətləri: soldan sağa, qırıq-qırıq hərəkətli xətlər sıfırdan yaranır
                if (el > L0) {
                    const ct = (st.ct || 0), txt = HP_HERO.toUpperCase();
                    cx.save();
                    cx.font = f.font;
                    try { cx.letterSpacing = f.ls; } catch (e) {}
                    cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round'; cx.lineCap = 'round';
                    const ga = sst(c01((el - L0) / 1.3));
                    const lineA = 1 - se;
                    [[[56 * gr + 1, 105], -ct], [[18 * gr + 1, 70], ct * 0.7 + 60]].forEach(([dash, off]) => {
                        cx.setLineDash(dash); cx.lineDashOffset = off;
                        cx.strokeStyle = 'rgba(255,255,255,' + (0.95 * lineA * ga) + ')'; cx.lineWidth = 1.5;
                        cx.strokeText(txt, f.ox, f.by);
                    });
                    cx.setLineDash([]);
                    cx.restore();
                }
                if (se > 0.4 && hp.tagEl) hp.tagEl.classList.add('is-on');
                he.style.opacity = String(se);
                he.style.filter = '';
                if (el > L1 - 0.2) {
                    st.wr = null; hp.writing = false;
                    he.style.opacity = '1'; he.style.filter = '';
                    he.style.webkitMaskImage = he.style.maskImage = '';
                }
            }

            // hərflərin kənar xətləri boyunca keçən ağ xətlər
            if (st.act > 0.02 && hp.cur === 0 && hp.fillEl) {
                const cs = getComputedStyle(hp.fillEl);
                const fs = parseFloat(cs.fontSize) || 100;
                cx.font = cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
                try { cx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; } catch (e) {}
                cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
                const m = cx.measureText('H');
                const asc = m.fontBoundingBoxAscent || fs * 0.8, desc = m.fontBoundingBoxDescent || fs * 0.2;
                const b = hp.fillEl.getBoundingClientRect(), h = hp.host.getBoundingClientRect();
                const bx = b.left - h.left, by = b.top - h.top + (b.height - (asc + desc)) / 2 + asc;
                const g = cx.createRadialGradient(st.sx, st.sy, 0, st.sx, st.sy, r * 1.6);
                g.addColorStop(0, 'rgba(255,255,255,' + (1 * st.act) + ')');
                g.addColorStop(0.6, 'rgba(255,255,255,' + (0.85 * st.act) + ')');
                g.addColorStop(1, 'rgba(255,255,255,0)');
                cx.strokeStyle = g; cx.lineCap = 'round'; cx.lineWidth = 1.5;
                const txt = HP_HERO.toUpperCase(), ph = st.ct;
                const gd = cx.createRadialGradient(st.sx, st.sy, 0, st.sx, st.sy, r * 1.5);
                gd.addColorStop(0, 'rgba(8,24,14,' + (0.85 * st.act) + ')');
                gd.addColorStop(1, 'rgba(8,24,14,0)');
                [[[56, 105], -ph], [[18, 70], ph * 0.7 + 60]].forEach(([dash, off]) => {
                    cx.setLineDash(dash); cx.lineDashOffset = off;
                    cx.strokeStyle = gd; cx.lineWidth = 3.4; cx.strokeText(txt, bx, by);   // qaranlıq kənar: ağ hərf üstündə də seçilsin
                    cx.strokeStyle = g; cx.lineWidth = 1.5; cx.strokeText(txt, bx, by);
                });
                cx.setLineDash([]);
            }

            // atomlar: dünyaya sabit sahə; kursorun yanındakılar görünür, mouse keçəndə iki yana "yarılır"
            if (st.act > 0.02 && hp.cur === 0) {
                buildField();
                const pos = [], vr = r * 1.2;
                const spd = Math.hypot(st.mvx, st.mvy), ux = spd > 1 ? st.mvx / spd : 0, uy = spd > 1 ? st.mvy / spd : 0;
                const sm = Math.min(1, Math.max(0, (spd - 50) / 450));
                const K = 30, C = 5.2, steps = 2, hs = dt / steps, lim = r * 0.55;
                for (let n = 0; n < atoms.length; n++) {
                    const a = atoms[n];
                    const ang = st.bt * a.fq * 2.4 + a.ph;
                    const ang2 = st.bt * a.w2 * 1.7 + a.p2;
                    const gx = a.hx + Math.cos(ang) * a.wb + Math.cos(ang2) * a.wb * 0.45;
                    const gy = a.hy + Math.sin(ang * 1.13) * a.wb * 0.85 + Math.sin(ang2 * 0.8) * a.wb * 0.45;
                    if (!a.init) { a.x = gx; a.y = gy; a.vx = 0; a.vy = 0; a.init = true; }
                    const rx = a.x - st.sx, ry = a.y - st.sy;
                    const dc = Math.hypot(rx, ry);
                    const hm = Math.hypot(a.hx - st.sx, a.hy - st.sy);
                    if (dc > vr * 1.6 + 40 && hm > vr * 1.6 + 40 && Math.abs(a.vx) + Math.abs(a.vy) < 1) { a.x = gx; a.y = gy; continue; }   // uzaqdakılar yatır
                    for (let s = 0; s < steps; s++) {
                        let ax = K * (gx - a.x) - C * a.vx, ay = K * (gy - a.y) - C * a.vy;
                        if (sm > 0) {
                            const px = a.x - st.sx, py = a.y - st.sy;
                            const proj = px * ux + py * uy;
                            let lx = px - proj * ux, ly = py - proj * uy;
                            let lm = Math.hypot(lx, ly);
                            if (lm < 2) { lx = -uy * a.side; ly = ux * a.side; lm = 1; }
                            lx /= lm; ly /= lm;
                            const t = Math.max(0, Math.min(1, (proj + 0.35 * r) / (0.9 * r)));
                            const wf = t * t * (3 - 2 * t);
                            const wp = 1 - Math.min(1, lm / (1.0 * r));
                            const w = wf * (0.35 + 0.65 * wp) * sm * a.g;
                            ax += lx * spd * 4 * w + ux * spd * 0.8 * w * wp;
                            ay += ly * spd * 4 * w + uy * spd * 0.8 * w * wp;
                        }
                        a.vx += ax * hs; a.vy += ay * hs;
                        const vm = Math.hypot(a.vx, a.vy);
                        if (vm > 900) { a.vx *= 900 / vm; a.vy *= 900 / vm; }
                        a.x += a.vx * hs; a.y += a.vy * hs;
                    }
                    const ex = a.x - gx, ey = a.y - gy, el = Math.hypot(ex, ey);
                    if (el > lim) { a.x = gx + ex / el * lim; a.y = gy + ey / el * lim; }
                    // görünürlük: yalnız kursorun hazırkı yerinə yaxınlıq (gecikməyə bağlı deyil)
                    const dv = Math.hypot(a.x - st.sx, a.y - st.sy) / vr;
                    if (dv >= 1) continue;
                    const v = 1 - dv, vis = v * v * (3 - 2 * v);
                    pos.push({ x: a.x, y: a.y, r: a.r * 1.15, al: Math.min(1, vis * 1.9) * a.ef * st.act * (0.88 + 0.12 * Math.sin(st.bt * 1.6 + a.tw)) });
                }
                cx.lineWidth = 0.7;
                const M = pos.length, LD = 6400;
                for (let i = 0; i < M; i++) {
                    let b1 = -1, d1 = 1e9, b2 = -1, d2 = 1e9;
                    for (let j = 0; j < M; j++) {
                        if (j === i) continue;
                        const dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y, dd = dx * dx + dy * dy;
                        if (dd < d1) { d2 = d1; b2 = b1; d1 = dd; b1 = j; } else if (dd < d2) { d2 = dd; b2 = j; }
                    }
                    [[b1, d1], [b2, d2]].forEach(([bj, bd], k) => {
                        if (bj < 0 || bd > LD || (k === 1 && (i + bj) % 2)) return;
                        const f = 1 - Math.sqrt(bd) / 80;
                        cx.strokeStyle = 'rgba(255,255,255,' + (0.9 * Math.min(pos[i].al, pos[bj].al) * (0.45 + 0.55 * f)) + ')';
                        cx.beginPath(); cx.moveTo(pos[i].x, pos[i].y); cx.lineTo(pos[bj].x, pos[bj].y); cx.stroke();
                    });
                }
                pos.forEach(q => {
                    cx.fillStyle = 'rgba(255,255,255,' + Math.min(1, q.al) + ')';
                    cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill();
                });
            } else {
                atoms.forEach(a => { a.init = false; });
            }
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    /* ---------- MENU düyməsi: hover-də atomlardan yaranan xətt ---------- */
    function initMenuAtoms() {
        const btn = document.querySelector('.hamburger');
        if (!btn || document.querySelector('canvas.hb-atoms')) return;
        // telefon/planşet (hover yoxdur): MENU altındakı atom xətti göstərilmir
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const cv = document.createElement('canvas');
        cv.className = 'hb-atoms';
        cv.style.cssText = 'position:fixed;z-index:30001;pointer-events:none;display:block;left:0;top:0;width:10px;height:22px;';
        document.body.appendChild(cv);
        const place = () => {
            const r = btn.getBoundingClientRect();
            cv.style.left = (r.left + 15) + 'px';
            cv.style.top = (r.bottom - 22) + 'px';
            cv.style.width = Math.max(10, r.width - 30) + 'px';
        };
        const cx = cv.getContext('2d');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        let W = 0, H = 0, atoms = [], p = 0, hover = false, last = performance.now(), run = false, tt = 0;
        const build = () => {
            place();
            W = cv.clientWidth; H = cv.clientHeight;
            cv.width = W * dpr; cv.height = H * dpr;
            cx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = Math.max(9, Math.round(W / 8));
            atoms = Array.from({ length: n }, (_, i) => ({
                x: 3 + i * (W - 6) / (n - 1), y: H / 2,
                ox: (Math.random() - .5) * 46, oy: (Math.random() - .5) * 30,
                r: i % 3 === 0 ? 1.9 : 1.2, ph: Math.random() * 6.283, d: i / n * 0.35
            }));
        };
        const frame = now => {
            const dt = Math.min(0.05, (now - last) / 1000); last = now; tt += dt;
            place();
            p += ((hover ? 1 : 0) - p) * (1 - Math.exp(-(hover ? 5 : 7) * dt));
            cx.clearRect(0, 0, W, H);
            if (p > 0.004) {
                const pts = atoms.map(a => {
                    const k = Math.max(0, Math.min(1, (p - a.d) / (1 - a.d)));
                    const e = 1 - Math.pow(1 - k, 3), w = Math.sin(tt * 1.6 + a.ph);
                    return { x: a.x + a.ox * (1 - e) + w * 1.4 * e, y: a.y + a.oy * (1 - e) + Math.cos(tt * 1.3 + a.ph) * 1.8 * e, r: a.r, al: k };
                });
                cx.lineWidth = 0.8;
                for (let i = 0; i < pts.length - 1; i++) {
                    cx.strokeStyle = 'rgba(255,255,255,' + (0.75 * Math.min(pts[i].al, pts[i + 1].al)) + ')';
                    cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[i + 1].x, pts[i + 1].y); cx.stroke();
                }
                pts.forEach(q => { cx.fillStyle = 'rgba(255,255,255,' + q.al + ')'; cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill(); });
            }
            if (hover || p > 0.004) requestAnimationFrame(frame); else run = false;
        };
        const go = () => { if (!run) { run = true; last = performance.now(); requestAnimationFrame(frame); } };
        btn.addEventListener('mouseenter', () => { if (!W) build(); hover = true; go(); });
        btn.addEventListener('mouseleave', () => { hover = false; go(); });
        btn.addEventListener('focus', () => { if (!W) build(); hover = true; go(); });
        btn.addEventListener('blur', () => { hover = false; go(); });
        window.addEventListener('resize', () => { W = 0; });
    }

    async function initHeroPosters() {
        hpInjectStyle();

        // loader bitəndə (revealSite) başlayır; build gec qurularsa da itmir
        window.addEventListener('cinechord:reveal', () => { hp.revealed = true; hpStart(); });
        setTimeout(() => { hp.revealed = true; hpStart(); }, HP_OPT.fallbackStart);

        hp.items = await hpLoadItems();
        hpSyncConfig();
        hp.built = hpBuild();
        if (!hp.built) return;
        if (hp.revealed) hpStart();
        hpInitFx();

        // klaviatura
        document.addEventListener('keydown', e => {
            if (hpPreviewOpen()) return;
            if (e.key === 'ArrowRight') hpGo(1);
            else if (e.key === 'ArrowLeft') hpGo(-1);
        });

        // mouse təkəri: zəif = dartılıb geri qayıdır, güclü fırlatma = keçid (hpWheel)
        window.addEventListener('wheel', e => {
            if (hpPreviewOpen() || document.body.classList.contains('menu-is-open')) return;
            if (Math.abs(e.deltaY) < 4) return;
            e.preventDefault();
            hpWheel(e);
        }, { passive: false, capture: true });

        // telefonda swipe: tam avtomatik — barmaq azca sürüşən kimi poster özü dəyişir (yuxarı/sol = növbəti, aşağı/sağ = əvvəlki)
        const T = { x: 0, y: 0, axis: null, on: false, done: false };
        hp.host.addEventListener('touchstart', e => {
            if (e.touches.length !== 1 || hpPreviewOpen() || document.body.classList.contains('menu-is-open')) { T.on = false; return; }
            // MENU, dil, loqo, sosial ikonlar və hər cür link/düymə toxunuşu toxunulmaz qalır (klik dayanmasın)
            if (e.target.closest && e.target.closest('.hamburger, .lang-selector, .center-logo, .mobile-menu, .bottom-right-socials, a, button')) { T.on = false; return; }
            const q = e.touches[0];
            T.x = q.clientX; T.y = q.clientY; T.axis = null; T.on = true; T.done = false;
        }, { passive: true });
        hp.host.addEventListener('touchmove', e => {
            if (!T.on) return;
            const q = e.touches[0];
            const dx = q.clientX - T.x, dy = q.clientY - T.y;
            if (!T.axis) {
                if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
                T.axis = Math.abs(dy) >= Math.abs(dx) ? 'v' : 'h';
            }
            if (T.axis === 'v') e.preventDefault();
            if (T.done) return;
            const d = T.axis === 'v' ? dy : dx;
            if (Math.abs(d) >= 14) {
                T.done = true;
                if (!hpG.on) hpGo(d < 0 ? 1 : -1, undefined, HP_OPT.touchDuration);
            }
        }, { passive: false });
        hp.host.addEventListener('touchend', () => { T.on = false; }, { passive: true });
        hp.host.addEventListener('touchcancel', () => { T.on = false; }, { passive: true });
    }

    // Konsoldan idarə üçün
    window.HeroPosters = {
        next() { hpGo(1); },
        prev() { hpGo(-1); },
        goTo(i) { if (i !== hp.cur) hpGo(i > hp.cur ? 1 : -1, i); },
        options: HP_OPT,
        version: 'gesture-2026-11-30'
    };
    console.info('[CineChord] hero script: gesture-2026-11-30');

    /* ============================================================
       13. VIDEO MODAL
       ============================================================ */

    function handleUserActivity() {
        if (!elements.previewContainer) return;
        elements.previewContainer.classList.remove('user-inactive');
        clearTimeout(activityTimeout);

        if (elements.previewVideo && !elements.previewVideo.paused) {
            activityTimeout = setTimeout(() => {
                elements.previewContainer.classList.add('user-inactive');
            }, CONFIG.INACTIVITY_DELAY);
        }
    }

    function updatePlayButtonUI() {
        const modalBtn = document.getElementById('modalPlayBtnContainer');

        if (elements.previewVideo.paused) {
            if (elements.playIcon) elements.playIcon.style.display = 'block';
            if (elements.pauseIcon) elements.pauseIcon.style.display = 'none';
            elements.previewContainer.classList.add('is-paused');
            elements.previewContainer.classList.remove('user-inactive');
            clearTimeout(activityTimeout);

            if (modalBtn) {
                modalBtn.classList.remove('is-playing');
                modalBtn.classList.add('is-paused');
            }
        } else {
            if (elements.playIcon) elements.playIcon.style.display = 'none';
            if (elements.pauseIcon) elements.pauseIcon.style.display = 'block';
            elements.previewContainer.classList.remove('is-paused');
            handleUserActivity();

            if (modalBtn) {
                modalBtn.classList.remove('is-paused');
                modalBtn.classList.add('is-playing');
            }
        }
    }

    function togglePlay(e) {
        if (e) e.stopPropagation();
        if (!elements.previewVideo) return;
        elements.previewVideo.paused ? elements.previewVideo.play() : elements.previewVideo.pause();
    }

    function closeVideoPreview() {
        if (!elements.previewContainer) return;

        elements.previewContainer.classList.remove('active');
        elements.previewContainer.classList.add('is-paused');
        elements.previewContainer.classList.remove('user-inactive');

        if (!document.getElementById('mobileMenu')?.classList.contains('active')) {
            document.body.classList.remove('menu-open');
        } else {
            document.body.style.overflow = '';
        }

        setTimeout(() => {
            elements.previewVideo.pause();
            elements.previewVideo.currentTime = 0;
            elements.previewVideo.src = '';
            document.body.style.overflow = '';
        }, 500);
    }

    // ===== PLAY/PAUSE İKON DƏYİŞMƏSİ (modal) =====
    function toggleModalPlay() {
        const previewVideo = document.getElementById('previewVideo');
        const modalBtn = document.getElementById('modalPlayBtnContainer');

        if (!previewVideo) return;

        if (elements.previewContainer) {
            elements.previewContainer.classList.remove('user-inactive');
            clearTimeout(activityTimeout);
        }

        if (previewVideo.paused) {
            previewVideo.play();
            if (modalBtn) {
                modalBtn.classList.remove('is-paused');
                modalBtn.classList.add('is-playing');
            }
        } else {
            previewVideo.pause();
            if (modalBtn) {
                modalBtn.classList.remove('is-playing');
                modalBtn.classList.add('is-paused');
            }
        }
    }

    function initPlayPauseIcons() {
        const previewVideo = document.getElementById('previewVideo');
        if (!previewVideo) return;

        previewVideo.addEventListener('play', function() {
            const modalBtn = document.getElementById('modalPlayBtnContainer');
            if (modalBtn) {
                modalBtn.classList.remove('is-paused');
                modalBtn.classList.add('is-playing');
            }
        });

        previewVideo.addEventListener('pause', function() {
            const modalBtn = document.getElementById('modalPlayBtnContainer');
            if (modalBtn) {
                modalBtn.classList.remove('is-playing');
                modalBtn.classList.add('is-paused');
            }
        });
    }

    function initVideoModal() {
        if (!elements.previewContainer || !elements.previewVideo) return;

        elements.previewContainer.addEventListener('mousemove', handleUserActivity);
        elements.previewContainer.addEventListener('click', handleUserActivity);
        // Mobil: mousemove yoxdur, toxunuş idarə düymələrini dərhal açsın
        // (yoxsa gizli düymələrə toxunuş videoya düşür)
        elements.previewContainer.addEventListener('touchstart', handleUserActivity, { passive: true });

        if (elements.playPauseBtn) elements.playPauseBtn.onclick = togglePlay;
        elements.previewVideo.onclick = togglePlay;

        initPlayPauseIcons();

        const modalBtn = document.getElementById('modalPlayBtnContainer');
        if (modalBtn) {
            modalBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                toggleModalPlay();
            });
        }

        elements.previewVideo.addEventListener('play', function() {
            elements.previewContainer.classList.remove('is-paused');
            elements.previewContainer.classList.remove('user-inactive');
            updatePlayButtonUI();
        });

        elements.previewVideo.addEventListener('pause', function() {
            elements.previewContainer.classList.add('is-paused');
            updatePlayButtonUI();
        });

        elements.previewVideo.addEventListener('timeupdate', () => {
            const percent = (elements.previewVideo.currentTime / elements.previewVideo.duration) * 100;
            if (elements.progressPlayed) elements.progressPlayed.style.width = percent + '%';
            if (elements.progressSlider) elements.progressSlider.value = percent;
            if (elements.currentTimeEl) elements.currentTimeEl.textContent = formatTime(elements.previewVideo.currentTime);
        });

        elements.previewVideo.addEventListener('loadedmetadata', () => {
            if (elements.durationTimeEl) elements.durationTimeEl.textContent = formatTime(elements.previewVideo.duration);
        });

        if (elements.rewindBtn) elements.rewindBtn.onclick = (e) => { e.stopPropagation(); elements.previewVideo.currentTime -= 5; };
        if (elements.forwardBtn) elements.forwardBtn.onclick = (e) => { e.stopPropagation(); elements.previewVideo.currentTime += 5; };

        if (elements.progressSlider) {
            elements.progressSlider.oninput = function(e) {
                e.stopPropagation();
                elements.previewVideo.currentTime = (this.value / 100) * elements.previewVideo.duration;
            };
        }

        if (elements.volumeSlider) {
            elements.volumeSlider.oninput = function(e) {
                e.stopPropagation();
                elements.previewVideo.volume = this.value / 100;
            };
        }

        // Tam ekran: masaüstü, Android və iPhone üçün
        //  - standart API (Chrome/Firefox/Edge/Android)
        //  - webkit prefiksi (köhnə Safari/iPad)
        //  - iPhone Safari: yalnız videonun öz tam ekranı (webkitEnterFullscreen)
        if (elements.fullscreenBtn) {
            const fsActive = () => document.fullscreenElement || document.webkitFullscreenElement ||
                elements.previewVideo.webkitDisplayingFullscreen;

            const enterNative = () => {
                const v = elements.previewVideo;
                try {
                    if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
                } catch (err) { console.log('Fullscreen error:', err); }
            };

            const enterFs = () => {
                const v = elements.previewVideo;
                try {
                    if (v.requestFullscreen) {
                        const r = v.requestFullscreen();
                        if (r && r.catch) r.catch(enterNative);
                    } else if (v.webkitRequestFullscreen) {
                        v.webkitRequestFullscreen();
                    } else {
                        enterNative();
                    }
                } catch (err) {
                    enterNative();
                }
            };

            const exitFs = () => {
                const v = elements.previewVideo;
                try {
                    if (document.exitFullscreen && document.fullscreenElement) document.exitFullscreen();
                    else if (document.webkitExitFullscreen && document.webkitFullscreenElement) document.webkitExitFullscreen();
                    else if (v.webkitExitFullscreen && v.webkitDisplayingFullscreen) v.webkitExitFullscreen();
                } catch (err) { /* səssiz */ }
            };

            elements.fullscreenBtn.onclick = (e) => {
                e.stopPropagation();
                if (fsActive()) exitFs(); else enterFs();
            };
        }

        if (elements.closePreview) elements.closePreview.onclick = closeVideoPreview;

        document.addEventListener('keydown', (e) => {
            if (elements.previewContainer.classList.contains('active')) {
                if (e.key === ' ') { e.preventDefault(); togglePlay(); }
                if (e.key === 'ArrowLeft') elements.previewVideo.currentTime -= 5;
                if (e.key === 'ArrowRight') elements.previewVideo.currentTime += 5;
            }
        });
    }

    /* ============================================================
       14. INITIALIZATION
       ============================================================ */

    async function init() {
        await loadTranslations();

        initGSAP();
        initPageTransition();
        initLanguageSelector();
        initHeaderLogo();         // reveal hadisəsini dinləməsi üçün loader-dən ƏVVƏL
        try { initMenuAtoms(); } catch (err) { console.warn('menu atoms', err); }
        initHeroPosters();        // reveal hadisəsini dinləməsi üçün loader-dən ƏVVƏL
        initLoadingScreen();
        initNavigation();
        initVideoModal();

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && elements.previewContainer?.classList.contains('active')) {
                closeVideoPreview();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    /* ============================================================
       15. FULL MENU — menu.js tərəfindən idarə olunur
       ============================================================ */


       // Full screen videoya yox, bütün modala verilsin
document.addEventListener('click', (e) => {
    if (!e.target.closest('#fullscreenBtn')) return;

    const box = document.getElementById('previewContainer');
    const request = box && (box.requestFullscreen || box.webkitRequestFullscreen);
    if (!request) return; // iPhone: köhnə kod işləsin

    e.preventDefault();
    e.stopImmediatePropagation(); // köhnə full screen kodu işləməsin

    if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
        request.call(box);
    }
}, true);

})();