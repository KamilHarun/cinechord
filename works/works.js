(function() {
    'use strict';

    // ============================================================
    // 0. GLOBAL DƏYİŞƏNLƏR & ELEMENTLƏR
    // ============================================================
    const BACKEND_URL = "https://cinechord-admin-production.up.railway.app";
    const API_WORKS = `${BACKEND_URL}/api/works`;
    const UPLOADS_URL = `${BACKEND_URL}/uploads/`;
    const SHOWREEL_VIDEO_URL = "https://res.cloudinary.com/dwybvusv6/video/upload/f_mp4,q_auto,vc_auto/Works_Showreel_f6dwys.mp4";

    const SUPPORTED_LANGS = ['en', 'az', 'ru'];
    const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LOW = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || Math.min(window.innerWidth, window.innerHeight) < 600;
    const TAU = Math.PI * 2;

    // Əsas elementlər
    const container = document.getElementById('dynamic-projects-grid');
    const paginationContainer = document.getElementById('works-pagination');

    const WORKS_PER_PAGE = 6;
    let currentPage = 0;      // ekranda göstərilən səhifə
    let totalPages = 0;       // ekranda göstərilən tabın səhifə sayı
    let currentCategory = 'all';

    const loadingScreen = document.querySelector('.loading-screen');
    const pageTransition = document.querySelector('.page-transition');

    // Menu Elementlər
    const centerLogo = document.querySelector('.center-logo');

    // Video Modal Elementləri
    const previewContainer = document.getElementById('previewContainer');
    const previewVideo = document.getElementById('previewVideo');
    const previewTitleEl = document.getElementById('previewTitle');
    const closePreview = document.getElementById('closePreview');
    const modalPlayContainer = document.getElementById('modalPlayBtnContainer');
    const progressBarContainer = document.getElementById('progressBarContainer');
    const progressPlayed = document.getElementById('progressPlayed');
    const currentTimeEl = document.getElementById('currentTime');
    const durationTimeEl = document.getElementById('durationTime');
    const volumeSlider = document.getElementById('volumeSlider');
    const rewindBtn = document.getElementById('rewindBtn');
    const forwardBtn = document.getElementById('forwardBtn');
    const fullscreenBtn = document.getElementById('fullscreenBtn');

    let activityTimeout = null;
    const INACTIVITY_DELAY = 3000; // 3 saniyə

    // Global translations object
    window.translations = null;
    window.currentLang = 'en';

    // ============================================================
    // 1. PAGE LOAD & TRANSITION
    // ============================================================
    // NOTE: Loading screen artıq burada sabit timeout ilə gizlənmir.
    // Onun gizlədilməsi init() funksiyasında, works datası hazır
    // olandan SONRA hideLoadingScreen() ilə edilir (bax: bölmə 12).

    if (pageTransition) {
        setTimeout(() => {
            pageTransition.classList.add('page-loaded');
        }, 100);
    }

    function hideLoadingScreen() {
        if (loadingScreen) {
            loadingScreen.style.opacity = '0';
            setTimeout(() => {
                loadingScreen.style.display = 'none';
            }, 500);
        }
        // loading screen gedəndə header loqosu oynamağa başlasın
        document.body.classList.add('wk-go');
        try { initHeroIntro(); } catch (err) { document.body.classList.add('wk-done'); }
        window.dispatchEvent(new Event('cinechord:reveal'));
    }

    // ============================================================
    // 1b. HEADER LOGO - hərəkətli video (home səhifəsindəki kimi)
    // ------------------------------------------------------------
    // - Loading screen gedəndə ilk dəfə oynayır
    // - Video bitəndən sonra LOGO_INTERVAL ms gözləyib yenidən oynayır
    // - Video yüklənməsə, PNG loqoya qayıdır
    // ============================================================
    const LOGO_INTERVAL = 12000; // 12 saniyə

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

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let started = false;
        const start = () => {
            if (started) return;
            started = true;
            replay();
            if (!reduceMotion) {
                v.addEventListener('ended', () => {
                    clearTimeout(timer);
                    timer = setTimeout(replay, LOGO_INTERVAL);
                });
            }
        };

        window.addEventListener('cinechord:reveal', start);
        setTimeout(start, 9000); // ehtiyat vaxtı
    }

    // ============================================================
    // 2. HERO VIDEO INIT
    // ============================================================
    function initHeroVideo() {
        const heroBg = document.querySelector('.hero-bg');
        if (!heroBg) {
            console.warn('hero-bg element not found');
            return;
        }

        const video = document.createElement('video');
        video.src = SHOWREEL_VIDEO_URL;
        video.autoplay = true;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.setAttribute('playsinline', 'true');
        video.setAttribute('webkit-playsinline', 'true');
        video.style.position = "absolute";
        video.style.top = "0";
        video.style.left = "0";
        video.style.width = "100%";
        video.style.height = "100%";
        video.style.objectFit = "cover";
        video.style.zIndex = "-1";

        video.addEventListener('error', (e) => {
            console.error('Hero video loading error:', e, video.error);
        });

        video.play().catch((error) => {
            console.warn('Hero video autoplay failed:', error);
        });

        heroBg.appendChild(video);
    }

    // ============================================================
    // 3. TRANSLATION SYSTEM (EN / AZ / RU)
    // ============================================================

    // Həm fallback, həm də works.json-da çatışmayan açarları doldurmaq üçün
    const DEFAULT_TRANSLATIONS = {
        en: {
            menu: "MENU", close: "CLOSE", home: "HOME", work: "WORK", service: "SERVICE",
            archive: "ARCHIVE", backstage: "BACKSTAGE", about: "ABOUT", contact: "CONTACT",
            works: "WORKS", scroll: "Scroll", all: "ALL", films: "FILMS", commercial: "COMMERCIAL",
            clips: "CLIPS", play: "PLAY", view_all_works: "VIEW ALL WORKS", open_archive: "OPEN ARCHIVE",
            address: "ADDRESS", city: "Baku, Azerbaijan", get_in_touch: "GET IN TOUCH", follow_us: "FOLLOW US",
            copyright: "© 2025 CINE CHORD. ALL RIGHTS RESERVED.",
            language: "Language", page_title: "Cine Chord — Works",
            no_works: "No works found.", error_loading: "Error loading works.", retry: "Retry"
        },
        az: {
            menu: "MENYU", close: "BAĞLA", home: "ANA SƏHİFƏ", work: "İŞLƏR", service: "XİDMƏTLƏR",
            archive: "ARXİV", backstage: "KULİS", about: "HAQQIMIZDA", contact: "ƏLAQƏ",
            works: "İŞLƏR", scroll: "Sürüşdür", all: "HAMISI", films: "FİLMLƏR", commercial: "REKLAM",
            clips: "KLİPLƏR", play: "BAŞLAT", view_all_works: "BÜTÜN İŞLƏRƏ BAX", open_archive: "ARXİVİ AÇ",
            address: "ÜNVAN", city: "Bakı, Azərbaycan", get_in_touch: "ƏLAQƏ SAXLAYIN", follow_us: "BİZİ İZLƏYİN",
            copyright: "© 2025 CINE CHORD. BÜTÜN HÜQUQLAR QORUNUR.",
            language: "Dil", page_title: "Cine Chord — İşlər",
            no_works: "İş tapılmadı.", error_loading: "İşlər yüklənərkən xəta baş verdi.", retry: "Yenidən cəhd et"
        },
        ru: {
            menu: "МЕНЮ", close: "ЗАКРЫТЬ", home: "ГЛАВНАЯ", work: "РАБОТЫ", service: "УСЛУГИ",
            archive: "АРХИВ", backstage: "ЗАКУЛИСЬЕ", about: "О НАС", contact: "КОНТАКТЫ",
            works: "РАБОТЫ", scroll: "Листайте", all: "ВСЕ", films: "ФИЛЬМЫ", commercial: "РЕКЛАМА",
            clips: "КЛИПЫ", play: "СМОТРЕТЬ", view_all_works: "СМОТРЕТЬ ВСЕ РАБОТЫ", open_archive: "ОТКРЫТЬ АРХИВ",
            address: "АДРЕС", city: "Баку, Азербайджан", get_in_touch: "СВЯЗАТЬСЯ С НАМИ", follow_us: "МЫ В СОЦСЕТЯХ",
            copyright: "© 2025 CINE CHORD. ВСЕ ПРАВА ЗАЩИЩЕНЫ.",
            language: "Язык", page_title: "Cine Chord — Работы",
            no_works: "Работы не найдены.", error_loading: "Не удалось загрузить работы.", retry: "Повторить"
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
            const response = await fetch('../lang/works.json');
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

        // Daxilində <span> olan başlıqlar (data-text də yenilənir)
        document.querySelectorAll('.title-main, .cta-text').forEach(el => {
            const key = el.getAttribute('data-key');
            if (key && t[key]) {
                const span = el.querySelector('span');
                if (span) span.textContent = t[key];
                el.setAttribute('data-text', t[key]);
            }
        });

        // Bütün digər sadə mətn elementləri (daxilində başqa element olmayan [data-key])
        // məs: scroll, kateqoriya düymələri, CTA düyməsi, footer yazıları, hamburger MENU, copyright
        document.querySelectorAll('[data-key]').forEach(el => {
            if (el.matches('.title-main, .cta-text, .fm-link')) return;
            if (el.closest('#mobileMenu, .mobile-menu')) return;
            if (el.children.length > 0) return;
            const key = el.getAttribute('data-key');
            if (key && t[key]) el.textContent = t[key];
        });

        // Tam ekran menyu linkləri (menu.js yaradırsa)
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

        // Kartlardakı play yazıları
        document.querySelectorAll('.play-text').forEach(el => {
            if (t.play) {
                el.textContent = t.play;
                el.setAttribute('data-text', t.play);
            }
        });

        // Səhifə başlığı və dil seçicisi aria
        if (t.page_title) document.title = t.page_title;
        const globeBtn = document.getElementById('langGlobeBtn');
        if (globeBtn && t.language) globeBtn.setAttribute('aria-label', t.language);

        // body class + html lang
        document.body.classList.remove('lang-en', 'lang-az', 'lang-ru');
        document.body.classList.add('lang-' + lang);
        document.documentElement.setAttribute('lang', lang);

        document.dispatchEvent(new CustomEvent('translationsApplied'));
        updateGlobalContactInfo();
        console.log('Translations applied for:', lang);
    }

    // ============================================================
    // 4. LANGUAGE SELECTOR
    // ============================================================

    function initLanguageSelector() {
        const langSelector = document.getElementById('langSelector');
        const langGlobeBtn = document.getElementById('langGlobeBtn');
        const langDropdown = document.getElementById('langDropdown');
        const langOptions = document.querySelectorAll('.lang-option');
        const currentLangText = document.getElementById('currentLangText');

        if (!langSelector || !langGlobeBtn) {
            console.log('Language selector elements not found!');
            return;
        }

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

        langGlobeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            langSelector.classList.toggle('active');
        });

        langOptions.forEach(option => {
            option.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();

                const lang = this.dataset.lang;

                if (this.classList.contains('active')) {
                    langSelector.classList.remove('active');
                    return;
                }

                langOptions.forEach(opt => opt.classList.remove('active'));
                this.classList.add('active');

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

        document.addEventListener('click', function(e) {
            if (langSelector && !langSelector.contains(e.target)) {
                langSelector.classList.remove('active');
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && previewContainer && previewContainer.classList.contains('active')) {
                closeVideoPreview();
            }
        });

        console.log('Language selector initialized successfully');
    }


    // ============================================================
    // 6. WORKS API & GRID
    // ============================================================

    function optimizeCloudinaryUrl(url) {
        if (!url) return '';
        url = url.replace('http://', 'https://');
        if (!url.includes('cloudinary.com')) return url;
        if (url.includes('/f_auto,q_auto,vc_auto/') || url.includes('/f_auto,q_auto/')) return url;

        const uploadIndex = url.indexOf('/video/upload/');
        if (uploadIndex === -1) {
            const imageUploadIndex = url.indexOf('/image/upload/');
            if (imageUploadIndex !== -1) {
                const before = url.substring(0, imageUploadIndex + '/image/upload/'.length);
                const after = url.substring(imageUploadIndex + '/image/upload/'.length);
                return `${before}f_auto,q_auto/${after}`;
            }
            return url;
        }

        const before = url.substring(0, uploadIndex + '/video/upload/'.length);
        const after = url.substring(uploadIndex + '/video/upload/'.length);
        return `${before}f_auto,q_auto,vc_auto/${after}`;
    }

    function getFullMediaUrl(path) {
        if (!path) return '';
        if (path.includes('r2.dev')) return path.replace('http://', 'https://');
        if (path.startsWith('http')) return optimizeCloudinaryUrl(path);

        let cleanPath = path;
        while (cleanPath.startsWith('/')) cleanPath = cleanPath.substring(1);
        if (cleanPath.startsWith('uploads/')) cleanPath = cleanPath.substring(8);

        const fullUrl = UPLOADS_URL + cleanPath;
        return optimizeCloudinaryUrl(fullUrl);
    }

    // ------------------------------------------------------------
    // VƏZİYYƏT (tab + səhifə)
    // ------------------------------------------------------------
    // Tab adları backend-dəki WorkGroup ilə eyni açarlardır (all/films/commercial/clips)
    // və HTML-dəki data-key ilə üst-üstə düşür. Filtr və səhifələmə TAM serverdə edilir.
    const VALID_CATEGORIES = ['all', 'films', 'commercial', 'clips'];
    const PAGE_EXIT_MS = 450;      // köhnə kartların çıxış müddəti
    const PAGE_EXIT_STAGGER = 35;  // kartlar arası gecikmə (ms)

    const wait = (ms) => new Promise(r => setTimeout(r, ms));

    // Admin panelindən gələn mətnlər HTML-ə yazılmazdan əvvəl təmizlənir
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));

    // view  = istifadəçinin İSTƏDİYİ vəziyyət (klikdən dərhal sonra)
    // render = ekranda həqiqətən göstərilən vəziyyət (cavab gələndən sonra)
    const view = { category: 'all', page: 0 };
    let renderedCategory = null;

    let loadSeq = 0;        // hər sorğuya nömrə: yalnız ƏN SON sorğunun nəticəsi tətbiq olunur
    let abortCtl = null;    // köhnə sorğu ləğv olunur

    function readStateFromUrl() {
        const q = new URLSearchParams(location.search);
        const c = (q.get('category') || 'all').toLowerCase();
        const p = parseInt(q.get('page'), 10);
        return {
            category: VALID_CATEGORIES.includes(c) ? c : 'all',
            page: Number.isFinite(p) && p > 1 ? p - 1 : 0
        };
    }

    function writeStateToUrl(push) {
        const q = new URLSearchParams();
        if (currentCategory !== 'all') q.set('category', currentCategory);
        if (currentPage > 0) q.set('page', String(currentPage + 1));
        const qs = q.toString();
        const url = location.pathname + (qs ? '?' + qs : '') + location.hash;
        try { history[push ? 'pushState' : 'replaceState'](null, '', url); } catch (e) { /* file:// və s. */ }
    }

    function setActiveTab(category) {
        document.querySelectorAll('.category-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.key === category);
        });
    }

    // ------------------------------------------------------------
    // API
    // ------------------------------------------------------------
    async function fetchWorks(category, page, signal) {
        const q = new URLSearchParams({ page: String(page), size: String(WORKS_PER_PAGE) });
        if (category !== 'all') q.set('category', category);
        const r = await fetch(`${API_WORKS}?${q}`, { signal });
        if (!r.ok) throw new Error('API ' + r.status);
        return r.json();
    }

    // ------------------------------------------------------------
    // KART
    // ------------------------------------------------------------
    function cardHTML(work, index) {
        const videoSrc = getFullMediaUrl(work.videoUrl);
        if (!videoSrc) return '';

        const posterSrc = getFullMediaUrl(work.thumbnailUrl);
        const hoverImageSrc = work.hoverImageUrl ? getFullMediaUrl(work.hoverImageUrl) : '';

        return `
            <div class="project-card ${hoverImageSrc ? 'has-hover-image' : ''}"
                 data-category="${esc(String(work.category || '').toLowerCase())}"
                 data-video-src="${esc(videoSrc)}"
                 data-title="${esc(work.title)}"
                 style="transition-delay: ${index * 0.07}s;">

                <div class="project-image-container">

                    <video muted loop playsinline class="project-video"
                           preload="metadata"
                           poster="${esc(posterSrc)}"
                           data-src="${esc(videoSrc)}#t=0.1">
                    </video>

                    ${hoverImageSrc
                        ? `<img class="project-hover-image" src="${esc(hoverImageSrc)}" alt="" loading="lazy">`
                        : ''}

                    <div class="card-overlay"></div>

                    <div class="card-info">
                        <h3 class="card-title">${esc(work.title)}</h3>
                        <p style="font-size: 12px; opacity: 0.7;">${esc(work.clientName)}</p>
                    </div>

                </div>
            </div>
        `;
    }

    function showMessage(text, withRetry) {
        container.style.minHeight = '';
        container.style.transition = '';
        container.innerHTML = `
            <p style="color:white; text-align:center; grid-column:1 / -1;">
                ${esc(text)}
                ${withRetry ? `<br><button type="button" data-retry
                    style="margin-top:16px; padding:10px 26px; background:none; color:#FFA500;
                           border:1px solid #FFA500; border-radius:30px; cursor:pointer;
                           font:inherit; letter-spacing:1px;">${esc(tr('retry', 'Retry'))}</button>` : ''}
            </p>
        `;
        const btn = container.querySelector('[data-retry]');
        if (btn) btn.addEventListener('click', () => loadWorks(view.category, view.page, { animate: false, history: 'none' }));
    }

    // ------------------------------------------------------------
    // YÜKLƏMƏ (tab / səhifə dəyişəndə də, ilk açılışda da bura gəlir)
    // opts: animate - kartlar animasiya ilə dəyişsin
    //       scroll  - Works bölməsinə sürüşsün (pagination üçün)
    //       history - 'push' | 'replace' | 'none'  (brauzer URL-i)
    // Bu funksiya heç vaxt xəta atmır.
    // ------------------------------------------------------------
    async function loadWorks(category, page, opts = {}) {
        if (!container) return;
        const { animate = false, scroll = false, history: hist = 'replace' } = opts;

        const seq = ++loadSeq;
        if (abortCtl) abortCtl.abort();
        abortCtl = new AbortController();

        view.category = category;
        view.page = page;
        setActiveTab(category);   // tab dərhal dəyişir, cavab gözlənilmir

        const oldCards = Array.from(container.querySelectorAll('.project-card'));
        const isSwap = animate && oldCards.length > 0;
        const startH = container.offsetHeight;

        try {
            const fetchPromise = fetchWorks(category, page, abortCtl.signal);
            fetchPromise.catch(() => {});   // seq yoxlaması ilə idarə olunur, "unhandled" olmasın

            if (isSwap) {
                // grid çökməsin, footer yerindən tərpənməsin
                container.style.minHeight = startH + 'px';
                if (scroll) scrollToWorks();

                // köhnə kartlar: yuxarı süzülüb solur + blur
                oldCards.forEach((card, i) => {
                    card.style.transition =
                        'opacity 0.5s ease, filter 0.5s ease, transform 0.6s cubic-bezier(0.76, 0, 0.24, 1)';
                    card.style.transitionDelay = (i * PAGE_EXIT_STAGGER) + 'ms';
                    card.style.opacity = '0';
                    card.style.filter = 'blur(10px)';
                    card.style.transform = 'translateY(-40px) scale(0.97)';
                });

                // fetch və çıxış animasiyası paralel gedir
                await Promise.all([fetchPromise, wait(PAGE_EXIT_MS + oldCards.length * PAGE_EXIT_STAGGER)]);
            }

            const data = await fetchPromise;
            if (seq !== loadSeq) return;   // arada daha yeni sorğu başlayıb

            const works = data.content || [];
            const total = data.totalPages || 0;

            // URL-dəki səhifə həddən böyükdürsə (məs. ?page=9) son səhifəyə keç
            if (page > 0 && page >= total) {
                return loadWorks(category, Math.max(total - 1, 0), { ...opts, history: 'replace' });
            }

            currentCategory = category;
            currentPage = page;
            totalPages = total;
            renderedCategory = category;
            if (hist === 'push') writeStateToUrl(true);
            else if (hist === 'replace') writeStateToUrl(false);

            container.innerHTML = '';

            if (works.length === 0) {
                showMessage(tr('no_works', 'No works found.'), false);
                renderPagination();
                return;
            }

            container.insertAdjacentHTML('beforeend', works.map(cardHTML).join(''));
            const newCards = container.querySelectorAll('.project-card');

            // grid hündürlüyü yeni səhifəyə yumşaq keçsin
            if (isSwap) {
                container.style.minHeight = '';
                const newH = container.offsetHeight;
                container.style.minHeight = startH + 'px';
                void container.offsetHeight;
                container.style.transition = 'min-height 0.9s cubic-bezier(0.16, 1, 0.3, 1)';
                container.style.minHeight = newH + 'px';
                setTimeout(() => {
                    if (seq !== loadSeq) return;
                    container.style.minHeight = '';
                    container.style.transition = '';
                }, 1000);
            }

            // Scroll reveal: yeni kartlar blur → aydın effekti ilə gəlir
            newCards.forEach(card => observer.observe(card));
            initLazyVideoLoading(container);
            attachHoverEffects(newCards);
            renderPagination();

        } catch (error) {
            if (error && error.name === 'AbortError') return;   // bilərəkdən ləğv olunub
            if (seq !== loadSeq) return;

            console.error('API Error:', error);
            showMessage(tr('error_loading', 'Error loading works.'), true);
            if (paginationContainer) paginationContainer.innerHTML = '';
        }
    }

    // ------------------------------------------------------------
    // PAGINATION
    // ------------------------------------------------------------
    function goToPage(p) {
        if (p < 0 || p >= totalPages || p === view.page) return;
        loadWorks(view.category, p, { animate: true, scroll: true, history: 'push' });
    }

    function renderPagination() {
        if (!paginationContainer) return;

        // Yalnız 1 səhifə varsa pagination göstərmə
        if (totalPages <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        // Düymələr artıq varsa: yenidən yaratma, yalnız vəziyyəti yenilə
        // (narıncı dairə transition ilə 1-dən 2-yə süzülür)
        const existing = paginationContainer.querySelectorAll('.pagination-btn');
        if (existing.length === totalPages + 2) {
            existing.forEach((btn, idx) => {
                if (btn.classList.contains('pagination-prev')) {
                    btn.disabled = currentPage === 0;
                } else if (btn.classList.contains('pagination-next')) {
                    btn.disabled = currentPage === totalPages - 1;
                } else {
                    btn.classList.toggle('active', idx - 1 === currentPage);
                }
            });
            return;
        }

        // İlk dəfə (və ya səhifə sayı dəyişəndə) qurulur
        paginationContainer.innerHTML = '';

        const prevButton = document.createElement('button');
        prevButton.className = 'pagination-btn pagination-prev';
        prevButton.textContent = '←';
        prevButton.setAttribute('aria-label', 'Previous page');
        prevButton.disabled = currentPage === 0;
        prevButton.addEventListener('click', () => goToPage(view.page - 1));
        paginationContainer.appendChild(prevButton);

        for (let i = 0; i < totalPages; i++) {
            const pageButton = document.createElement('button');
            pageButton.className = 'pagination-btn';
            if (i === currentPage) pageButton.classList.add('active');
            pageButton.textContent = i + 1;
            pageButton.addEventListener('click', () => goToPage(i));
            paginationContainer.appendChild(pageButton);
        }

        const nextButton = document.createElement('button');
        nextButton.className = 'pagination-btn pagination-next';
        nextButton.textContent = '→';
        nextButton.setAttribute('aria-label', 'Next page');
        nextButton.disabled = currentPage === totalPages - 1;
        nextButton.addEventListener('click', () => goToPage(view.page + 1));
        paginationContainer.appendChild(nextButton);
    }

    function scrollToWorks() {
        const worksSection = document.getElementById('works');
        if (!worksSection) return;

        const offset = 100;
        const top = worksSection.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
    }

    // ------------------------------------------------------------
    // TAB (HTML-dəki onclick="filterWorks('films', this)" bunu çağırır)
    // ------------------------------------------------------------
    window.filterWorks = function (category) {
        const c = String(category || 'all').toLowerCase();
        const next = VALID_CATEGORIES.includes(c) ? c : 'all';
        if (next === renderedCategory && next === view.category) return;   // eyni tab: heç nə etmə
        loadWorks(next, 0, { animate: true, history: 'push' });
    };

    // Brauzerin geri / irəli düymələri
    window.addEventListener('popstate', () => {
        const s = readStateFromUrl();
        loadWorks(s.category, s.page, { animate: true, history: 'none' });
    });

    // ✅ Videoları yalnız ekrana yaxınlaşanda yükləyir (tək observer).
    // Poster şəkli hər zaman dərhal görünür (qara ekran olmur),
    // əsl video faylı isə yalnız lazım olanda (scroll ilə) çəkilir.
    let lazyVideoObserver = null;

    function initLazyVideoLoading(root) {
        if (!lazyVideoObserver) {
            lazyVideoObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    const video = entry.target;
                    const src = video.getAttribute('data-src');
                    if (src && !video.src) {
                        video.src = src;
                        video.load();   // metadata/ilk kadr dərhal çəkilsin
                    }
                    lazyVideoObserver.unobserve(video);
                });
            }, {
                rootMargin: '200px 0px',   // ekrana çatmazdan ~200px əvvəl yüklənməyə başlasın
                threshold: 0.01
            });
        }
        root.querySelectorAll('.project-video[data-src]').forEach(v => lazyVideoObserver.observe(v));
    }

    // ✅ Hover zamanı bütün video yüklənməsin deyə, playback yalnız
    // ilk HOVER_PREVIEW_SECONDS saniyə ilə məhdudlaşdırılır.
    const HOVER_PREVIEW_SECONDS = 3;

    function attachHoverEffects(cards) {
        cards.forEach(card => {
            const video = card.querySelector('video');
            if (!video) return;

            let isHovering = false;

            video.addEventListener('timeupdate', () => {
                if (isHovering && video.currentTime >= HOVER_PREVIEW_SECONDS) {
                    video.currentTime = 0;
                }
            });

            card.addEventListener('mouseenter', () => {
                isHovering = true;
                // Video hələ lazy-load olunmayıbsa, hover-də boş qalmasın
                if (!video.src) {
                    const src = video.getAttribute('data-src');
                    if (src) video.src = src;
                }
                video.play().catch(() => {});
            });

            card.addEventListener('mouseleave', () => {
                isHovering = false;
                video.pause();
                video.currentTime = 0.1;
            });
        });
    }

    // ============================================================
    // 7. SCROLL REVEAL
    // ============================================================
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

    document.querySelectorAll('.hero-left-title, .hero-right-content, .scroll-down-arrow, .category-section, .main-footer').forEach(el => {
        el.classList.add('reveal-item');
        observer.observe(el);
    });

    // ============================================================
    // 8. VIDEO MODAL - YENİ PLAY/PAUSE İKONLARI İLƏ
    // ============================================================

    function formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    function handleUserActivity() {
        if(!previewContainer) return;
        previewContainer.classList.remove('user-inactive');
        clearTimeout(activityTimeout);
        if (previewVideo && !previewVideo.paused) {
            activityTimeout = setTimeout(() => {
                previewContainer.classList.add('user-inactive');
            }, INACTIVITY_DELAY);
        }
    }

    function openModal(videoSrc, title) {
        if (!videoSrc) return;
        if(previewTitleEl) previewTitleEl.textContent = title;

        previewContainer.style.display = 'flex';
        setTimeout(() => {
            previewContainer.classList.add('active');
        }, 10);

        previewVideo.src = videoSrc;
        previewVideo.preload = "auto";
        previewVideo.load();
    }

    function closeVideoPreview() {
        if(!previewContainer) return;
        if (typeof exitFullscreenSafe === 'function' && (document.fullscreenElement || document.webkitFullscreenElement)) {
            exitFullscreenSafe();
        }
        previewContainer.classList.remove('active');
        previewContainer.classList.add('is-paused');
        previewContainer.classList.remove('user-inactive');
        document.body.style.overflow = 'auto';

        setTimeout(() => {
            previewVideo.pause();
            previewVideo.currentTime = 0;
            previewVideo.removeAttribute('src');
            previewContainer.style.display = 'none';
        }, 500);
    }

    function togglePlay(e) {
        if(e) e.stopPropagation();
        previewVideo.paused ? previewVideo.play() : previewVideo.pause();
    }

    // ✅ Modal play/pause toggle (ikon dəyişməsi üçün)
    function toggleModalPlay() {
        const modalBtn = document.getElementById('modalPlayBtnContainer');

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

    // ✅ Play/Pause ikonlarını idarə et
    function updatePlayButtonUI() {
        const modalBtn = document.getElementById('modalPlayBtnContainer');
        const playIcon = document.getElementById('playIcon');
        const pauseIcon = document.getElementById('pauseIcon');

        if (previewVideo.paused) {
            if (playIcon) playIcon.style.display = 'block';
            if (pauseIcon) pauseIcon.style.display = 'none';
            previewContainer.classList.add('is-paused');
            previewContainer.classList.remove('user-inactive');
            clearTimeout(activityTimeout);

            if (modalBtn) {
                modalBtn.classList.remove('is-playing');
                modalBtn.classList.add('is-paused');
            }
        } else {
            if (playIcon) playIcon.style.display = 'none';
            if (pauseIcon) pauseIcon.style.display = 'block';
            previewContainer.classList.remove('is-paused');
            handleUserActivity();

            if (modalBtn) {
                modalBtn.classList.remove('is-paused');
                modalBtn.classList.add('is-playing');
            }
        }
    }

    // ✅ Video eventləri
    function initPlayPauseIcons() {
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

    document.addEventListener('click', (e) => {
        // Kartın istənilən yerinə klik (video, şəkil, overlay)
        const card = e.target.closest('.project-card');
        if (card) {
            e.preventDefault();
            openModal(card.getAttribute('data-video-src'), card.getAttribute('data-title'));
        }

        // ✅ Modal play button klik
        if (e.target.closest('#modalPlayBtnContainer')) {
            e.stopPropagation();
            toggleModalPlay();
        }

        if (e.target.closest('#playPauseBtn')) {
            e.stopPropagation();
            togglePlay();
        }
    });

    if (previewVideo) {
        previewVideo.addEventListener('click', togglePlay);
        previewVideo.addEventListener('play', updatePlayButtonUI);
        previewVideo.addEventListener('pause', updatePlayButtonUI);
        previewVideo.addEventListener('timeupdate', () => {
            if (previewVideo.duration) {
                const percent = (previewVideo.currentTime / previewVideo.duration) * 100;
                if(progressPlayed) progressPlayed.style.width = percent + '%';
                if(currentTimeEl) currentTimeEl.textContent = formatTime(previewVideo.currentTime);
            }
        });
        previewVideo.addEventListener('loadedmetadata', () => {
            if(durationTimeEl) durationTimeEl.textContent = formatTime(previewVideo.duration);
        });

        // ✅ Play/Pause ikonlarını init et
        initPlayPauseIcons();
    }

    if(closePreview) closePreview.onclick = closeVideoPreview;

    if(progressBarContainer) progressBarContainer.addEventListener('click', (e) => {
        const rect = progressBarContainer.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / progressBarContainer.clientWidth;
        if (previewVideo.duration) {
            previewVideo.currentTime = previewVideo.duration * percent;
        }
    });

    if (previewContainer) {
        ['mousemove', 'click'].forEach(evt => previewContainer.addEventListener(evt, handleUserActivity));
        // Mobil: mousemove yoxdur. Toxunuş kontrolları dərhal açsın ki, ilk toxunuş
        // gizli düymənin əvəzinə videoya düşməsin (tam ekran düyməsi buna görə "işləmirdi")
        previewContainer.addEventListener('touchstart', handleUserActivity, { passive: true });
    }

    if (rewindBtn) {
        rewindBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (previewVideo) {
                previewVideo.currentTime = Math.max(0, previewVideo.currentTime - 5);
            }
        });
    }

    if (forwardBtn) {
        forwardBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (previewVideo) {
                previewVideo.currentTime = Math.min(previewVideo.duration || 0, previewVideo.currentTime + 5);
            }
        });
    }

    if (volumeSlider) {
        volumeSlider.addEventListener('input', (e) => {
            if (previewVideo) {
                previewVideo.volume = e.target.value / 100;
            }
        });

        if (previewVideo) {
            volumeSlider.value = previewVideo.volume * 100;
        }
    }

    // ------------------------------------------------------------
    // Tam ekran: bütün brauzerlər üçün (Chrome/Firefox/Edge, Safari, iPhone)
    //  1) Əvvəl konteyner tam ekran olur (öz idarə düymələrimiz görünsün deyə)
    //  2) Alınmasa (iPhone Safari div-i tam ekran etmir) videonun öz tam ekranı açılır
    // ------------------------------------------------------------
    function getFullscreenElement() {
        return document.fullscreenElement || document.webkitFullscreenElement || null;
    }

    function exitFullscreenSafe() {
        try {
            if (document.exitFullscreen) {
                const p = document.exitFullscreen();
                if (p && p.catch) p.catch(() => {});
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
        } catch (err) { /* səssiz */ }
        // iPhone-un öz tam ekranı
        try {
            if (previewVideo && previewVideo.webkitDisplayingFullscreen && previewVideo.webkitExitFullscreen) {
                previewVideo.webkitExitFullscreen();
            }
        } catch (err) { /* səssiz */ }
    }

    // Videonun öz (native) tam ekranı - iPhone üçün yeganə yoldur
    function enterVideoFullscreen() {
        if (!previewVideo) return;
        try {
            if (previewVideo.webkitEnterFullscreen) {
                previewVideo.webkitEnterFullscreen();          // iPhone Safari
            } else if (previewVideo.requestFullscreen) {
                previewVideo.requestFullscreen().catch(() => {});
            } else if (previewVideo.webkitRequestFullscreen) {
                previewVideo.webkitRequestFullscreen();
            }
        } catch (err) {
            console.log('Fullscreen error:', err);
        }
    }

    function enterFullscreenSafe() {
        const el = previewContainer;
        const request = el && (el.requestFullscreen || el.webkitRequestFullscreen);

        if (!request) {                       // brauzer div-i tam ekran etmir
            enterVideoFullscreen();
            return;
        }
        try {
            const result = request.call(el);
            // Chrome/Firefox Promise qaytarır; rədd olunsa videoya keçirik
            if (result && typeof result.catch === 'function') {
                result.catch(() => enterVideoFullscreen());
            }
        } catch (err) {
            enterVideoFullscreen();
        }
    }

    if (fullscreenBtn) {
        fullscreenBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (getFullscreenElement() || (previewVideo && previewVideo.webkitDisplayingFullscreen)) {
                exitFullscreenSafe();
            } else {
                enterFullscreenSafe();
            }
        });
    }

    // Modal bağlananda tam ekrandan da çıx (ekranda ilişib qalmasın)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && getFullscreenElement()) exitFullscreenSafe();
    });

    // ============================================================
    // 9. GLOBAL NAVİQASİYA
    // ============================================================

    function setupNavLinks() {
        const internalLinks = document.querySelectorAll('a:not([href^="#"]):not([target="_blank"])');

        internalLinks.forEach(link => {
            if (link.closest('.mobile-menu')) return;

            link.addEventListener('click', function(e) {
                const href = this.getAttribute('href');

                if (href.startsWith('mailto') || href.startsWith('tel')) return;

                e.preventDefault();

                if (pageTransition) {
                    pageTransition.classList.remove('page-loaded');
                }

                setTimeout(() => {
                    window.location.href = href;
                }, 600);
            });
        });
    }

    // ============================================================
    // 10. GLOBAL CONTACT INFO UPDATER
    // ============================================================

    async function updateGlobalContactInfo() {
        try {
            const response = await fetch(`${BACKEND_URL}/api/about?lang=${window.currentLang}`);

            if (!response.ok) {
                console.error("Məlumat tapılmadı");
                return;
            }

            const data = await response.json();

            if (data.email) {
                const emailElements = document.querySelectorAll('.global-email');
                emailElements.forEach(el => {
                    const span = el.querySelector('span');
                    if (span) {
                        span.textContent = data.email;
                        span.setAttribute('data-text', data.email);
                    } else {
                        el.textContent = data.email;
                    }
                    el.href = `mailto:${data.email}`;
                });
            }

            if (data.phone) {
                const phoneElements = document.querySelectorAll('.global-phone');
                phoneElements.forEach(el => {
                    const span = el.querySelector('span');
                    if (span) {
                        span.textContent = data.phone;
                        span.setAttribute('data-text', data.phone);
                    } else {
                        el.textContent = data.phone;
                    }
                    const cleanPhone = data.phone.replace(/\s+/g, '');
                    el.href = `tel:${cleanPhone}`;
                });
            }

            if (data.address) {
                const addressElements = document.querySelectorAll('.global-address');
                addressElements.forEach(el => {
                    el.textContent = data.address;
                });
            }

        } catch (error) {
            console.error("Əlaqə məlumatları yenilənərkən xəta:", error);
        }
    }

    // ============================================================
    // 11. SCROLL HIDE/SHOW
    // ============================================================

    (function() {
        let lastScrollY = 0;
        let ticking = false;

        function handleScroll() {
            const currentScrollY = window.scrollY;

            const logo = document.querySelector('.center-logo');
            const hamburger = document.querySelector('.hamburger');
            const langSelector = document.querySelector('.lang-selector');

            if (currentScrollY > 100 && currentScrollY > lastScrollY) {
                if (logo) logo.classList.add('hide-on-scroll');
                if (hamburger) hamburger.classList.add('hide-on-scroll');
                if (langSelector) langSelector.classList.add('hide-on-scroll');
            }
            else if (currentScrollY < lastScrollY || currentScrollY < 100) {
                if (logo) logo.classList.remove('hide-on-scroll');
                if (hamburger) hamburger.classList.remove('hide-on-scroll');
                if (langSelector) langSelector.classList.remove('hide-on-scroll');
            }

            lastScrollY = currentScrollY;
            ticking = false;
        }

        function requestScrollTick() {
            if (!ticking) {
                window.requestAnimationFrame(handleScroll);
                ticking = true;
            }
        }

        window.addEventListener('scroll', requestScrollTick, { passive: true });

        console.log('✅ Scroll hide/show initialized!');
    })();


    // ============================================================
    // 11b. HOME-STİLİ HEADER: MENU düyməsi hover-də atom xətti
    // ============================================================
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
        const dpr = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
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
                r: i % 3 === 0 ? 1.9 : 1.2, ph: Math.random() * TAU, d: i / n * 0.35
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
                pts.forEach(q => { cx.fillStyle = 'rgba(255,255,255,' + q.al + ')'; cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, TAU); cx.fill(); });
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

    // ============================================================
    // 11c. İNERSİYALI SCROLL (avtomatik hissi)
    // ============================================================
    function initInertiaScroll() {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        if (REDUCE_MOTION) return;

        const EASE = 0.045, WHEEL = 1.5;
        const root = document.documentElement;
        root.style.scrollBehavior = 'auto';
        document.body.style.scrollBehavior = 'auto';

        let current = window.scrollY, target = current, raf = 0, last = 0;
        const maxY = () => Math.max(0, root.scrollHeight - window.innerHeight);
        const clamp = (v) => Math.min(Math.max(v, 0), maxY());

        function tick(now) {
            const dt = Math.min(now - last, 50);
            last = now;
            const diff = target - current;
            if (Math.abs(diff) < 0.4) { current = target; window.scrollTo(0, current); raf = 0; return; }
            current += diff * (1 - Math.pow(1 - EASE, dt / 16.667));
            window.scrollTo(0, current);
            raf = requestAnimationFrame(tick);
        }

        window.addEventListener('wheel', (e) => {
            if (e.ctrlKey) return;
            if (document.body.classList.contains('menu-is-open')) return;
            if (previewContainer && previewContainer.classList.contains('active')) return;
            if (e.target.closest && e.target.closest('.mobile-menu, .lang-dropdown, .preview-container')) return;
            e.preventDefault();
            if (!raf) { current = window.scrollY; target = current; }
            let dy = e.deltaY;
            if (e.deltaMode === 1) dy *= 32;
            else if (e.deltaMode === 2) dy *= window.innerHeight;
            target = clamp(target + dy * WHEEL);
            if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
        }, { passive: false });

        window.addEventListener('scroll', () => { if (!raf) current = target = window.scrollY; }, { passive: true });
        window.addEventListener('resize', () => { if (!raf) current = target = window.scrollY; });
    }

    // ============================================================
    // 11d. SCROLL EFEKTLƏRİ: yuxarı xətt, hero video parallax, ox
    // ============================================================
    function initScrollFx() {
        const bar = document.querySelector('.progress-bar-top');
        let ticking = false;
        const update = () => {
            ticking = false;
            const y = window.scrollY, vh = window.innerHeight;
            const max = Math.max(1, document.documentElement.scrollHeight - vh);
            if (bar) bar.style.width = Math.min(100, Math.max(0, y / max * 100)) + '%';
            if (REDUCE_MOTION || y > vh * 1.2) return;
            const hv = document.querySelector('.hero-bg video');
            if (hv) {
                hv.style.scale = '1.12';
                hv.style.translate = '0 ' + Math.min(vh * 0.06, y * 0.12).toFixed(1) + 'px';
            }
            const t = document.querySelector('.hero-left-title');
            const arrow = document.querySelector('.scroll-down-arrow');
            if (arrow) arrow.style.opacity = Math.max(0, 1 - y / (vh * 0.25)).toFixed(3);
            if (t) t.style.translate = '0 ' + (-y * 0.18).toFixed(1) + 'px';
        };
        const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
        window.addEventListener('scroll', req, { passive: true });
        window.addEventListener('resize', req);
        update();

        // Scroll oxu: kəskin tullanma yox, yumşaq sürüşmə
        const arrowLink = document.querySelector('.scroll-down-arrow');
        if (arrowLink) arrowLink.addEventListener('click', (e) => {
            e.preventDefault();
            const w = document.getElementById('works');
            if (!w) return;
            window.scrollTo({ top: w.getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' });
        });
    }

    // ============================================================
    // 11e. BAŞLIQ HOVER: yazının ətrafında atom sahəsi (WORKS, VIEW ALL WORKS)
    // ============================================================
    function initTitleAtoms() {
        if (REDUCE_MOTION || !window.matchMedia('(hover: hover)').matches) return;

        const targets = () => [
            document.querySelector('.hero-left-title .title-main span')
        ].filter(Boolean);
        if (!targets().length) return;

        const dpr = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
        const damp = (k, dt) => 1 - Math.exp(-k * dt);

        const cv = document.createElement('canvas');
        cv.setAttribute('aria-hidden', 'true');
        cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;display:block;z-index:15;';
        document.body.appendChild(cv);
        const cx = cv.getContext('2d');
        let W = 0, H = 0;
        const fit = () => {
            W = window.innerWidth; H = window.innerHeight;
            cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
            cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        fit();
        window.addEventListener('resize', fit);

        const oc = document.createElement('canvas');
        const o = oc.getContext('2d');
        const rg = document.createRange();

        const measureEl = (el) => {
            const node = el.firstChild;
            if (!node || node.nodeType !== 3) return null;
            const cs = getComputedStyle(el);
            const f = parseFloat(cs.fontSize) || 40;
            const font = (cs.fontStyle || 'normal') + ' ' + (cs.fontWeight || 900) + ' ' + f + 'px ' + cs.fontFamily;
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
                chars.push({ ch: up ? ch.toUpperCase() : ch, x: r.left, y: r.top, w: r.width, h: r.height, by: r.top + (r.height - (asc + dsc)) / 2 + asc });
                x0 = Math.min(x0, r.left); x1 = Math.max(x1, r.right); y0 = Math.min(y0, r.top); y1 = Math.max(y1, r.bottom); sw += r.width;
            }
            if (!chars.length) return null;
            return { font, f, chars, x0, x1, y0, y1, R: Math.max(70, Math.min(260, sw / chars.length * 1.8)) };
        };

        const st = { px: -9999, py: -9999, out: true, sx: -9999, sy: -9999, mvx: 0, mvy: 0, vx: 0, vy: 0, en: 0, bt: 0, ct: 0, lastT: 0, lastX: 0, lastY: 0 };
        const HS = new Map();
        const DASH = [[[56, 105], p => -p], [[18, 70], p => p * 0.7 + 60]];
        let run = false, last = performance.now(), dirty = false;

        window.addEventListener('mousemove', e => {
            const nx = e.clientX, ny = e.clientY, nt = performance.now();
            if (st.lastT) {
                const d = Math.max(8, nt - st.lastT) / 1000;
                st.mvx += ((nx - st.lastX) / d - st.mvx) * 0.15; st.mvy += ((ny - st.lastY) / d - st.mvy) * 0.15;
            }
            st.lastT = nt; st.lastX = nx; st.lastY = ny; st.px = nx; st.py = ny; st.out = false;
            if (!run) { run = true; last = performance.now(); requestAnimationFrame(tick); }
        }, { passive: true });
        document.addEventListener('mouseleave', () => { st.out = true; });

        const strokeItem = (it, lw, ph, style) => {
            cx.font = it.font; cx.lineWidth = lw; cx.strokeStyle = style;
            DASH.forEach(([dash, off]) => {
                cx.setLineDash(dash); cx.lineDashOffset = off(ph);
                it.chars.forEach(c => cx.strokeText(c.ch, c.x, c.by));
            });
            cx.setLineDash([]);
        };

        const buildField = (h, it) => {
            const key = Math.round(it.x1 - it.x0) + '|' + Math.round(it.y1 - it.y0) + '|' + it.chars.length;
            if (h.key === key) return;
            h.key = key;
            const R = it.R, m = R * 0.85;
            const x0 = -m, y0 = -m * 0.7, w = (it.x1 - it.x0) + m * 2, hh = (it.y1 - it.y0) + m * 1.4;
            const cell = 31 * Math.max(0.35, R / 127), cols = Math.ceil(w / cell), rows = Math.ceil(hh / cell);
            h.atoms = [];
            for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
                const k = Math.random();
                const hx0 = x0 + (i + Math.random()) * cell, hy0 = y0 + (j + Math.random()) * cell;
                const nd = Math.hypot((hx0 - (x0 + w / 2)) / (w / 2), (hy0 - (y0 + hh / 2)) / (hh / 2));
                const ef = 1 - Math.min(1, Math.max(0, (nd - 0.42) / 0.58)), efs = ef * ef * (3 - 2 * ef);
                if (efs < 0.03 || Math.random() > 0.35 + 0.65 * efs) continue;
                h.atoms.push({
                    ef: efs, hx: hx0, hy: hy0,
                    r: k < 0.1 ? 2.2 + Math.random() * 1.3 : k < 0.4 ? 1.4 + Math.random() * 0.9 : 0.8 + Math.random() * 0.7,
                    ph: Math.random() * TAU, fq: (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .8), wb: 20 + Math.random() * 34,
                    w2: 0.5 + Math.random() * 1.1, p2: Math.random() * TAU,
                    g: .55 + Math.random() * .95, side: Math.random() < .5 ? -1 : 1,
                    tw: Math.random() * TAU, x: 0, y: 0, vx: 0, vy: 0, init: false, or: Math.random() < 0.14
                });
            }
        };

        const drawHover = (it, h, dt) => {
            const R = it.R, act = h.act, ph = st.ct + st.bt * 24;
            const g = cx.createRadialGradient(st.sx, st.sy, 0, st.sx, st.sy, R * 1.6);
            g.addColorStop(0, 'rgba(255,255,255,' + act + ')');
            g.addColorStop(0.6, 'rgba(255,255,255,' + (0.85 * act) + ')');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            strokeItem(it, 1.5, ph, g);

            buildField(h, it);
            const ox = it.x0, oy = it.y0, sxr = st.sx - ox, syr = st.sy - oy;
            const pos = [], vr = R * 1.2;
            const spd = Math.min(700, Math.hypot(st.vx, st.vy)), ux = spd > 1 ? st.vx / Math.hypot(st.vx, st.vy) : 0, uy = spd > 1 ? st.vy / Math.hypot(st.vx, st.vy) : 0;
            const sm = Math.min(0.2, Math.max(0, (spd - 120) / 2200)) * act * act * act;
            const K = 30, C = 5.2, steps = 2, hs = dt / steps, lim = R * 0.55;
            for (let n = 0; n < h.atoms.length; n++) {
                const a = h.atoms[n];
                const ang = st.bt * a.fq * 2.4 + a.ph, ang2 = st.bt * a.w2 * 1.7 + a.p2;
                const gx = a.hx + Math.cos(ang) * a.wb + Math.cos(ang2) * a.wb * 0.45;
                const gy = a.hy + Math.sin(ang * 1.13) * a.wb * 0.85 + Math.sin(ang2 * 0.8) * a.wb * 0.45;
                if (!a.init) { a.x = gx; a.y = gy; a.vx = 0; a.vy = 0; a.init = true; }
                const dc = Math.hypot(a.x - sxr, a.y - syr), hm = Math.hypot(a.hx - sxr, a.hy - syr);
                if (dc > vr * 1.6 + 40 && hm > vr * 1.6 + 40 && Math.abs(a.vx) + Math.abs(a.vy) < 1) { a.x = gx; a.y = gy; continue; }
                for (let s = 0; s < steps; s++) {
                    let ax = K * (gx - a.x) - C * a.vx, ay = K * (gy - a.y) - C * a.vy;
                    if (sm > 0) {
                        const px = a.x - sxr, py = a.y - syr, proj = px * ux + py * uy;
                        let lx = px - proj * ux, ly = py - proj * uy, lm = Math.hypot(lx, ly);
                        if (lm < 2) { lx = -uy * a.side; ly = ux * a.side; lm = 1; }
                        lx /= lm; ly /= lm;
                        const t = Math.max(0, Math.min(1, (proj + 0.35 * R) / (0.9 * R))), wf = t * t * (3 - 2 * t);
                        const wp = 1 - Math.min(1, lm / R), w = wf * (0.35 + 0.65 * wp) * sm * a.g;
                        ax += lx * spd * 2.4 * w + ux * spd * 0.5 * w * wp; ay += ly * spd * 2.4 * w + uy * spd * 0.5 * w * wp;
                    }
                    a.vx += ax * hs; a.vy += ay * hs;
                    const vm = Math.hypot(a.vx, a.vy);
                    if (vm > 900) { a.vx *= 900 / vm; a.vy *= 900 / vm; }
                    a.x += a.vx * hs; a.y += a.vy * hs;
                }
                const ex = a.x - gx, ey = a.y - gy, el2 = Math.hypot(ex, ey);
                if (el2 > lim) { a.x = gx + ex / el2 * lim; a.y = gy + ey / el2 * lim; }
                const dv = Math.hypot(a.x - sxr, a.y - syr) / vr;
                if (dv >= 1) continue;
                const v = 1 - dv, vis = v * v * (3 - 2 * v);
                pos.push({ x: a.x + ox, y: a.y + oy, r: a.r * 1.15, or: a.or, al: Math.min(1, vis * 1.9) * a.ef * act * (0.88 + 0.12 * Math.sin(st.bt * 1.6 + a.tw)) });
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
                    if (bj < 0 || bd > 6400 || (k === 1 && (i + bj) % 2)) return;
                    cx.strokeStyle = 'rgba(255,255,255,' + (0.9 * Math.min(pos[i].al, pos[bj].al) * (0.45 + 0.55 * (1 - Math.sqrt(bd) / 80))) + ')';
                    cx.beginPath(); cx.moveTo(pos[i].x, pos[i].y); cx.lineTo(pos[bj].x, pos[bj].y); cx.stroke();
                });
            }
            pos.forEach(q => {
                cx.fillStyle = (q.or ? 'rgba(255,165,0,' : 'rgba(255,255,255,') + Math.min(1, q.al) + ')';
                cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, TAU); cx.fill();
            });
        };

        function tick(now) {
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            if (dirty) { cx.clearRect(0, 0, W, H); dirty = false; }
            cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round'; cx.lineCap = 'round';

            const sp = Math.hypot(st.mvx, st.mvy);
            if (now - st.lastT > 90) { st.mvx *= Math.exp(-4 * dt); st.mvy *= Math.exp(-4 * dt); }
            // kursor sürətinin təsiri yavaş-yavaş artır: video üstündən sürətlə gələndə atomlar atılmasın
            st.vx += (st.mvx - st.vx) * damp(1.6, dt); st.vy += (st.mvy - st.vy) * damp(1.6, dt);
            const tg = Math.min(2, sp / 700);
            st.en += (tg - st.en) * damp(1.6, dt);
            // sürət kursordan asılı olub kəskin sıçramasın: sabit axın + yüngül əlavə
            st.ct += dt * 24;
            st.bt += dt * 0.12;
            if (st.sx < -9000) { st.sx = st.px; st.sy = st.py; }
            st.sx += (st.px - st.sx) * damp(14, dt); st.sy += (st.py - st.sy) * damp(14, dt);

            const menuOpen = document.body.classList.contains('menu-is-open');
            let busy = false;
            targets().forEach(el => {
                let h = HS.get(el);
                if (!h) { h = { act: 0, atoms: [], key: '' }; HS.set(el, h); }
                const r = el.getBoundingClientRect();
                let want = 0;
                if (!menuOpen && !st.out && r.bottom > 0 && r.top < H && document.body.classList.contains('wk-done')) {
                    const R = Math.max(70, Math.min(260, r.height * 1.4));
                    const m = R * 0.45, top = r.top + r.height * 0.1, bot = r.bottom - r.height * 0.1;
                    const dx = Math.max(r.left - st.px, 0, st.px - r.right), dy = Math.max(top - st.py, 0, st.py - bot);
                    const p = Math.max(0, 1 - Math.hypot(dx, dy) / m);
                    want = p * p * (3 - 2 * p);
                }
                h.act += (want - h.act) * damp(3.2, dt);
                if (h.act > 0.02) {
                    const it = measureEl(el);
                    if (it) { drawHover(it, h, dt); dirty = true; busy = true; }
                    // yazı hover-də solur ki, hərf xətləri oxunsun
                    el.style.opacity = (1 - 0.18 * h.act).toFixed(3);
                    h.dimmed = true;
                } else {
                    h.atoms.forEach(at => { at.init = false; });
                    if (h.dimmed) { el.style.opacity = ''; h.dimmed = false; }
                }
                if (want > 0) busy = true;
            });
            if (busy || !st.out) requestAnimationFrame(tick); else { run = false; if (dirty) { cx.clearRect(0, 0, W, H); dirty = false; } }
        }
    }


    // ============================================================
    // 11g. VIEW ALL WORKS: atom sahəsi + yapışan atomlu düymə (Service-dəki kimi)
    // ============================================================
    /* ---------- ARCHIVE CTA: video əvəzinə canlı atom sahəsi ---------- */
    function initChatAtoms() {
        const rndA = (a, b) => a + Math.random() * (b - a);
        const box = document.querySelector('.chat-video-container');
        const cv = box && box.querySelector('canvas.chat-atoms');
        const btn = box && box.querySelector('.chat-cta-button');
        if (!box || !cv) return;

        const cx = cv.getContext('2d');
        const dpr = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
        let W = 0, H = 0, atoms = [], run = false, vis = false, last = 0, hot = false;
        const m = { x: -9999, y: -9999, in: false, sx: -9999, sy: -9999 };

        const build = () => {
            const r = box.getBoundingClientRect();
            W = Math.max(1, r.width); H = Math.max(1, r.height);
            cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
            cv.style.width = W + 'px'; cv.style.height = H + 'px';
            cx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = Math.round(Math.max(100, Math.min(240, W * H / 2600)) * (LOW ? 0.6 : 1));
            atoms = Array.from({ length: n }, () => {
                const sp = rndA(6, 18), a = rndA(0, TAU);
                return { x: rndA(0, W), y: rndA(0, H), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                         r: rndA(0.5, 1.4), or: Math.random() < 0.12, ph: rndA(0, TAU),
                         stick: 0, cap: false, ang: 0, w: rndA(-0.4, 0.4), orb: rndA(8, 64), pull: Math.random() < 0.55, hx: 0, hy: 0 };
            });
        };

        const COARSE = window.matchMedia('(pointer: coarse)').matches;
        let lastScroll = 0;
        if (COARSE) window.addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
        let geoT = 0, gbx = 0, gby = 0, gR0 = 65;

        const frame = (now) => {
            if (!run) return;
            // telefonda barmaqla scroll edərkən çəkmə dayanır: scroll heç vaxt atomlara görə ləngimir
            if (COARSE && now - lastScroll < 160) { last = now; requestAnimationFrame(frame); return; }
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            cx.clearRect(0, 0, W, H);

            if (m.in) { if (m.sx < -9000) { m.sx = m.x; m.sy = m.y; } m.sx += (m.x - m.sx) * (1 - Math.exp(-12 * dt)); m.sy += (m.y - m.sy) * (1 - Math.exp(-12 * dt)); }

            // düymənin mərkəzi (canvas koordinatlarında)
            let bx = W / 2, by = H / 2, R0 = 65;
            if (btn) {
                if (!geoT || now - geoT > (COARSE ? 1500 : 0)) {   // telefonda hər kadrda layout oxunmur
                    const b = btn.getBoundingClientRect(), r = box.getBoundingClientRect();
                    gbx = b.left - r.left + b.width / 2; gby = b.top - r.top + b.height / 2; gR0 = b.width / 2;
                    geoT = now;
                }
                bx = gbx; by = gby; R0 = gR0;
            }

            for (const a of atoms) {
                // kursordan yan çəkilmə (yapışanlar istisna)
                if (m.in && !hot) {
                    const dx = a.x - m.sx, dy = a.y - m.sy, d = Math.hypot(dx, dy);
                    if (d < 70 && d > 0.5) { const f = (1 - d / 70) * 60; a.vx += dx / d * f * dt; a.vy += dy / d * f * dt; }
                }
                const sp = Math.hypot(a.vx, a.vy);
                if (sp > 20) { a.vx *= 20 / sp; a.vy *= 20 / sp; }
                else if (sp < 4) { a.vx *= 1.02; a.vy *= 1.02; }
                if (!a.hx && !a.hy) { a.hx = a.x; a.hy = a.y; }
                a.hx += a.vx * dt; a.hy += a.vy * dt;
                if (a.hx < -10) a.hx = W + 10; else if (a.hx > W + 10) a.hx = -10;
                if (a.hy < -10) a.hy = H + 10; else if (a.hy > H + 10) a.hy = -10;
                a.x = a.hx; a.y = a.hy;

                // düymə üzərindədirsə: atomlar çəkilib ətrafına yapışır (korona)
                const ddx = a.hx - bx, ddy = a.hy - by, dd = Math.hypot(ddx, ddy) || 1;
                const want = (hot && a.pull) ? 1 : 0;
                a.stick += (want - a.stick) * (1 - Math.exp(-(want ? 1.1 + 90 / (dd + 60) : 1.5) * dt));
                if (a.stick > 0.01) {
                    if (!a.cap) { a.ang = Math.atan2(ddy, ddx); a.cap = true; }
                    a.ang += a.w * dt;
                    const tr = R0 + 7 + a.orb;
                    const tx = bx + Math.cos(a.ang) * tr, ty = by + Math.sin(a.ang) * tr;
                    const s = a.stick * a.stick * (3 - 2 * a.stick);
                    a.x = a.hx + (tx - a.hx) * s; a.y = a.hy + (ty - a.hy) * s;
                } else if (a.cap) { a.cap = false; }
            }

            cx.lineWidth = 0.7;
            const N = atoms.length, L = 92;
            for (let i = 0; i < N; i++) {
                const a = atoms[i];
                for (let j = i + 1; j < N; j++) {
                    const b = atoms[j], dx = a.x - b.x, dy = a.y - b.y, dd = dx * dx + dy * dy;
                    if (dd < L * L) {
                        cx.strokeStyle = 'rgba(255,255,255,' + (0.24 * (1 - Math.sqrt(dd) / L)) + ')';
                        cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
                    }
                }
                if (m.in && !hot) {
                    const dx = a.x - m.sx, dy = a.y - m.sy, d = Math.hypot(dx, dy);
                    if (d < 150) {
                        cx.strokeStyle = (a.or ? 'rgba(255,165,0,' : 'rgba(255,255,255,') + (0.7 * (1 - d / 150)) + ')';
                        cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(m.sx, m.sy); cx.stroke();
                    }
                }
            }
            for (const a of atoms) {
                const tw = 0.65 + 0.35 * Math.sin(now / 900 + a.ph);
                cx.fillStyle = (a.or ? 'rgba(255,165,0,' : 'rgba(255,255,255,') + (0.85 * tw) + ')';
                cx.beginPath(); cx.arc(a.x, a.y, a.r, 0, TAU); cx.fill();
            }
            if (m.in && !hot) {
                cx.fillStyle = 'rgba(255,255,255,0.9)';
                cx.beginPath(); cx.arc(m.sx, m.sy, 2.4, 0, TAU); cx.fill();
            }
            requestAnimationFrame(frame);
        };

        const start = () => { if (run || !vis) return; run = true; last = performance.now(); requestAnimationFrame(frame); };

        build();
        if (REDUCE_MOTION) { run = true; frame(performance.now()); run = false; return; }

        new IntersectionObserver((es) => {
            vis = es[0].isIntersecting;
            if (vis) start(); else run = false;
        }, { threshold: 0.05 }).observe(box);

        box.addEventListener('mousemove', (e) => {
            const r = box.getBoundingClientRect();
            m.x = e.clientX - r.left; m.y = e.clientY - r.top; m.in = true;
            // düymə kursora doğru maqnit kimi çəkilir
            if (btn) {
                const b = btn.getBoundingClientRect();
                const cxm = b.left + b.width / 2, cym = b.top + b.height / 2;
                const dx = e.clientX - cxm, dy = e.clientY - cym, d = Math.hypot(dx, dy);
                hot = d < b.width / 2 + 14;
                if (d < 230) btn.style.translate = (dx * 0.22).toFixed(1) + 'px ' + (dy * 0.22).toFixed(1) + 'px';
                else btn.style.translate = '';
            }
        });
        box.addEventListener('mouseleave', () => { m.in = false; m.sx = -9999; hot = false; if (btn) btn.style.translate = ''; });
        let lastW = window.innerWidth, rzT = 0;
        window.addEventListener('resize', () => {
            if (window.innerWidth === lastW) return;       // yalnız brauzer paneli hərəkət edib: yenidən qurma
            lastW = window.innerWidth;
            clearTimeout(rzT); rzT = setTimeout(build, 200);
        });
    }

    function initChatReveal() {
        const sec = document.querySelector('.chat-section');
        if (!sec) return;
        if (!('IntersectionObserver' in window)) { sec.classList.add('active'); return; }
        const io = new IntersectionObserver(es => {
            if (es[0].isIntersecting) { sec.classList.add('active'); io.disconnect(); }
        }, { threshold: 0.2 });
        io.observe(sec);
    }


    // ============================================================
    // 11h. HERO GİRİŞİ: WORKS yazısı atomlardan yaranır (About / Home kimi)
    // ============================================================
    function initHeroIntro() {
        const section = document.querySelector('.hero-section');
        const span = document.querySelector('.hero-left-title .title-main span');
        const done = () => document.body.classList.add('wk-done');
        if (!section || !span || REDUCE_MOTION) { done(); return; }
        const node = span.firstChild;
        if (!node || node.nodeType !== 3) { done(); return; }
        try {
            const dpr = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
            const c01 = v => Math.max(0, Math.min(1, v));
            const sst = v => v * v * (3 - 2 * v);
            const sr = section.getBoundingClientRect();
            let W = sr.width, H = sr.height;
            const cs = getComputedStyle(span);
            const fs = parseFloat(cs.fontSize) || 100;
            const up = cs.textTransform === 'uppercase';
            const txt = node.nodeValue;
            const rg = document.createRange();
            const chars = [];
            let bx1 = 0, by1 = 0;
            for (let i = 0; i < txt.length; i++) {
                const ch = txt.charAt(i);
                if (/\s/.test(ch)) continue;
                rg.setStart(node, i); rg.setEnd(node, i + 1);
                const r = rg.getBoundingClientRect();
                if (!r.width) continue;
                chars.push({ ch: up ? ch.toUpperCase() : ch, x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height });
                bx1 = Math.max(bx1, r.right - sr.left); by1 = Math.max(by1, r.bottom - sr.top);
            }
            if (!chars.length) { done(); return; }

            const font = (cs.fontStyle || 'normal') + ' ' + (cs.fontWeight || 900) + ' ' + fs + 'px ' + cs.fontFamily;
            const oc = document.createElement('canvas');
            oc.width = Math.ceil(bx1 + 10); oc.height = Math.ceil(by1 + 10);
            const o = oc.getContext('2d', { willReadFrequently: true });
            o.font = font; o.textBaseline = 'alphabetic';
            const m0 = o.measureText('H');
            const asc = m0.fontBoundingBoxAscent || fs * 0.8, dsc = m0.fontBoundingBoxDescent || fs * 0.2;
            const baseY = c => c.y + (c.h - (asc + dsc)) / 2 + asc;

            o.fillStyle = '#fff';
            chars.forEach(c => o.fillText(c.ch, c.x, baseY(c)));
            const step = Math.max(5, Math.round(fs / 21));
            const targets = [];
            chars.forEach(c => {
                const x0 = Math.max(0, Math.floor(c.x)), y0 = Math.max(0, Math.floor(c.y));
                const x1 = Math.min(oc.width, Math.ceil(c.x + c.w)), y1 = Math.min(oc.height, Math.ceil(c.y + c.h));
                const ww = x1 - x0, hh = y1 - y0;
                if (ww < 1 || hh < 1) return;
                const d = o.getImageData(x0, y0, ww, hh).data;
                for (let y = 0; y < hh; y += step) for (let x = 0; x < ww; x += step)
                    if (d[(y * ww + x) * 4 + 3] > 128) targets.push({ tx: x0 + x + (Math.random() - .5) * 2, ty: y0 + y + (Math.random() - .5) * 2 });
            });
            if (!targets.length) { done(); return; }

            const cv = document.createElement('canvas');
            cv.setAttribute('aria-hidden', 'true');
            cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:4;pointer-events:none;display:block;';
            section.appendChild(cv);
            const cx = cv.getContext('2d');
            cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
            cx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const COUNT = LOW ? 650 : 1300;
            const at = Array.from({ length: COUNT }, (_, ii) => {
                const bp = targets[Math.floor(Math.random() * targets.length)];
                const jr = fs * 0.1 * Math.sqrt(Math.random()), ja = Math.random() * TAU;
                const tx = bp.tx + Math.cos(ja) * jr, ty = bp.ty + Math.sin(ja) * jr;
                const side = Math.floor(Math.random() * 4);
                const sx = side === 0 ? -30 : side === 1 ? W + 30 : Math.random() * W;
                const sy = side === 2 ? -30 : side === 3 ? H + 30 : Math.random() * H;
                const dx = tx - sx, dy = ty - sy, len = Math.hypot(dx, dy) || 1, bend = (Math.random() - .5) * 0.8 * len;
                return {
                    sx, sy, tx, ty, cx: (sx + tx) / 2 - dy / len * bend, cy: (sy + ty) / 2 + dx / len * bend,
                    delay: Math.random() * 0.5, dur: 0.85 + Math.random() * 0.5,
                    node: ii < 48, r: ii < 48 ? 1.0 + Math.random() * 1.2 : 0.55 + fs / 700,
                    ph: Math.random() * TAU, fq: (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .9), wb: 8 + Math.random() * 22
                };
            });

            const t0 = performance.now();
            let ct = 0, last = t0, finished = false;
            const finish = () => {
                if (finished) return; finished = true;
                done();
                setTimeout(() => cv.remove(), 1200);
            };
            const L0 = 0.6, Ld = 1.2, L1 = L0 + Ld;
            function tick(now) {
                const dt = Math.min(0.05, (now - last) / 1000); last = now;
                const el = (now - t0) / 1000;
                cx.clearRect(0, 0, W, H);
                const gr = sst(c01((el - L0) / 1.0));
                const sa = sst(c01((el - L1 + 0.3) / 0.45));
                const se = sst(c01((el - L1 + 0.2) / 0.6));
                const atomA = 1 - sa;
                const pts = [], dotsA = [], dotsB = [];
                if (atomA > 0.01) at.forEach(p => {
                    const u = (el - p.delay) / p.dur;
                    if (u <= 0) return;
                    const k = u >= 1 ? 1 : 1 - Math.pow(1 - u, 4), q = 1 - k;
                    let x = q * q * p.sx + 2 * q * k * p.cx + k * k * p.tx;
                    let y = q * q * p.sy + 2 * q * k * p.cy + k * k * p.ty;
                    const ang = el * p.fq + p.ph, oo = k * k;
                    x += Math.cos(ang) * p.wb * oo; y += Math.sin(ang * 1.13) * p.wb * 0.8 * oo;
                    if (p.node) pts.push({ x, y, r: p.r, al: Math.min(1, u * 4) * atomA });
                    else if (u >= 0.25) dotsA.push(x, y, p.r); else dotsB.push(x, y, p.r);
                });
                cx.lineWidth = 0.7;
                for (let i = 0; i < pts.length; i++) {
                    let b1 = -1, d1 = 1e9, b2 = -1, d2 = 1e9;
                    for (let j = 0; j < pts.length; j++) {
                        if (j === i) continue;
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
                    cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, TAU); cx.fill();
                });
                if (el > L0) {
                    cx.save();
                    cx.font = font; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round'; cx.lineCap = 'round';
                    const ga = sst(c01((el - L0) / 0.7)), lineA = 1 - se;
                    cx.lineWidth = 1.5; cx.strokeStyle = 'rgba(255,255,255,' + (0.95 * lineA * ga) + ')';
                    [[[56 * gr + 1, 105], p => -p], [[18 * gr + 1, 70], p => p * 0.7 + 60]].forEach(([dash, off]) => {
                        cx.setLineDash(dash); cx.lineDashOffset = off(ct);
                        chars.forEach(c => cx.strokeText(c.ch, c.x, baseY(c)));
                    });
                    cx.setLineDash([]);
                    cx.restore();
                }
                ct += dt * 24;
                if (el > L1 - 0.3 && !document.body.classList.contains('wk-done')) document.body.classList.add('wk-done'); // yazı yumşaq görünsün
                if (el > L1 + 0.5) { finish(); return; }
                requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
            setTimeout(finish, 9000); // sığorta
        } catch (err) {
            console.warn('hero intro', err);
            done();
        }
    }

    // ============================================================
    // 12. INIT
    // ============================================================

    async function init() {
        await loadTranslations();
        initHeaderLogo();           // reveal hadisəsini dinləməsi üçün hideLoadingScreen-dən ƏVVƏL
        initLanguageSelector();
        initHeroVideo();
        try { initMenuAtoms(); initInertiaScroll(); initScrollFx(); initTitleAtoms(); initChatAtoms(); initChatReveal(); } catch (err) { console.warn('works fx', err); }
        const start = readStateFromUrl();   // ?category=films&page=2 ilə birbaşa açıla bilir
        await loadWorks(start.category, start.page, { history: 'replace' });   // ✅ data hazır olana qədər gözləyir
        setupNavLinks();
        updateGlobalContactInfo();
        hideLoadingScreen();        // ✅ loading screen yalnız data hazır olandan sonra gizlənir
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    // ehtiyat: hər halda başlıq görünsün
    setTimeout(() => { document.body.classList.add('wk-go'); document.body.classList.add('wk-done'); }, 12000);

})();