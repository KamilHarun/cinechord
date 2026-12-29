/* ================================================================
   CineChord — BEHIND THE SCENES / "REEL ARCHIVE"
   ================================================================
   DİNAMİK VERSİYA:
   - window.BTS_CLIPS backend-dəki /api/backstage (public, yalnız
     published=true item-lər) endpoint-indən fetch olunur.
   - Hero (#cineStage) daxilindəki .video-panel elementləri backend-dən
     gələn siyahıya görə JS tərəfindən dinamik yaradılır (buildStagePanels).
   - AUTO PLAY: videolar arasında hər 3 saniyədən bir avtomatik keçid.
     "BEHIND THE SCENE" yazısına heç vaxt qayıtmır.
   - DİL: EN / AZ / RU — tərcümələr translations.json-dan oxunur
     (fayl tapılmasa, aşağıdakı ehtiyat lüğət işləyir).
   ================================================================ */

const BACKSTAGE_API_BASE = "https://cinechord-admin-production.up.railway.app";
const BACKSTAGE_API = `${BACKSTAGE_API_BASE}/api/backstage`;

(function () {

    'use strict';

    const prefersReducedMotion =
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Backend-dən gələn mətnləri innerHTML-ə qoymazdan əvvəl təmizləyir
    function esc(value) {
        return String(value ?? '').replace(/[&<>"']/g, (c) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c]));
    }


    /* ============================================================
       BACKEND-DƏN BACKSTAGE MƏLUMATLARINI YÜKLƏMƏK
       ============================================================ */

    const BTS_CACHE_KEY = 'btsItemsCache2';
    const BTS_CACHE_TTL = 5 * 60 * 1000;   // 5 dəqiqə: bundan köhnə cache birbaşa göstərilmir

    // { t: yazılma vaxtı, items: [...] }
    function readCacheEntry() {
        try {
            const raw = localStorage.getItem(BTS_CACHE_KEY);
            const obj = raw ? JSON.parse(raw) : null;
            if (obj && Array.isArray(obj.items) && obj.items.length) return obj;
        } catch (e) {}
        return null;
    }

    async function fetchFresh() {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 10000);
        try {
            const res = await fetch(BACKSTAGE_API, { signal: ctrl.signal });
            if (!res.ok) {
                console.error('[CineChord] Backstage API xətası:', res.status);
                return null;
            }
            const items = await res.json();
            if (!Array.isArray(items)) return null;

            const sorted = items.slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

            try { localStorage.setItem(BTS_CACHE_KEY, JSON.stringify({ t: Date.now(), items: sorted })); } catch (e) {}

            return sorted;
        } catch (e) {
            console.error('[CineChord] Backstage fetch xətası:', e);
            return null;
        } finally {
            clearTimeout(timer);
        }
    }

    // Cache varsa dərhal onu qaytarır (səhifə gözləmir), eyni zamanda
    // arxa planda təzə data yüklənib cache-i yeniləyir (növbəti girişdə görünür).
    async function fetchBackstageItems() {
        const entry = readCacheEntry();
        const fresh = fetchFresh();
        // təzə cache: dərhal göstər (arxa planda yenilənir)
        if (entry && Date.now() - entry.t < BTS_CACHE_TTL) return entry.items;
        // köhnə cache: əvvəl serverə cavab ver, server yoxdursa köhnə cache-ə qayıt
        return (await fresh) || (entry ? entry.items : []);
    }

    function buildStagePanels(items) {

        const stage = document.getElementById('cineStage');
        if (!stage) return;

        stage.querySelectorAll('.video-panel').forEach(p => p.remove());

        if (!items.length) return;

        items.forEach((item, i) => {

            const panel = document.createElement('div');
            panel.className = 'video-panel';
            panel.dataset.panel = i;

            const brand = esc(item.brand || '');
            const title = esc(item.title || '');
            const posterUrl = esc(item.posterUrl || '');
            const videoUrl = esc(item.videoUrl || '');

            panel.innerHTML = `
                <div class="video-panel-inner">
                    <img
                        class="stage-video stage-video-bg"
                        src="${posterUrl}"
                        alt="Backstage Poster"
                        loading="${i === 0 ? 'eager' : 'lazy'}"
                        ${i === 0 ? 'fetchpriority="high"' : ''}
                    >

                    <img
                        class="stage-video stage-video-fg"
                        src="${posterUrl}"
                        alt="Backstage Poster"
                        loading="${i === 0 ? 'eager' : 'lazy'}"
                        ${i === 0 ? 'fetchpriority="high"' : ''}
                    >

                    <div class="poster-caption">
                        <span class="poster-brand" data-text="${brand}">${brand}</span>
                        <span class="poster-sub" data-text="cinechord">cinechord</span>
                    </div>

                    <a href="#" class="poster-play" data-text="play" data-key="play"
                       data-video="${videoUrl}" data-title="${title}"
                       aria-label="Play video">play</a>
                </div>
            `;

            stage.appendChild(panel);
        });

        // Posterlər ardıcıl yüklənir (biri qurtaranda növbəti başlayır): telefonda hamısı eyni anda
        // yüklənib şəbəkəni doldurmasın, birinci poster tez görünsün
        const urls = items.map(it => it.posterUrl).filter(Boolean);
        let k = 1;
        const next = () => {
            if (k >= urls.length) return;
            const im = new Image();
            im.onload = im.onerror = () => setTimeout(next, 150);
            im.src = urls[k++];
        };
        const first = stage.querySelector('.video-panel .stage-video-fg');
        if (first && !first.complete) {
            first.addEventListener('load', next, { once: true });
            first.addEventListener('error', next, { once: true });
            setTimeout(next, 8000);       // ehtiyat: birinci gec gəlirsə də növbəti başlasın
        } else {
            next();
        }
    }

    function buildClipsFromItems(items) {
        window.BTS_CLIPS = items.map((item) => ({
            title: item.title || '',
            category: (item.brand || 'other').toLowerCase().trim().replace(/\s+/g, '-'),
            video: item.videoUrl || '',
            poster: item.posterUrl || ''
        }));
    }


    /* ============================================================
       DİL (LANGUAGE) SİSTEMİ — EN / AZ / RU
       ============================================================
       Tərcümələr translations.json faylından yüklənir.
       Fayl tapılmasa, aşağıdakı ehtiyat (fallback) lüğət işləyir.
       Hər hansı açar seçilmiş dildə yoxdursa, ingilis dili göstərilir.
       ============================================================ */

    const SUPPORTED_LANGS = ['en', 'az', 'ru'];

    window.currentLang = localStorage.getItem('selectedLang') || 'en';

    let BTS_TRANSLATIONS = {
        en: {
            menu: 'MENU', close: 'CLOSE', home: 'HOME', work: 'WORK',
            service: 'SERVICE', archive: 'ARCHIVE', backstage: 'BACKSTAGE',
            about: 'ABOUT', contact: 'CONTACT', scroll: 'SCROLL',
            loading: 'LOADING REEL', title_1: 'BEHIND', title_2: 'THE SCENE',
            view_works: 'VIEW OUR WORKS', play: 'play'
        },
        az: {
            menu: 'MENYU', close: 'BAĞLA', home: 'ANA SƏHİFƏ', work: 'İŞLƏR',
            service: 'XİDMƏTLƏR', archive: 'ARXİV', backstage: 'KULİS',
            about: 'HAQQIMIZDA', contact: 'ƏLAQƏ', scroll: 'AŞAĞI SÜRÜŞDÜR',
            loading: 'REEL YÜKLƏNİR', title_1: 'KADR', title_2: 'ARXASI',
            view_works: 'İŞLƏRİMİZƏ BAXIN', play: 'izlə'
        },
        ru: {
            menu: 'МЕНЮ', close: 'ЗАКРЫТЬ', home: 'ГЛАВНАЯ', work: 'РАБОТЫ',
            service: 'УСЛУГИ', archive: 'АРХИВ', backstage: 'ЗАКУЛИСЬЕ',
            about: 'О НАС', contact: 'КОНТАКТЫ', scroll: 'ЛИСТАЙТЕ ВНИЗ',
            loading: 'ЗАГРУЗКА РИЛА', title_1: 'ЗА', title_2: 'КАДРОМ',
            view_works: 'СМОТРЕТЬ РАБОТЫ', play: 'смотреть'
        }
    };

    async function loadTranslations() {
        try {
            const res = await fetch('translations.json', { cache: 'no-cache' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            if (data && typeof data === 'object') BTS_TRANSLATIONS = data;
        } catch (e) {
            console.error('[CineChord] translations.json yüklənmədi, ehtiyat lüğət istifadə olunur:', e);
        }
    }

    // Skript yüklənən kimi başlayır
    const translationsPromise = loadTranslations();

    function applyTranslations(lang) {

        if (!SUPPORTED_LANGS.includes(lang)) lang = 'en';

        const t = Object.assign({}, BTS_TRANSLATIONS.en, BTS_TRANSLATIONS[lang]);

        window.currentLang = lang;

        document.querySelectorAll('[data-key]').forEach((el) => {

            if (el.closest('#mobileMenu, .mobile-menu')) return;

            const key = el.getAttribute('data-key');
            if (!t[key]) return;

            el.textContent = t[key];

            // Rolling / mask effektləri data-text istifadə edir — onu da yeniləyirik
            if (el.hasAttribute('data-text')) el.setAttribute('data-text', t[key]);
            const p = el.parentElement;
            if (p && p.hasAttribute('data-text')) p.setAttribute('data-text', t[key]);
        });

        // Hər dil üçün öz klası (lang-az, lang-ru); ingilis dilində klas yoxdur
        SUPPORTED_LANGS.forEach((l) => {
            document.body.classList.toggle('lang-' + l, l === lang && l !== 'en');
        });

        document.documentElement.setAttribute('lang', lang);
    }

    async function initLanguageSelector() {

        const langSelector = document.getElementById('langSelector');
        const langGlobeBtn = document.getElementById('langGlobeBtn');
        const langOptions = document.querySelectorAll('.lang-option');
        const currentLangText = document.getElementById('currentLangText');

        if (!langSelector || !langGlobeBtn) return;

        await translationsPromise;

        let savedLang = localStorage.getItem('selectedLang') || 'en';
        if (!SUPPORTED_LANGS.includes(savedLang)) savedLang = 'en';
        window.currentLang = savedLang;

        applyTranslations(savedLang);

        if (currentLangText) currentLangText.textContent = savedLang.toUpperCase();

        langOptions.forEach((opt) => {
            if (opt.dataset.lang === savedLang) opt.classList.add('active');
            else opt.classList.remove('active');
        });

        langGlobeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            langSelector.classList.toggle('active');
        });

        langOptions.forEach((option) => {
            option.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                const lang = option.dataset.lang;

                if (option.classList.contains('active')) {
                    langSelector.classList.remove('active');
                    return;
                }

                langOptions.forEach((opt) => opt.classList.remove('active'));
                option.classList.add('active');

                if (currentLangText) currentLangText.textContent = lang.toUpperCase();
                localStorage.setItem('selectedLang', lang);
                applyTranslations(lang);

                setTimeout(() => langSelector.classList.remove('active'), 200);
            });
        });

        document.addEventListener('click', (e) => {
            if (!langSelector.contains(e.target)) langSelector.classList.remove('active');
        });
    }


    /* ============================================================
       COUNTDOWN INTRO
       ============================================================ */

    function runCountdown() {

        const screen = document.getElementById('countdownScreen');
        const numEl = document.getElementById('countdownNumber');
        const ring = document.getElementById('countdownRingFill');

        if (!screen || !numEl || !ring) {
            return finishCountdown();
        }

        const seen = sessionStorage.getItem('btsIntroShown');

        if (seen) {
            screen.style.display = 'none';
            return finishCountdown(true);
        }

        sessionStorage.setItem('btsIntroShown', 'true');

        let count = 1;
        numEl.textContent = count;

        const circumference = 339;

        function tick() {

            ring.style.strokeDashoffset = 0;

            requestAnimationFrame(() => {
                ring.style.transition = 'none';
                ring.style.strokeDashoffset = circumference;

                requestAnimationFrame(() => {
                    ring.style.transition = 'stroke-dashoffset .4s linear';
                    ring.style.strokeDashoffset = 0;
                });
            });

            setTimeout(() => {
                count--;

                if (count > 0) {
                    numEl.textContent = count;
                    tick();
                } else {
                    screen.classList.add('done');

                    setTimeout(() => {
                        screen.style.display = 'none';
                        finishCountdown();
                    }, 400);
                }
            }, 400);
        }

        tick();
    }


    function finishCountdown(skip) {

        document.querySelector('.page-transition')?.classList.add('page-loaded');

        revealHero();

        if (window.gsap) {
            gsap.to(['.logo-img', '.hamburger'], {
                opacity: 1,
                duration: .8,
                ease: 'power2.out',
                delay: skip ? 0 : .1
            });
        } else {
            const logo = document.querySelector('.logo-img');
            const hamburger = document.querySelector('.hamburger');
            if (logo) logo.style.opacity = 1;
            if (hamburger) hamburger.style.opacity = 1;
        }

        // Hərəkətli video loqo (contact səhifəsindəki kimi) — oynat
        const logoVideo = document.querySelector('.logo-video');
        if (logoVideo && logoVideo.play) {
            const p = logoVideo.play();
            if (p && p.catch) p.catch(() => {});
        }
    }


    function revealHero() {

        const title = document.getElementById('btsTitle');
        title?.classList.add('revealed');

        if (window.gsap) {
            gsap.to('.scroll-cue', {
                opacity: 1,
                y: 0,
                duration: .9,
                ease: 'power2.out',
                delay: .35
            });
        } else {
            const el = document.querySelector('.scroll-cue');
            if (el) {
                el.style.opacity = 1;
                el.style.transform = 'none';
            }
        }
    }


    /* ============================================================
       CINE STAGE — HERO VIDEO KEÇİDİ
       ============================================================
       DİQQƏT: Bu funksiya çağırılanda #cineStage daxilindəki
       .video-panel elementləri artıq DOM-da olmalıdır — init()
       içində buildStagePanels(items) həmişə initCineStage()-dən
       əvvəl işə düşür.
       ============================================================ */

    function initCineStage() {

        const stage = document.getElementById('cineStage');
        const panels = Array.from(document.querySelectorAll('.video-panel'));

        if (!stage || !panels.length) {
            return;
        }

        const SCROLL_PER_PANEL_RATIO = 0.9;

        let wrapper = null;
        let totalScrollNeeded = 0;

        function getScrollPerPanel() {
            return Math.max(window.innerHeight * SCROLL_PER_PANEL_RATIO, 400);
        }

        function ensureLayout() {

            if (!wrapper) {
                wrapper = document.createElement('div');
                wrapper.id = 'cineStageWrapper';
                wrapper.style.position = 'relative';
                wrapper.style.width = '100%';

                stage.parentNode.insertBefore(wrapper, stage);
                wrapper.appendChild(stage);

                stage.style.position = 'sticky';
                stage.style.top = '0';
                stage.style.zIndex = '1';
            }

            totalScrollNeeded = getScrollPerPanel() * panels.length;
            wrapper.style.height = `${window.innerHeight + totalScrollNeeded}px`;
        }

        ensureLayout();

        function getCurrentProgress() {
            const rect = wrapper.getBoundingClientRect();
            return Math.min(totalScrollNeeded, Math.max(0, -rect.top));
        }

        function update() {

            const progressPx = getCurrentProgress();
            const perPanel = getScrollPerPanel();

            panels.forEach((panel, i) => {

                const panelStart = i * perPanel;
                const panelEnd = panelStart + perPanel;

                let t = (progressPx - panelStart) / (panelEnd - panelStart);
                t = Math.min(1, Math.max(0, t));

                const yPercent = 100 - (t * 100);
                panel.style.transform = `translateY(${yPercent}%)`;

                const inner = panel.querySelector('.video-panel-inner');
                if (inner) {
                    const scale = 1.15 - (t * 0.15);
                    inner.style.transform = `scale(${scale})`;
                }
            });
        }

        let ticking = false;
        function onScroll() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                update();
                ticking = false;
            });
        }

        window.addEventListener('scroll', onScroll, { passive: true });

        let resizeTimeout = null;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                ensureLayout();
                update();
            }, 200);
        });

        update();

        let isAnimating = false;
        let animFrame = null;

        const BOUNDARY_EPS = 1;

        function getNextBoundaryDown(progress, perPanel) {
            const index = Math.floor((progress + BOUNDARY_EPS) / perPanel) + 1;
            return Math.min(totalScrollNeeded, index * perPanel);
        }

        function getNextBoundaryUp(progress, perPanel) {
            const index = Math.ceil((progress - BOUNDARY_EPS) / perPanel) - 1;
            return Math.max(0, index * perPanel);
        }

        function easeInOutCubic(t) {
            return t < 0.5
                ? 4 * t * t * t
                : 1 - Math.pow(-2 * t + 2, 3) / 2;
        }

        function animateScrollBy(deltaProgress, duration = 1100, onDone) {

            if (Math.abs(deltaProgress) < 0.5) {
                isAnimating = false;
                if (onDone) onDone();
                return;
            }

            isAnimating = true;

            const startY = window.scrollY;
            const targetY = startY + deltaProgress;
            const distance = targetY - startY;
            const startTime = performance.now();

            cancelAnimationFrame(animFrame);

            function step(now) {
                const t = Math.min(1, (now - startTime) / duration);
                window.scrollTo(0, startY + distance * easeInOutCubic(t));

                if (t < 1) {
                    animFrame = requestAnimationFrame(step);
                } else {
                    window.scrollTo(0, targetY);
                    isAnimating = false;
                    if (onDone) onDone();
                }
            }

            animFrame = requestAnimationFrame(step);
        }


        // ============================================================
        // AUTO PLAY — yalnız videolar arasında (title-a qayıtmır)
        // Panel k tam görünəndə progress = (k+1) * perPanel
        //   0            → BEHIND THE SCENE yazısı
        //   perPanel     → 1-ci video
        //   2*perPanel   → 2-ci video ...
        // Sonuncuya çatanda eyni sıra ilə yuxarı qalxır (ping-pong), atlama yoxdur
        // prefers-reduced-motion aktivdirsə, avtomatik keçid söndürülür.
        // ============================================================

        const AUTO_PLAY_HOLD = 4800;   // videonun ekranda qalma müddəti (ms)
        let autoPlayTimer = null;
        let autoDir = 1;

        function stageInRange() {
            const rect = wrapper.getBoundingClientRect();
            return rect.top <= 1 && rect.top >= -totalScrollNeeded - 1;
        }

        const COARSE_PTR = window.matchMedia('(pointer: coarse)').matches;
        function scheduleAutoPlay() {
            if (prefersReducedMotion || COARSE_PTR) return;   // telefonda avtomatik keçid yoxdur: yalnız əl ilə
            clearTimeout(autoPlayTimer);
            autoPlayTimer = setTimeout(autoPlayStep, AUTO_PLAY_HOLD);
        }

        function autoPlayStep() {

            const modal = document.getElementById('previewContainer');

            if (
                document.hidden ||
                isAnimating ||
                !stageInRange() ||
                document.body.classList.contains('menu-is-open') ||
                (modal && modal.classList.contains('active'))
            ) {
                scheduleAutoPlay();
                return;
            }

            const perPanel = getScrollPerPanel();
            const progress = getCurrentProgress();

            // hazırda hansı panel (0 = title, 1..N = videolar)
            const current = Math.round(progress / perPanel);

            // aşağı gedir; sonuncuya çatanda eyni sıra ilə yuxarı qalxır,
            // birinci videoya çatanda yenidən aşağı (title-a qayıtmır, atlama yoxdur)
            if (current >= panels.length) autoDir = -1;
            else if (current <= 1) autoDir = 1;

            const nextIndex = Math.min(panels.length, Math.max(1, current + autoDir));
            const target = nextIndex * perPanel;

            animateScrollBy(target - progress, 1100, scheduleAutoPlay);
        }

        // İstifadəçi əl ilə scroll/swipe edəndə sayğac sıfırlansın
        window.addEventListener('wheel', scheduleAutoPlay, { passive: true });
        stage.addEventListener('touchstart', scheduleAutoPlay, { passive: true });

        scheduleAutoPlay();


        function handleWheel(e) {

            // Menyu açıqdırsa hero scroll etməsin (təkəri menu.js idarə edir)
            if (document.body.classList.contains('menu-is-open')) return;

            const rect = wrapper.getBoundingClientRect();

            const inRange = rect.top <= 1 && rect.top >= -(totalScrollNeeded) - 1;

            if (!inRange) {
                return;
            }

            if (isAnimating) {
                e.preventDefault();
                return;
            }

            if (Math.abs(e.deltaY) < 1) return;

            const perPanel = getScrollPerPanel();
            const progress = getCurrentProgress();

            if (e.deltaY > 0) {

                if (progress >= totalScrollNeeded - BOUNDARY_EPS) {
                    return;
                }

                e.preventDefault();

                const target = getNextBoundaryDown(progress, perPanel);
                animateScrollBy(target - progress);

            } else {

                if (progress <= BOUNDARY_EPS) {
                    return;
                }

                e.preventDefault();

                const target = getNextBoundaryUp(progress, perPanel);
                animateScrollBy(target - progress);
            }
        }

        window.addEventListener('wheel', handleWheel, { passive: false });


        // ============================================================
        // MOBİL SWIPE: barmaq azca sürüşən kimi növbəti/əvvəlki panelə keçir (home ilə eyni məntiq).
        // Toxunuş yalnız şaquli sürüşdürmədə bloklanır; düymə/link toxunuşlarına qarışmır.
        // ============================================================

        const TOUCH_DUR = 750;
        const TOL = 60;   // iOS rubber-band: ekran bir az yuxarı/aşağı dartılıbsa belə aralıqda say
        const T = { y: 0, x: 0, axis: null, on: false, done: false };

        const nearRange = () => {
            const rect = wrapper.getBoundingClientRect();
            return rect.top <= TOL && rect.top >= -(totalScrollNeeded) - TOL;
        };

        document.addEventListener('touchstart', (e) => {
            T.on = false;
            if (e.touches.length !== 1) return;
            if (document.body.classList.contains('menu-is-open')) return;
            const modal = document.getElementById('previewContainer');
            if (modal && modal.classList.contains('active')) return;
            if (e.target.closest && e.target.closest('.hamburger, .lang-selector, .center-logo, .mobile-menu, .preview-container, .hero-next-link, .poster-play, a, button, input')) return;
            if (!nearRange()) return;
            T.y = e.touches[0].clientY; T.x = e.touches[0].clientX;
            T.axis = null; T.done = false; T.on = true;
            scheduleAutoPlay();
        }, { passive: true });

        document.addEventListener('touchmove', (e) => {
            if (!T.on) return;
            const q = e.touches[0];
            const dy = q.clientY - T.y, dx = q.clientX - T.x;
            if (!T.axis) {
                if (Math.abs(dy) < 10 && Math.abs(dx) < 10) return;
                T.axis = Math.abs(dy) >= Math.abs(dx) ? 'v' : 'h';
            }
            if (T.axis !== 'v') return;
            if (e.cancelable) e.preventDefault();     // yalnız şaquli sürüşdürmədə brauzerin öz scroll-u dayanır
            if (T.done || isAnimating) return;
            if (Math.abs(dy) < 14) return;
            T.done = true;

            const perPanel = getScrollPerPanel();
            const progress = getCurrentProgress();
            if (dy < 0) {                                           // yuxarı sürüşdürmə → növbəti panel
                if (progress >= totalScrollNeeded - BOUNDARY_EPS) return;
                animateScrollBy(getNextBoundaryDown(progress, perPanel) - progress, TOUCH_DUR);
            } else {                                                // aşağı sürüşdürmə → əvvəlki panel
                if (progress <= BOUNDARY_EPS) return;
                animateScrollBy(getNextBoundaryUp(progress, perPanel) - progress, TOUCH_DUR);
            }
        }, { passive: false });

        document.addEventListener('touchend', () => { T.on = false; }, { passive: true });
        document.addEventListener('touchcancel', () => { T.on = false; }, { passive: true });

    }


    /* ============================================================
       CUSTOM CURSOR
       ============================================================ */

    function initCursor() {

        const cursor = document.getElementById('cineCursor');

        if (!cursor || window.matchMedia('(hover: none)').matches) {
            return;
        }

        let mx = 0, my = 0, cx = 0, cy = 0;

        document.addEventListener('mousemove', (e) => {
            mx = e.clientX;
            my = e.clientY;
            cursor.classList.add('active');
        });

        (function loop() {
            cx += (mx - cx) * 0.18;
            cy += (my - cy) * 0.18;

            cursor.style.transform =
                `translate(${cx}px, ${cy}px) translate(-50%,-50%) scale(${cursor.classList.contains('active') ? 1 : 0})`;

            requestAnimationFrame(loop);
        })();

        document.querySelectorAll('.film-card').forEach(card => {
            card.addEventListener('mouseenter', () => cursor.classList.add('on-card'));
            card.addEventListener('mouseleave', () => cursor.classList.remove('on-card'));
        });
    }


    /* ============================================================
       FILM STRIP GALLERY
       ============================================================ */

    function buildGallery() {

        const strip = document.getElementById('reelTrack');
        if (!strip) return;

        const clips = window.BTS_CLIPS || [];

        if (!clips.length) {
            return;
        }

        clips.forEach((clip, i) => {

            const card = document.createElement('div');
            card.className = 'film-card';
            card.dataset.category = clip.category;
            card.dataset.index = i;

            card.innerHTML = `
                <div class="perf">${Array(10).fill('<span></span>').join('')}</div>

                <div class="film-frame">
                    <video muted loop playsinline preload="none" data-src="${esc(clip.video)}"></video>
                    <div class="frame-tint"></div>
                    <div class="frame-timecode">
                        <span class="rec-dot"></span>
                        CLIP ${String(i + 1).padStart(2, '0')}
                    </div>
                    <div class="frame-play"><i class="fa-solid fa-play"></i></div>
                </div>

                <div class="perf">${Array(10).fill('<span></span>').join('')}</div>

                <div class="film-caption">
                    <h3>${esc(clip.title)}</h3>
                    <span>${esc(clip.category.toUpperCase())}</span>
                </div>
            `;

            strip.appendChild(card);

            const vid = card.querySelector('video');

            card.addEventListener('mouseenter', () => {
                if (!vid.src) vid.src = clip.video;
                vid.play().catch(() => {});
            });

            card.addEventListener('mouseleave', () => {
                vid.pause();
            });

            card.addEventListener('click', () => {
                openClip(i);
            });
        });

        observeCards();
    }


    function observeCards() {

        const cards = document.querySelectorAll('.film-card');

        if (!('IntersectionObserver' in window)) {
            cards.forEach(c => c.classList.add('revealed'));
            return;
        }

        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setTimeout(() => {
                        entry.target.classList.add('revealed');
                    }, (entry.target.dataset.index % 3) * 100);

                    io.unobserve(entry.target);
                }
            });
        }, { threshold: .15 });

        cards.forEach(c => io.observe(c));
    }


    /* ============================================================
       HORIZONTAL SCROLL — REEL GALLERY
       ============================================================ */

    function initHorizontalScroll() {

        const pin = document.getElementById('reelPin');
        const track = document.getElementById('reelTrack');

        if (!pin || !track || !window.gsap || !window.ScrollTrigger) return;

        gsap.registerPlugin(ScrollTrigger);

        setTimeout(() => {

            const getTrackWidth = () => Math.max(
                0,
                track.scrollWidth - window.innerWidth + (window.innerWidth * 0.1)
            );

            gsap.to(track, {
                x: () => -getTrackWidth(),
                ease: 'none',
                scrollTrigger: {
                    trigger: pin,
                    pin: true,
                    scrub: 1,
                    start: 'center center',
                    end: () => '+=' + getTrackWidth(),
                    invalidateOnRefresh: true
                }
            });

            setTimeout(() => ScrollTrigger.refresh(), 500);

        }, 300);
    }


    /* ============================================================
       TOP PROGRESS BAR
       ============================================================ */

    function initProgressBar() {

        const fill = document.getElementById('reelGateFill');
        if (!fill) return;

        function updateProgress() {
            const scrollTop = window.scrollY;
            const docHeight = document.body.scrollHeight - window.innerHeight;

            if (docHeight <= 0) {
                fill.style.width = '0%';
                return;
            }

            const progress = (scrollTop / docHeight) * 100;
            fill.style.width = Math.min(100, Math.max(0, progress)) + '%';
        }

        window.addEventListener('scroll', updateProgress, { passive: true });
        updateProgress();
    }


    /* ============================================================
       FILTERS
       ============================================================ */

    function initFilters() {

        const chips = document.querySelectorAll('.filter-chip');

        chips.forEach(chip => {
            chip.addEventListener('click', () => {

                chips.forEach(c => c.classList.remove('active'));
                chip.classList.add('active');

                const filter = chip.dataset.filter;

                document.querySelectorAll('.film-card').forEach(card => {
                    const match = filter === 'all' || card.dataset.category === filter;
                    card.classList.toggle('is-hidden', !match);
                });

                if (window.ScrollTrigger) {
                    setTimeout(() => ScrollTrigger.refresh(), 100);
                }
            });
        });
    }


    /* ============================================================
       VIDEO MODAL (BİR DƏNƏ — həm "play" yazısı, həm film kartları üçün)
       ============================================================
       Əvvəl iki ayrı modal kodu var idi: biri düymələrə onclick, o biri
       addEventListener qoyurdu — hər klik iki dəfə işləyib play/pause-u
       ləğv edirdi. İndi yalnız bu modul var.
       ============================================================ */

    const modalApi = { open: () => {}, isOpen: () => false };

    function initModal() {

        const INACTIVITY_DELAY = 3000;

        const box = document.getElementById('previewContainer');
        if (!box) return;

        const $ = (id) => box.querySelector('#' + id);
        const video      = $('previewVideo');
        const titleEl    = $('previewTitle');
        const loading    = box.querySelector('.video-loading');
        const modalBtn   = $('modalPlayBtnContainer');
        const playBtn    = $('playPauseBtn');
        const playIcon   = $('playIcon');
        const pauseIcon  = $('pauseIcon');
        const rewindBtn  = $('rewindBtn');
        const forwardBtn = $('forwardBtn');
        const slider     = $('progressSlider');
        const played     = $('progressPlayed');
        const curTime    = $('currentTime');
        const durTime    = $('durationTime');
        const volume     = $('volumeSlider');
        const fsBtn      = $('fullscreenBtn');
        const closeBtn   = $('closePreview');

        if (!video) return;

        let activityTimer = null;
        let closeTimer = null;

        const fmt = (s) => {
            if (isNaN(s)) return '0:00';
            const m = Math.floor(s / 60);
            const sec = Math.floor(s % 60);
            return m + ':' + (sec < 10 ? '0' : '') + sec;
        };

        const showLoading = (on) => {
            if (loading) loading.style.display = on ? 'block' : 'none';
        };

        const isOpen = () => box.classList.contains('active');

        function activity() {
            box.classList.remove('user-inactive');
            clearTimeout(activityTimer);
            if (!video.paused) {
                activityTimer = setTimeout(() => box.classList.add('user-inactive'), INACTIVITY_DELAY);
            }
        }

        function syncUI() {
            const paused = video.paused;
            if (playIcon)  playIcon.style.display  = paused ? 'block' : 'none';
            if (pauseIcon) pauseIcon.style.display = paused ? 'none' : 'block';
            box.classList.toggle('is-paused', paused);

            if (modalBtn) {
                modalBtn.classList.toggle('is-paused', paused);
                modalBtn.classList.toggle('is-playing', !paused);
            }

            if (paused) {
                box.classList.remove('user-inactive');
                clearTimeout(activityTimer);
            } else {
                activity();
            }
        }

        function toggle(e) {
            if (e) e.stopPropagation();
            if (video.paused) {
                const p = video.play();
                if (p && p.catch) p.catch(() => {});
            } else {
                video.pause();
            }
        }

        function openModal(src, name) {
            if (!src) return;
            clearTimeout(closeTimer);   // əvvəlki bağlanmanın gecikmiş təmizlənməsi yeni videonu silməsin
            showLoading(true);
            video.src = src;
            if (titleEl) titleEl.textContent = name || '';
            box.classList.remove('is-paused');
            box.classList.add('active');
            document.body.style.overflow = 'hidden';

            const p = video.play();
            if (p && p.catch) p.catch(() => showLoading(false));
        }

        function closeModal() {
            box.classList.remove('active', 'user-inactive');
            box.classList.add('is-paused');
            clearTimeout(activityTimer);
            if (typeof exitFs === 'function' && fsActive()) exitFs();

            clearTimeout(closeTimer);
            closeTimer = setTimeout(() => {
                video.pause();
                video.currentTime = 0;
                video.removeAttribute('src');
                video.load();
                document.body.style.overflow = '';
            }, 500);
        }

        /* --- Video hadisələri --- */
        video.addEventListener('play', syncUI);
        video.addEventListener('pause', syncUI);
        video.addEventListener('playing', () => showLoading(false));
        video.addEventListener('waiting', () => showLoading(true));
        video.addEventListener('loadeddata', () => showLoading(false));
        // link səhvdirsə / fayl R2-də yoxdursa yükləmə göstəricisi sonsuz fırlanmasın
        video.addEventListener('error', () => {
            if (isOpen() && video.getAttribute('src')) showLoading(false);
        });
        video.addEventListener('loadedmetadata', () => {
            if (durTime) durTime.textContent = fmt(video.duration);
        });
        video.addEventListener('timeupdate', () => {
            const percent = video.duration ? (video.currentTime / video.duration) * 100 : 0;
            if (played) played.style.width = percent + '%';
            if (slider) slider.value = percent;
            if (curTime) curTime.textContent = fmt(video.currentTime);
        });

        /* --- Düymələr --- */
        video.addEventListener('click', toggle);
        if (playBtn) playBtn.addEventListener('click', toggle);
        if (modalBtn) modalBtn.addEventListener('click', toggle);
        if (rewindBtn) rewindBtn.addEventListener('click', (e) => { e.stopPropagation(); video.currentTime -= 5; });
        if (forwardBtn) forwardBtn.addEventListener('click', (e) => { e.stopPropagation(); video.currentTime += 5; });
        if (closeBtn) closeBtn.addEventListener('click', closeModal);

        if (slider) {
            slider.addEventListener('input', function (e) {
                e.stopPropagation();
                if (video.duration) video.currentTime = (this.value / 100) * video.duration;
            });
        }

        if (volume) {
            volume.addEventListener('input', function (e) {
                e.stopPropagation();
                video.volume = this.value / 100;
            });
        }

        // Tam ekran: masaüstü, Android və iPhone üçün
        //  - standart API, webkit prefiksi, iPhone Safari üçün videonun öz tam ekranı
        const fsActive = () => document.fullscreenElement || document.webkitFullscreenElement ||
            video.webkitDisplayingFullscreen;

        const exitFs = () => {
            try {
                if (document.exitFullscreen && document.fullscreenElement) document.exitFullscreen();
                else if (document.webkitExitFullscreen && document.webkitFullscreenElement) document.webkitExitFullscreen();
                else if (video.webkitExitFullscreen && video.webkitDisplayingFullscreen) video.webkitExitFullscreen();
            } catch (err) { /* səssiz */ }
        };

        const enterNative = () => {
            try {
                if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
            } catch (err) { console.log('Fullscreen error:', err); }
        };

        const enterFs = () => {
            try {
                if (video.requestFullscreen) {
                    const r = video.requestFullscreen();
                    if (r && r.catch) r.catch(enterNative);
                } else if (video.webkitRequestFullscreen) {
                    video.webkitRequestFullscreen();
                } else {
                    enterNative();
                }
            } catch (err) {
                enterNative();
            }
        };

        if (fsBtn) {
            fsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (fsActive()) exitFs(); else enterFs();
            });
        }

        /* --- 3 saniyə toxunulmasa panel gizlənir --- */
        box.addEventListener('mousemove', activity);
        box.addEventListener('click', activity);
        box.addEventListener('touchstart', activity, { passive: true });

        /* --- Klaviatura --- */
        document.addEventListener('keydown', (e) => {
            if (!isOpen()) return;
            if (e.key === 'Escape') closeModal();
            if (e.key === ' ') { e.preventDefault(); toggle(); }
            if (e.key === 'ArrowLeft') video.currentTime -= 5;
            if (e.key === 'ArrowRight') video.currentTime += 5;
        });

        /* --- "play" yazısına klik → modal açılır --- */
        document.addEventListener('click', (e) => {
            const link = e.target.closest('.poster-play[data-video]');
            if (!link) return;
            e.preventDefault();
            openModal(link.dataset.video, link.dataset.title);
        });

        modalApi.open = openModal;
        modalApi.isOpen = isOpen;

        syncUI();
    }

    // Film kartına klik → ümumi modalı açır
    function openClip(index) {
        const clip = (window.BTS_CLIPS || [])[index];
        if (!clip) return;
        modalApi.open(clip.video, clip.title);
    }


    /* ============================================================
       HEADER LOQO: video bitəndən 12 saniyə sonra yenidən oynayır,
       yüklənməsə PNG loqoya qayıdır (contact/about ilə eyni)
       ============================================================ */

    function initHeaderLogo() {
        const v = document.querySelector('.center-logo .logo-video');
        if (!v) return;

        let timer = null;

        const fallbackToImage = () => {
            if (!v.parentNode) return;
            clearTimeout(timer);
            const img = document.createElement('img');
            img.className = 'logo-img';
            img.src = '../photos/CineChord.png';
            img.alt = 'Cine Chord Logo';
            img.style.opacity = 1;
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

        if (!prefersReducedMotion) {
            v.addEventListener('ended', () => {
                clearTimeout(timer);
                timer = setTimeout(replay, 12000);
            });
        }
    }


    /* ============================================================
       MENU DÜYMƏSİ: hover-də atomlardan yaranan xətt (home ilə eyni)
       ============================================================ */

    function initMenuAtoms() {
        const btn = document.querySelector('.hamburger');
        if (!btn || document.querySelector('canvas.hb-atoms')) return;
        // telefon/planşet (hover yoxdur): MENU / CLOSE altındakı atom xətti göstərilmir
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


    /* ============================================================
       ATOM KİMLİYİ — yalnız "play" və kənardakı başlıq yazıları
       ------------------------------------------------------------
       1) Video paneli tam yerinə oturanda yazılar atomlardan yaranır:
          atomlar ekranın kənarlarından axıb hərflərə yığılır, hərf
          xətləri çəkilir, sonra yazı özü görünür.
       2) Hover: kursor yazıya yaxınlaşanda hərflərin kənarından xətlər
          keçir, ətrafda atomlar üzə çıxıb iki yana yarılır.
       ============================================================ */

    function initStageAtoms() {

        if (prefersReducedMotion) return;

        const stage = document.getElementById('cineStage');
        const panels = Array.from(document.querySelectorAll('.video-panel'));
        if (!stage || !panels.length) return;

        const SEL = ['.poster-brand', '.poster-sub', '.poster-play'];
        const panelEls = (p) => SEL.map(s => p.querySelector(s)).filter(Boolean);
        const showAll = () => panels.forEach(p => panelEls(p).forEach(e => { e.style.opacity = ''; }));

        try {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const TAU = Math.PI * 2;
            const c01 = v => Math.max(0, Math.min(1, v));
            const sst = v => v * v * (3 - 2 * v);
            const damp = (k, dt) => 1 - Math.exp(-k * dt);
            const rnd = (a, b) => a + Math.random() * (b - a);

            const cv = document.createElement('canvas');
            cv.setAttribute('aria-hidden', 'true');
            cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;display:block;z-index:15;';
            document.body.appendChild(cv);
            const cx = cv.getContext('2d');
            let W = 0, H = 0;
            const fit = () => {
                W = window.innerWidth; H = window.innerHeight;
                // telefonda 100vh ünvan çubuğu daxil hündürlükdür (innerHeight-dan böyük) və canvas-ı
                // uzadıb atomları yazıdan aşağı salırdı: ölçünü piksellə, innerHeight-a bərabər veririk
                cv.style.width = W + 'px'; cv.style.height = H + 'px';
                cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
                cx.setTransform(dpr, 0, 0, dpr, 0, 0);
            };
            fit();

            const oc = document.createElement('canvas');
            const o = oc.getContext('2d', { willReadFrequently: true });
            const rg = document.createRange();

            // başlanğıcda bütün yazılar gizli — atomlar yaradanda görünəcək
            panels.forEach(p => panelEls(p).forEach(e => { e.style.opacity = '0'; }));

            /* ---- hərf ölçüləri (ekran koordinatları) ---- */
            const measureEl = (el) => {
                const node = el.firstChild;
                if (!node || node.nodeType !== 3) return null;
                const cs = getComputedStyle(el);
                // panelin içi (video-panel-inner) scroll zamanı 1.15 → 1 arası scale olunur;
                // hərflər canvas-da eyni miqyasda çəkilsin deyə həmin miqyası hesablayırıq
                const inner = el.closest('.video-panel-inner');
                let sc = 1;
                if (inner && inner.offsetHeight) {
                    sc = inner.getBoundingClientRect().height / inner.offsetHeight;
                    if (!(sc > 0.5 && sc < 2)) sc = 1;
                }
                const f = (parseFloat(cs.fontSize) || 20) * sc;
                const font = (cs.fontStyle || 'normal') + ' ' + (cs.fontWeight || 600) + ' ' + f + 'px ' + cs.fontFamily;
                o.font = font;
                const m = o.measureText('H');
                const asc = m.fontBoundingBoxAscent || f * 0.8, dsc = m.fontBoundingBoxDescent || f * 0.2;
                const up = cs.textTransform === 'uppercase';
                const txt = node.nodeValue;
                const chars = [];
                let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, sw = 0;
                for (let i = 0; i < txt.length; i++) {
                    const ch = txt.charAt(i);
                    if (/\s/.test(ch)) continue;
                    rg.setStart(node, i); rg.setEnd(node, i + 1);
                    const r = rg.getBoundingClientRect();
                    if (!r.width) continue;
                    chars.push({ ch: up ? ch.toUpperCase() : ch, x: r.left, y: r.top, w: r.width, h: r.height });
                    x0 = Math.min(x0, r.left); x1 = Math.max(x1, r.right);
                    y0 = Math.min(y0, r.top); y1 = Math.max(y1, r.bottom); sw += r.width;
                }
                if (!chars.length) return null;
                chars.forEach(c => { c.by = c.y + (c.h - (asc + dsc)) / 2 + asc; });
                return { el, font, f, chars, x0, x1, y0, y1, R: Math.max(75, Math.min(200, sw / chars.length * 2.2)) };
            };

            /* ---- yaranma ---- */
            let actIdx = -1, wr = null, done = false;
            const sampleTargets = (items) => {
                oc.width = W; oc.height = H;
                o.clearRect(0, 0, W, H); o.fillStyle = '#fff'; o.textBaseline = 'alphabetic';
                const pts = [];
                items.forEach(it => {
                    o.font = it.font;
                    it.chars.forEach(c => o.fillText(c.ch, c.x, c.by));
                    const step = Math.max(3, Math.round(it.f / 14));
                    it.chars.forEach(c => {
                        const x0 = Math.max(0, Math.floor(c.x)), y0 = Math.max(0, Math.floor(c.y));
                        const x1 = Math.min(W, Math.ceil(c.x + c.w)), y1 = Math.min(H, Math.ceil(c.y + c.h));
                        const ww = x1 - x0, hh = y1 - y0;
                        if (ww < 1 || hh < 1) return;
                        const d = o.getImageData(x0, y0, ww, hh).data;
                        for (let y = 0; y < hh; y += step) for (let x = 0; x < ww; x += step)
                            if (d[(y * ww + x) * 4 + 3] > 128) pts.push({ tx: x0 + x + rnd(-1, 1), ty: y0 + y + rnd(-1, 1), f: it.f });
                    });
                });
                return pts;
            };

            const startAssembly = (panel) => {
                const items = panelEls(panel).map(measureEl).filter(Boolean);
                if (!items.length) { panelEls(panel).forEach(e => { e.style.opacity = ''; }); return; }
                const targets = sampleTargets(items);
                if (!targets.length) { panelEls(panel).forEach(e => { e.style.opacity = ''; }); return; }
                const n = Math.min(750, Math.max(220, targets.length));
                const at = Array.from({ length: n }, (_, ii) => {
                    const bp = targets[Math.floor(Math.random() * targets.length)];
                    const jr = bp.f * 0.1 * Math.sqrt(Math.random()), ja = Math.random() * TAU;
                    const tx = bp.tx + Math.cos(ja) * jr, ty = bp.ty + Math.sin(ja) * jr;
                    const side = Math.floor(Math.random() * 4);
                    const sx = side === 0 ? -30 : side === 1 ? W + 30 : Math.random() * W;
                    const sy = side === 2 ? -30 : side === 3 ? H + 30 : Math.random() * H;
                    const dx = tx - sx, dy = ty - sy, len = Math.hypot(dx, dy) || 1, bend = (Math.random() - .5) * 0.8 * len;
                    return {
                        sx, sy, tx, ty, cx: (sx + tx) / 2 - dy / len * bend, cy: (sy + ty) / 2 + dx / len * bend,
                        delay: Math.random() * 0.5, dur: 0.8 + Math.random() * 0.5,
                        node: ii < 28, r: ii < 28 ? 1.0 + Math.random() * 1.1 : 0.7,
                        ph: Math.random() * TAU, fq: (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .9), wb: 6 + Math.random() * 16
                    };
                });
                wr = { t0: performance.now(), at, items, panel };
                done = false;
            };

            const pickActive = () => {
                let a = -1;
                for (let i = 0; i < panels.length; i++) {
                    const r = panels[i].getBoundingClientRect();
                    const vis = Math.min(r.bottom, H) - Math.max(r.top, 0);
                    if (r.top <= 2 && vis > H * 0.6) a = i;
                }
                return a;
            };

            /* ---- hover vəziyyəti ---- */
            const st = { px: -9999, py: -9999, out: true, sx: -9999, sy: -9999, mvx: 0, mvy: 0, en: 0, bt: 0, ct: 0, lastT: 0, lastX: 0, lastY: 0 };
            const HS = new Map();   // element -> { act, atoms, key }

            window.addEventListener('mousemove', e => {
                const nx = e.clientX, ny = e.clientY, nt = performance.now();
                if (st.lastT) {
                    const d = Math.max(8, nt - st.lastT) / 1000;
                    st.mvx += ((nx - st.lastX) / d - st.mvx) * 0.35; st.mvy += ((ny - st.lastY) / d - st.mvy) * 0.35;
                }
                st.lastT = nt; st.lastX = nx; st.lastY = ny; st.px = nx; st.py = ny; st.out = false;
            }, { passive: true });
            document.addEventListener('mouseleave', () => { st.out = true; });

            const strokeItem = (it, lw, dashes, ph, style) => {
                cx.font = it.font; cx.lineWidth = lw; cx.strokeStyle = style;
                dashes.forEach(([dash, off]) => {
                    cx.setLineDash(dash); cx.lineDashOffset = off(ph);
                    it.chars.forEach(c => cx.strokeText(c.ch, c.x, c.by));
                });
                cx.setLineDash([]);
            };
            const DASH = [[[28, 52], p => -p], [[9, 36], p => p * 0.7 + 30]];

            const buildField = (h, it) => {
                const key = Math.round(it.x0) + '|' + Math.round(it.y0) + '|' + Math.round(it.x1) + '|' + it.chars.length;
                if (h.key === key) return;
                h.key = key;
                const R = it.R, m = R * 0.85;
                const x0 = it.x0 - m, y0 = it.y0 - m * 0.7, w = (it.x1 - it.x0) + m * 2, hh = (it.y1 - it.y0) + m * 1.4;
                const cell = 26 * Math.max(0.35, R / 100), cols = Math.ceil(w / cell), rows = Math.ceil(hh / cell);
                h.atoms = [];
                for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
                    const k = Math.random();
                    const hx0 = x0 + (i + Math.random()) * cell, hy0 = y0 + (j + Math.random()) * cell;
                    const nd = Math.hypot((hx0 - (x0 + w / 2)) / (w / 2), (hy0 - (y0 + hh / 2)) / (hh / 2));
                    const ef = 1 - Math.min(1, Math.max(0, (nd - 0.42) / 0.58)), efs = ef * ef * (3 - 2 * ef);
                    if (efs < 0.03 || Math.random() > 0.35 + 0.65 * efs) continue;
                    h.atoms.push({
                        ef: efs, hx: hx0, hy: hy0,
                        r: k < 0.1 ? 2.0 + Math.random() * 1.2 : k < 0.4 ? 1.3 + Math.random() * 0.8 : 0.8 + Math.random() * 0.6,
                        ph: Math.random() * TAU, fq: (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .8), wb: 14 + Math.random() * 26,
                        w2: 0.5 + Math.random() * 1.1, p2: Math.random() * TAU,
                        g: .55 + Math.random() * .95, side: Math.random() < .5 ? -1 : 1,
                        tw: Math.random() * TAU, x: 0, y: 0, vx: 0, vy: 0, init: false, or: Math.random() < 0.12
                    });
                }
            };

            const drawHover = (it, h, dt) => {
                const R = it.R, act = h.act;
                const ph = st.ct + st.bt * 24;
                const gd = cx.createRadialGradient(st.sx, st.sy, 0, st.sx, st.sy, R * 1.5);
                gd.addColorStop(0, 'rgba(0,0,0,' + (0.6 * act) + ')'); gd.addColorStop(1, 'rgba(0,0,0,0)');
                strokeItem(it, 3.0, DASH, ph, gd);
                const g = cx.createRadialGradient(st.sx, st.sy, 0, st.sx, st.sy, R * 1.6);
                g.addColorStop(0, 'rgba(255,255,255,' + act + ')');
                g.addColorStop(0.6, 'rgba(255,255,255,' + (0.85 * act) + ')');
                g.addColorStop(1, 'rgba(255,255,255,0)');
                strokeItem(it, 1.3, DASH, ph, g);

                buildField(h, it);
                const pos = [], vr = R * 1.2;
                const spd = Math.hypot(st.mvx, st.mvy), ux = spd > 1 ? st.mvx / spd : 0, uy = spd > 1 ? st.mvy / spd : 0;
                const sm = Math.min(1, Math.max(0, (spd - 50) / 450));
                const K = 30, C = 5.2, steps = 2, hs = dt / steps, lim = R * 0.55;
                for (let n = 0; n < h.atoms.length; n++) {
                    const a = h.atoms[n];
                    const ang = st.bt * a.fq * 2.4 + a.ph, ang2 = st.bt * a.w2 * 1.7 + a.p2;
                    const gx = a.hx + Math.cos(ang) * a.wb + Math.cos(ang2) * a.wb * 0.45;
                    const gy = a.hy + Math.sin(ang * 1.13) * a.wb * 0.85 + Math.sin(ang2 * 0.8) * a.wb * 0.45;
                    if (!a.init) { a.x = gx; a.y = gy; a.vx = 0; a.vy = 0; a.init = true; }
                    const dc = Math.hypot(a.x - st.sx, a.y - st.sy), hm = Math.hypot(a.hx - st.sx, a.hy - st.sy);
                    if (dc > vr * 1.6 + 40 && hm > vr * 1.6 + 40 && Math.abs(a.vx) + Math.abs(a.vy) < 1) { a.x = gx; a.y = gy; continue; }
                    for (let s = 0; s < steps; s++) {
                        let ax = K * (gx - a.x) - C * a.vx, ay = K * (gy - a.y) - C * a.vy;
                        if (sm > 0) {
                            const px = a.x - st.sx, py = a.y - st.sy, proj = px * ux + py * uy;
                            let lx = px - proj * ux, ly = py - proj * uy, lm = Math.hypot(lx, ly);
                            if (lm < 2) { lx = -uy * a.side; ly = ux * a.side; lm = 1; }
                            lx /= lm; ly /= lm;
                            const t = Math.max(0, Math.min(1, (proj + 0.35 * R) / (0.9 * R))), wf = t * t * (3 - 2 * t);
                            const wp = 1 - Math.min(1, lm / R), w = wf * (0.35 + 0.65 * wp) * sm * a.g;
                            ax += lx * spd * 4 * w + ux * spd * 0.8 * w * wp; ay += ly * spd * 4 * w + uy * spd * 0.8 * w * wp;
                        }
                        a.vx += ax * hs; a.vy += ay * hs;
                        const vm = Math.hypot(a.vx, a.vy);
                        if (vm > 900) { a.vx *= 900 / vm; a.vy *= 900 / vm; }
                        a.x += a.vx * hs; a.y += a.vy * hs;
                    }
                    const ex = a.x - gx, ey = a.y - gy, el2 = Math.hypot(ex, ey);
                    if (el2 > lim) { a.x = gx + ex / el2 * lim; a.y = gy + ey / el2 * lim; }
                    const dv = Math.hypot(a.x - st.sx, a.y - st.sy) / vr;
                    if (dv >= 1) continue;
                    const v = 1 - dv, vis = v * v * (3 - 2 * v);
                    pos.push({ x: a.x, y: a.y, r: a.r * 1.1, or: a.or, al: Math.min(1, vis * 1.9) * a.ef * act * (0.88 + 0.12 * Math.sin(st.bt * 1.6 + a.tw)) });
                }
                cx.lineWidth = 0.7;
                const M = pos.length;
                for (let i = 0; i < M; i++) {
                    let b1 = -1, d1 = 1e9, b2 = -1, d2 = 1e9;
                    for (let j = 0; j < M; j++) {
                        if (j === i) continue;
                        const dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y, dd = dx * dx + dy * dy;
                        if (dd < d1) { d2 = d1; b2 = b1; d1 = dd; b1 = j; } else if (dd < d2) { d2 = dd; b2 = j; }
                    }
                    [[b1, d1], [b2, d2]].forEach(([bj, bd], k) => {
                        if (bj < 0 || bd > 5200 || (k === 1 && (i + bj) % 2)) return;
                        cx.strokeStyle = 'rgba(255,255,255,' + (0.9 * Math.min(pos[i].al, pos[bj].al) * (0.45 + 0.55 * (1 - Math.sqrt(bd) / 72))) + ')';
                        cx.beginPath(); cx.moveTo(pos[i].x, pos[i].y); cx.lineTo(pos[bj].x, pos[bj].y); cx.stroke();
                    });
                }
                pos.forEach(q => {
                    cx.fillStyle = (q.or ? 'rgba(255,165,0,' : 'rgba(255,255,255,') + Math.min(1, q.al) + ')';
                    cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, TAU); cx.fill();
                });
            };

            /* ---- əsas döngü ---- */
            let last = performance.now(), dirty = false;
            const resetOthers = (keep) => panels.forEach((p, i) => { if (i !== keep) panelEls(p).forEach(e => { e.style.opacity = '0'; }); });

            function tick(now) {
                const dt = Math.min(0.05, (now - last) / 1000); last = now;
                const modal = document.getElementById('previewContainer');
                const modalOpen = modal && modal.classList.contains('active');

                if (dirty) { cx.clearRect(0, 0, W, H); dirty = false; }

                const a = pickActive();
                if (a !== actIdx) {
                    actIdx = a; wr = null; done = false;
                    HS.clear();
                    resetOthers(a);
                    if (a >= 0) startAssembly(panels[a]);
                }

                if (!modalOpen && a >= 0) {
                    cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round'; cx.lineCap = 'round';

                    if (wr) {
                        const el = (now - wr.t0) / 1000;
                        const L0 = 0.35, Ld = 1.1, L1 = L0 + Ld;
                        const gr = sst(c01((el - L0) / 0.9));
                        const sa = sst(c01((el - L1 + 0.2) / 0.4));
                        const se = sst(c01((el - L1 + 0.1) / 0.6));
                        const atomA = 1 - sa;
                        const pts = [], dots = [];
                        if (atomA > 0.01) wr.at.forEach(p => {
                            const u = (el - p.delay) / p.dur;
                            if (u <= 0) return;
                            const k = u >= 1 ? 1 : 1 - Math.pow(1 - u, 4), q = 1 - k;
                            let x = q * q * p.sx + 2 * q * k * p.cx + k * k * p.tx;
                            let y = q * q * p.sy + 2 * q * k * p.cy + k * k * p.ty;
                            const ang = el * p.fq + p.ph, oo = k * k;
                            x += Math.cos(ang) * p.wb * oo; y += Math.sin(ang * 1.13) * p.wb * 0.8 * oo;
                            if (p.node) pts.push({ x, y, r: p.r, al: Math.min(1, u * 4) * atomA });
                            else dots.push(x, y, p.r);
                        });
                        cx.lineWidth = 0.7;
                        for (let i = 0; i < pts.length; i++) {
                            let b1 = -1, d1 = 1e9;
                            for (let j = 0; j < pts.length; j++) {
                                if (j === i) continue;
                                const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, dd = dx * dx + dy * dy;
                                if (dd < d1) { d1 = dd; b1 = j; }
                            }
                            if (b1 < 0 || d1 > 30000) continue;
                            cx.strokeStyle = 'rgba(255,255,255,' + (0.7 * Math.min(pts[i].al, pts[b1].al) * (0.4 + 0.6 * (1 - Math.sqrt(d1) / 175))) + ')';
                            cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[b1].x, pts[b1].y); cx.stroke();
                        }
                        if (dots.length) {
                            cx.fillStyle = 'rgba(255,255,255,' + (0.85 * atomA) + ')';
                            cx.beginPath();
                            for (let i = 0; i < dots.length; i += 3) cx.rect(dots[i] - dots[i + 2], dots[i + 1] - dots[i + 2], dots[i + 2] * 2, dots[i + 2] * 2);
                            cx.fill();
                        }
                        pts.forEach(q => {
                            cx.fillStyle = 'rgba(255,255,255,' + Math.min(1, q.al) + ')';
                            cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, TAU); cx.fill();
                        });
                        if (el > L0) {
                            const ga = sst(c01((el - L0) / 0.8)), lineA = 1 - se;
                            wr.items.forEach(it => strokeItem(it, 1.3, [[[22 * gr + 1, 52], p => -p], [[9 * gr + 1, 36], p => p * 0.7 + 30]], st.ct,
                                'rgba(255,255,255,' + (0.95 * lineA * ga) + ')'));
                        }
                        st.ct += dt * 24;
                        wr.items.forEach(it => { it.el.style.opacity = se.toFixed(3); });
                        dirty = true;
                        if (el > L1 + 0.8) {
                            wr.items.forEach(it => { it.el.style.opacity = ''; });
                            wr = null; done = true;
                        }
                    }

                    /* hover — yazılar yaranandan sonra */
                    const sp = Math.hypot(st.mvx, st.mvy);
                    if (now - st.lastT > 90) { st.mvx *= Math.exp(-4 * dt); st.mvy *= Math.exp(-4 * dt); }
                    const target = Math.min(3, sp / 450);
                    st.en += (target - st.en) * damp(target > st.en ? 3.6 : 1.5, dt);
                    st.ct += dt * (st.en * 160);
                    st.bt += dt * (0.085 + st.en * 0.7);
                    if (st.sx < -9000) { st.sx = st.px; st.sy = st.py; }
                    st.sx += (st.px - st.sx) * damp(14, dt); st.sy += (st.py - st.sy) * damp(14, dt);

                    if (done) {
                        panelEls(panels[a]).forEach(el => {
                            let h = HS.get(el);
                            if (!h) { h = { act: 0, atoms: [], key: '' }; HS.set(el, h); }
                            let want = 0;
                            const r = el.getBoundingClientRect();
                            const R = Math.max(75, Math.min(200, r.height * 2));
                            if (!st.out && st.px > -9000) {
                                const m = R * 0.45;
                                const dx = Math.max(r.left - st.px, 0, st.px - r.right), dy = Math.max(r.top - st.py, 0, st.py - r.bottom);
                                const p = Math.max(0, 1 - Math.hypot(dx, dy) / m);
                                want = p * p * (3 - 2 * p);
                            }
                            h.act += (want - h.act) * damp(5, dt);
                            if (h.act > 0.02) {
                                const it = measureEl(el);
                                if (it) { drawHover(it, h, dt); dirty = true; }
                            } else {
                                h.atoms.forEach(at => { at.init = false; });
                            }
                        });
                    }
                }
                requestAnimationFrame(tick);
            }

            let lastW = window.innerWidth, lastH = window.innerHeight;
            window.addEventListener('resize', () => {
                fit();
                // telefonda ünvan çubuğunun gizlənməsi kiçik resize yaradır: effekti yenidən başlatmırıq
                const big = window.innerWidth !== lastW || Math.abs(window.innerHeight - lastH) > 150;
                lastW = window.innerWidth; lastH = window.innerHeight;
                if (big) actIdx = -2;
            });
            requestAnimationFrame(tick);

        } catch (err) {
            console.warn('[CineChord] stage atoms', err);
            showAll();
        }
    }


    /* ============================================================
       SAFE RUN
       ============================================================ */

    function safeRun(fn) {
        try {
            fn();
        } catch (err) {
            console.error('[CineChord]', fn.name, err);
        }
    }


    /* ============================================================
       INIT
       ============================================================
       init() ASYNC-dir: əvvəlcə backend-dən item-lər yüklənir,
       hero panelləri və window.BTS_CLIPS qurulur, YALNIZ ONDAN SONRA
       digər modullar işə düşür.
       ============================================================ */

    // Fetch skript yüklənən kimi başlayır (DOMContentLoaded-i gözləmir)
    const itemsPromise = fetchBackstageItems();

    async function init() {

        // Dil seçimi backend-dən asılı deyil, dərhal başlayır
        const langReady = initLanguageSelector().catch((err) => {
            console.error('[CineChord] initLanguageSelector', err);
        });

        const items = await itemsPromise;

        buildStagePanels(items);
        buildClipsFromItems(items);

        // Dinamik yaradılan elementlər (məs. "play") də seçilmiş dildə olsun
        await langReady;
        applyTranslations(window.currentLang);

        safeRun(buildGallery);
        safeRun(initFilters);
        safeRun(initModal);
        safeRun(initCursor);
        safeRun(initHorizontalScroll);
        safeRun(initProgressBar);
        safeRun(initCineStage);
        safeRun(initHeaderLogo);
        safeRun(initMenuAtoms);
        safeRun(initStageAtoms);

        // Açılış animasiyası əvvəlki kimi, hər şey hazır olandan sonra başlayır
        runCountdown();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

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