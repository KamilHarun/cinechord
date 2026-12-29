(function() {
    'use strict';

    /* ============================================================
        1. CONFIGURATION & API
        ============================================================ */

    // BACKEND URL
    const BACKEND_URL = "https://cinechord-admin-production.up.railway.app";
    const API_SERVICES = `${BACKEND_URL}/api/service`;
    const UPLOADS_URL = `${BACKEND_URL}/uploads/`;

    const CONFIG = {
        PAGE_LOAD_DELAY: 100,
        NAVIGATION_DELAY: 600,
        FALLBACK_DELAY: 1600,
        VIDEO_OBSERVE_THRESHOLD: 0.25,
        VIDEO_ROOT_MARGIN: '100px'
    };

    const SUPPORTED_LANGS = ['en', 'az', 'ru'];
    const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LOW = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || Math.min(window.innerWidth, window.innerHeight) < 600;

    // Global translations object
    window.translations = null;
    window.currentLang = 'en';

    /* ============================================================
        2. DOM ELEMENT REFERENCES
        ============================================================ */

    const elements = {
        pageTransition: document.querySelector('.page-transition'),
        centerLogo: document.querySelector('.center-logo'),
        progressBar: document.querySelector('.progress-bar-top'),
        chatSection: document.querySelector('.chat-section'),
        servicesContainer: document.getElementById('services-list-container'),

        // Menu Elementləri
        hamburger: document.getElementById('hamburgerBtn'),
        hamburgerText: document.querySelector('.hamburger-text'),
        mobileMenu: document.getElementById('mobileMenu'),
        overlay: document.getElementById('mobileMenuOverlay'),
    };

    /* ============================================================
        3. PAGE TRANSITION SYSTEM
        ============================================================ */

    function initPageTransition() {
        if (!elements.pageTransition) return;

        setTimeout(() => {
            elements.pageTransition.classList.add('page-loaded');
            // səhifə açılandan sonra header loqosu oynamağa başlasın
            setTimeout(() => window.dispatchEvent(new Event('cinechord:reveal')), 500);
        }, CONFIG.PAGE_LOAD_DELAY);
    }

    function navigateWithTransition(href) {
        if (href.startsWith('mailto') || href.startsWith('tel')) {
            window.location.href = href;
            return;
        }

        if (!elements.pageTransition || !elements.pageTransition.classList.contains('page-loaded')) return;

        document.querySelectorAll('video').forEach(video => {
            video.pause();
            video.currentTime = 0;
        });

        elements.pageTransition.classList.remove('page-loaded');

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
        3b. HEADER LOGO - hərəkətli video (home səhifəsindəki kimi)
        ------------------------------------------------------------
        - Səhifə açılanda ilk dəfə oynayır
        - Video bitəndən sonra LOGO_INTERVAL ms gözləyib yenidən oynayır
        - Video yüklənməsə, PNG loqoya qayıdır
        ============================================================ */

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

        let started = false;
        const start = () => {
            if (started) return;
            started = true;
            replay();
            if (!REDUCE_MOTION) {
                v.addEventListener('ended', () => {
                    clearTimeout(timer);
                    timer = setTimeout(replay, LOGO_INTERVAL);
                });
            }
        };

        window.addEventListener('cinechord:reveal', start);
        setTimeout(start, 9000); // ehtiyat vaxtı
    }

    /* ============================================================
        4. MOBILE MENU - FIX: JUMP PROBLEMİ HƏLLİ
        ============================================================ */

    function toggleMenu() {
        const { hamburger, mobileMenu, overlay, hamburgerText, centerLogo } = elements;
        if (!hamburger || !mobileMenu) return;

        const isActive = hamburger.classList.contains('active');

        // FIX: Scrollbar genişliyini hesabla
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

        hamburger.classList.toggle('active');
        mobileMenu.classList.toggle('active');
        if (overlay) overlay.classList.toggle('active');

        if (hamburgerText) {
            if (window.translations && window.translations[window.currentLang]) {
                const t = window.translations[window.currentLang];
                hamburgerText.textContent = isActive ? t.menu : t.close;
            } else {
                hamburgerText.textContent = isActive ? 'MENU' : 'CLOSE';
            }
        }

        // FIX: Scrollbar compensation - Jump problemini həll edir
        if (!isActive) {
            // Menu açılır
            document.body.style.overflow = 'hidden';
            document.body.style.paddingRight = scrollbarWidth + 'px';
            // Fixed elementləri də kompensasiya et
            if (hamburger) hamburger.style.paddingRight = scrollbarWidth + 'px';
            if (centerLogo) centerLogo.style.paddingRight = scrollbarWidth + 'px';
        } else {
            // Menu bağlanır
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            if (hamburger) hamburger.style.paddingRight = '';
            if (centerLogo) centerLogo.style.paddingRight = '';
        }
    }

    function initMobileMenu() {
        const { hamburger, overlay, mobileMenu } = elements;

        if (hamburger) {
            hamburger.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                toggleMenu();
            });
        }

        if (overlay) {
            overlay.addEventListener('click', function(e) {
                e.preventDefault();
                toggleMenu();
            });
        }

        // ESC düyməsi
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && hamburger && hamburger.classList.contains('active')) {
                toggleMenu();
            }
        });

        // Mobil Menyudan Keçid Məntiqi:
        const navLinks = mobileMenu ? mobileMenu.querySelectorAll('.nav-btn') : [];
        navLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                const href = this.getAttribute('href');

                if (!href || href === '#' || this.classList.contains('active')) {
                    e.preventDefault();
                    if (href !== '#') toggleMenu();
                    return;
                }

                e.preventDefault();
                toggleMenu();

                setTimeout(() => {
                    navigateWithTransition(href);
                }, 100);
            });
        });
    }

    /* ============================================================
       4b. TRANSLATION SYSTEM (EN / AZ / RU)
       ============================================================ */

    // Həm fallback, həm də services.json-da çatışmayan açarları doldurmaq üçün
    const DEFAULT_TRANSLATIONS = {
        en: {
            menu: "MENU", close: "CLOSE", home: "HOME", work: "WORK", service: "SERVICE",
            archive: "ARCHIVE", backstage: "BACKSTAGE", about: "ABOUT", contact: "CONTACT",
            our_services: "Our Services", lets_chat: "LET'S CHAT", contact_btn: "CONTACT",
            address: "ADDRESS", city: "Baku, Azerbaijan", get_in_touch: "GET IN TOUCH", follow_us: "FOLLOW US",
            copyright: "© 2025 CINE CHORD. ALL RIGHTS RESERVED.",
            loading: "Loading services...", no_services: "No services available.",
            unavailable: "Services are currently unavailable.",
            language: "Language", page_title: "Cine Chord - Service"
        },
        az: {
            menu: "MENYU", close: "BAĞLA", home: "ANA SƏHİFƏ", work: "İŞLƏR", service: "XİDMƏTLƏR",
            archive: "ARXİV", backstage: "KULİS", about: "HAQQIMIZDA", contact: "ƏLAQƏ",
            our_services: "Xidmətlərimiz", lets_chat: "GƏLİN SÖHBƏT EDƏK", contact_btn: "ƏLAQƏ",
            address: "ÜNVAN", city: "Bakı, Azərbaycan", get_in_touch: "ƏLAQƏ SAXLAYIN", follow_us: "BİZİ İZLƏYİN",
            copyright: "© 2025 CINE CHORD. BÜTÜN HÜQUQLAR QORUNUR.",
            loading: "Xidmətlər yüklənir...", no_services: "Xidmətlər mövcud deyil.",
            unavailable: "Xidmətlər hazırda mövcud deyil.",
            language: "Dil", page_title: "Cine Chord - Xidmətlər"
        },
        ru: {
            menu: "МЕНЮ", close: "ЗАКРЫТЬ", home: "ГЛАВНАЯ", work: "РАБОТЫ", service: "УСЛУГИ",
            archive: "АРХИВ", backstage: "ЗАКУЛИСЬЕ", about: "О НАС", contact: "КОНТАКТЫ",
            our_services: "Наши услуги", lets_chat: "ДАВАЙТЕ ПОГОВОРИМ", contact_btn: "СВЯЗАТЬСЯ",
            address: "АДРЕС", city: "Баку, Азербайджан", get_in_touch: "СВЯЗАТЬСЯ С НАМИ", follow_us: "МЫ В СОЦСЕТЯХ",
            copyright: "© 2025 CINE CHORD. ВСЕ ПРАВА ЗАЩИЩЕНЫ.",
            loading: "Загрузка услуг...", no_services: "Услуги недоступны.",
            unavailable: "Услуги временно недоступны.",
            language: "Язык", page_title: "Cine Chord - Услуги"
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
            const response = await fetch('../lang/services.json');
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
    function tr(key, fallback, lang) {
        const l = lang || window.currentLang;
        const t = window.translations && window.translations[l];
        return (t && t[key]) || fallback;
    }

    function applyTranslations(lang) {
        if (!window.translations || !window.translations[lang]) {
            console.warn('Translations not available for:', lang);
            return;
        }

        const t = window.translations[lang];
        window.currentLang = lang;

        // Services Title (daxilində <span> var)
        const servicesTitle = document.querySelector('.services-title');
        if (servicesTitle) {
            const key = servicesTitle.getAttribute('data-key');
            if (key && t[key]) {
                const span = servicesTitle.querySelector('span');
                if (span) span.textContent = t[key];
                servicesTitle.setAttribute('data-text', t[key]);
            }
        }

        // Contact Button (daxilində ikon var)
        const contactBtn = document.querySelector('.chat-cta-button');
        if (contactBtn) {
            const key = contactBtn.getAttribute('data-key');
            if (key && t[key]) {
                contactBtn.innerHTML = t[key] + ' <i class="fas fa-long-arrow-alt-right"></i>';
            }
        }

        // Digər sadə mətn elementləri (daxilində başqa element olmayan [data-key])
        // məs: chat title, footer yazıları, hamburger MENU, copyright, loading
        document.querySelectorAll('[data-key]').forEach(el => {
            if (el.matches('.services-title, .chat-cta-button')) return;
            if (el.children.length > 0) return;
            if (el.closest('#mobileMenu, .mobile-menu')) return;
            const key = el.getAttribute('data-key');
            if (key && t[key]) el.textContent = t[key];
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
        console.log('Translations applied for:', lang);
    }

    /* ============================================================
       5. GLOBE LANGUAGE SELECTOR
       ============================================================ */

    function initLanguageSelector() {
        const langSelector = document.getElementById('langSelector');
        const langGlobeBtn = document.getElementById('langGlobeBtn');
        const langDropdown = document.getElementById('langDropdown');
        const langOptions = document.querySelectorAll('.lang-option');
        const currentLangText = document.getElementById('currentLangText');

        if (!langSelector || !langGlobeBtn) return;

        // LocalStorage-dən dil seçimini yüklə
        let savedLang = localStorage.getItem('selectedLang') || 'en';
        if (!SUPPORTED_LANGS.includes(savedLang)) savedLang = 'en';
        window.currentLang = savedLang;

        // Seçilmiş dili tətbiq et (translations artıq yüklənmiş olmalıdır)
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

        // Globe düyməsinə klik - dropdown aç/bağla
        langGlobeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            langSelector.classList.toggle('active');
        });

        // Dil seçimlərinə klik
        langOptions.forEach(option => {
            option.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                const lang = option.dataset.lang;

                // Əgər artıq aktivdirsə, sadəcə dropdown-u bağla
                if (option.classList.contains('active')) {
                    langSelector.classList.remove('active');
                    return;
                }

                // Aktiv classını dəyiş
                langOptions.forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');

                // Current lang text-i yenilə
                if (currentLangText) {
                    currentLangText.textContent = lang.toUpperCase();
                }

                // LocalStorage-ə yadda saxla
                localStorage.setItem('selectedLang', lang);

                // Tərcümələri tətbiq et
                applyTranslations(lang);

                // API verilərini yenidən yüklə (dil dəyişəndə)
                fetchAndRenderServices(lang);

                // Dropdown-u bağla
                setTimeout(() => {
                    langSelector.classList.remove('active');
                }, 200);

                // Event göndər
                document.dispatchEvent(new CustomEvent('languageChanged', {
                    detail: { language: lang }
                }));

                console.log('Language changed to:', lang);
            });
        });

        // Xaricdə klik - dropdown-u bağla
        document.addEventListener('click', (e) => {
            if (!langSelector.contains(e.target)) {
                langSelector.classList.remove('active');
            }
        });

        // ESC düyməsi - dropdown-u bağla
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && langSelector.classList.contains('active')) {
                langSelector.classList.remove('active');
            }
        });
    }

    /* ============================================================
        5b. GLOBAL NAVİQASİYA (Menyu xaricindəki linklər)
        ============================================================ */

    function setupNavButtons() {
        const internalLinks = document.querySelectorAll('a:not([href^="#"]):not([target="_blank"])');

        internalLinks.forEach(link => {
            if (link.closest('.mobile-menu')) return;

            link.addEventListener('click', function(e) {
                const href = this.getAttribute('href');

                if (href.startsWith('mailto') || href.startsWith('tel')) return;

                const currentPath = window.location.pathname.replace(/\/$/, '');
                const targetPath = href ? href.replace(/\.\./g, '').replace(/\/$/, '') : '';

                if (currentPath === targetPath || (currentPath === '/service' && targetPath === '/')) {
                    return;
                }

                e.preventDefault();
                navigateWithTransition(href);
            });
        });
    }

    /* ============================================================
        6. SCROLL REVEAL (Intersection Observer)
        ============================================================ */

    function initScrollReveal() {
        const observerOptions = {
            threshold: 0.15,
            rootMargin: "0px 0px -50px 0px"
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);

        document.querySelectorAll('.reveal-item').forEach(el => observer.observe(el));

        if (elements.chatSection) {
            observer.observe(elements.chatSection);
        }
    }

    /* ============================================================
       7. VIDEO AUTOPLAY + LAZY LOAD
       ============================================================ */

    function initVideoAutoplay() {
        // Header loqo videosu istisna: onu initHeaderLogo idarə edir (loop olmamalıdır)
        const videos = document.querySelectorAll('video:not(.logo-video)');

        videos.forEach(video => {

            // Video ayarları
            video.muted = true;
            video.loop = true;
            video.playsInline = true;

            video.setAttribute('muted', '');
            video.setAttribute('loop', '');
            video.setAttribute('playsinline', 'true');
            video.setAttribute('webkit-playsinline', 'true');
            video.setAttribute('x-webkit-airplay', 'allow');

            // Controls-u deaktiv et
            video.removeAttribute('controls');
            video.controls = false;
        });
    }

    // Dil dəyişəndə siyahı yenidən çəkilir: köhnə observer ləğv olunur (yoxsa silinmiş videoları izləməyə davam edir)
    let serviceVideoObserver = null;

    function initVideoLazyLoad() {

        if (serviceVideoObserver) serviceVideoObserver.disconnect();

        const videoObserverOptions = {
            threshold: CONFIG.VIDEO_OBSERVE_THRESHOLD,
            rootMargin: '300px'   // video ekrana çatmamış yüklənməyə başlasın, amma hamısı eyni anda yox
        };

        const videoObserver = new IntersectionObserver((entries) => {

            entries.forEach(entry => {

                const video = entry.target;

                if (entry.isIntersecting) {

                    // Video faylı yalnız ekrana yaxınlaşanda yüklənir (əvvəl hamısı səhifə açılanda yüklənirdi)
                    if (!video.getAttribute('src') && video.dataset.src) {
                        video.src = video.dataset.src;
                    }

                    // Video ekrandadırsa oynat
                    if (video.paused) {

                        const playPromise = video.play();

                        if (playPromise !== undefined) {
                            playPromise.catch(error => {

                                // AbortError play/pause toqquşmasından
                                // yarana bilər, console-u doldurmasın
                                if (error.name !== 'AbortError') {
                                    console.warn('Video play failed:', error);
                                }

                            });
                        }
                    }

                } else {

                    // Video ekrandan çıxıbsa dayandır
                    if (!video.paused) {
                        video.pause();
                    }
                }
            });

        }, videoObserverOptions);

        serviceVideoObserver = videoObserver;

        // Bütün videoları observer-ə əlavə et (header loqo istisna)
        document.querySelectorAll('video:not(.logo-video)').forEach(video => {
            videoObserver.observe(video);
        });
    }

    /* ============================================================
        8. DİNAMİK SERVİS YÜKLƏMƏSİ
        ============================================================ */

    // Backend-dən gələn mətn atributlara/HTML-ə qoyulanda markup-u pozmasın (başlıqda " və ya < olsa)
    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    function cleanUrlPath(url) {
        if (url && typeof url === 'string') {
            if (url.startsWith('http')) return url;
            if (url.startsWith('/uploads/')) return url.substring('/uploads/'.length);
        }
        return url;
    }

    // API verilərini saxla
    let cachedServicesData = null;
    // Ən son sorğu qalib gəlir: EN→AZ→RU sürətlə dəyişəndə gec gələn köhnə cavab ekranı əzməsin
    let servicesReqSeq = 0;

    async function fetchServices(lang) {
        const response = await fetch(`${API_SERVICES}?lang=${lang}`);
        if (!response.ok) {
            throw new Error(`API error! Status: ${response.status}`);
        }
        return response.json();
    }

    async function fetchAndRenderServices(lang = 'en') {
        const container = elements.servicesContainer;
        if (!container) return;

        const seq = ++servicesReqSeq;

        try {
            let data;
            try {
                data = await fetchServices(lang);
            } catch (err) {
                // Backend hələ 'ru' dilini dəstəkləmirsə, ingiliscəyə qayıt
                if (lang !== 'en' && lang !== 'az') {
                    console.warn(`Backend '${lang}' dilini dəstəkləmir, 'en' istifadə olunur`);
                    data = await fetchServices('en');
                } else {
                    throw err;
                }
            }

            if (seq !== servicesReqSeq) return;   // arada daha yeni sorğu başlayıb

            const services = data.content ? data.content : data;
            cachedServicesData = services;

            if (!services || services.length === 0) {
                container.innerHTML = `<p style="text-align:center; padding: 100px; color: rgba(255,255,255,0.5);">${tr('no_services', 'No services available.', lang)}</p>`;
                return;
            }

            renderServices(services, lang);

        } catch (error) {
            // texniki təfərrüat yalnız konsolda; ziyarətçiyə backend ünvanı göstərilmir
            console.error('Xidmətlər yüklənərkən xəta:', error);

            if (seq !== servicesReqSeq) return;

            if (cachedServicesData) {
                renderServices(cachedServicesData, lang);
            } else {
                container.innerHTML = `
                    <p style="text-align:center; padding: 100px; color: #FF8C00;">
                        ${tr('unavailable', 'Services are currently unavailable.', lang)}
                    </p>
                `;
            }
        }
    }

    function renderServices(services, lang = 'en') {
        const container = elements.servicesContainer;
        if (!container) return;

        const contactLabel = tr('contact_btn', 'CONTACT', lang);

        let htmlContent = '';

        services.forEach((service, index) => {
            let videoSrc = service.videoUrl || '';
            if (videoSrc) {
                videoSrc = cleanUrlPath(videoSrc);

                // Köhnə Cloudinary cloud-ı yeni ilə əvəz et
                if (videoSrc.includes('res.cloudinary.com/dinncr6hs')) {
                    videoSrc = videoSrc.replace('res.cloudinary.com/dinncr6hs', 'res.cloudinary.com/dwybvusv6');
                }

                if (!videoSrc.startsWith('http')) {
                    videoSrc = UPLOADS_URL + videoSrc;
                }
            }

            const bulletPoints = service.bulletPoints || [];
            const processSteps = service.processSteps || [];
            const title = service.title || '';
            const description = service.description || '';

            const bulletListHtml = bulletPoints && Array.isArray(bulletPoints)
                ? bulletPoints.map(item => `<li>${item}</li>`).join('')
                : '';

            const processStepsHtml = processSteps && Array.isArray(processSteps)
                ? processSteps.map((item, i) => `<li>${i + 1}. ${item}</li>`).join('')
                : '';

            const titleText = esc((title || '').toUpperCase());

            const mediaColumn = `
                <div class="media-column">
                    <div class="media-container">
                        <div class="media-frame">
                            <video class="media-content"
                                muted loop playsinline preload="none"
                                data-src="${esc(videoSrc)}">
                            </video>
                        </div>
                    </div>
                </div>
            `;

            const contentColumn = `
                <div class="content-column">
                    <div class="content-wrapper">
                        <div class="service-header">
                            <div class="icon-container">
                                <i class="${esc(service.iconClass || 'fas fa-cogs')}"></i>
                            </div>
                            <h2 class="service-title" data-text="${titleText}">
                                <span>${titleText}</span>
                            </h2>
                        </div>
                        <p class="description">${description || ''}</p>
                        ${bulletListHtml ? `<ul class="bullet-list">${bulletListHtml}</ul>` : ''}
                        ${bulletListHtml && processStepsHtml ? '<div class="divider"></div>' : ''}
                        ${processStepsHtml ? `<ol class="numbered-list">${processStepsHtml}</ol>` : ''}
                        <a href="../contact/" class="cta-button">
                            ${contactLabel} <i class="fas fa-long-arrow-alt-right"></i>
                        </a>
                    </div>
                </div>
            `;

            if (index % 2 === 0) {
                htmlContent += `<section class="page-wrapper reveal-item">${mediaColumn}${contentColumn}</section>`;
            } else {
                htmlContent += `<section class="page-wrapper reveal-item">${contentColumn}${mediaColumn}</section>`;
            }
        });

        container.innerHTML = htmlContent;

        decorateRows(container);
        initScrollReveal();
        initVideoLazyLoad();
    }

    /* ============================================================
       SCROLL HIDE/SHOW ADDON
       ============================================================ */

    (function() {
        let lastScrollY = 0;
        let ticking = false;

        function handleScroll() {
            const currentScrollY = window.scrollY;

            const logo = document.querySelector('.center-logo');
            const hamburger = document.querySelector('.hamburger');
            const langSelector = document.querySelector('.lang-selector');

            // Scroll aşağı (100px-dən çox) - gizlə
            if (currentScrollY > 100 && currentScrollY > lastScrollY) {
                if (logo) logo.classList.add('hide-on-scroll');
                if (hamburger) hamburger.classList.add('hide-on-scroll');
                if (langSelector) langSelector.classList.add('hide-on-scroll');
            }
            // Scroll yuxarı və ya 100px-dən az - göstər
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

        // Scroll event listener (performanslı)
        window.addEventListener('scroll', requestScrollTick, { passive: true });

        console.log('✅ Scroll hide/show initialized!');
    })();

    /* ============================================================
        8b. ATOM KİMLİYİ (Service səhifəsinə özəl)
        ------------------------------------------------------------
        - MENU düyməsi: hover-də altında atomlardan xətt (home ilə eyni)
        - Başlıqlar ("OUR SERVICES", "LET'S CHAT"): atomla yaranmır,
          amma hover-də hərf kənarlarından xətlər və atom sahəsi çıxır
        - CONTACT düymələri: hover-də altında atom xətti
        - Ağır (inertia) scroll, video parallax, yuxarıda scroll xətti
        - Sözlər maska içindən qalxır, siyahılar pilləli açılır
        ============================================================ */

    const rndA = (a, b) => a + Math.random() * (b - a);
    const TAU = Math.PI * 2;

    /* ---------- MENU düyməsi ---------- */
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

    /* ---------- Düymələrin altında atom xətti ---------- */
    const AL = { cv: null, cx: null, items: [], run: false, last: 0, W: 0, H: 0 };

    function alEnsure() {
        if (AL.cv) return;
        const cv = document.createElement('canvas');
        cv.setAttribute('aria-hidden', 'true');
        cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;display:block;z-index:800;';
        document.body.appendChild(cv);
        AL.cv = cv; AL.cx = cv.getContext('2d');
        const fit = () => {
            const dpr = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
            AL.W = window.innerWidth; AL.H = window.innerHeight;
            cv.width = Math.round(AL.W * dpr); cv.height = Math.round(AL.H * dpr);
            AL.cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        fit();
        window.addEventListener('resize', fit);
    }
    function alFrame(now) {
        const dt = Math.min(0.05, (now - AL.last) / 1000); AL.last = now;
        AL.cx.clearRect(0, 0, AL.W, AL.H);
        AL.items = AL.items.filter(it => it.step(dt, AL.cx));
        if (AL.items.length) requestAnimationFrame(alFrame); else AL.run = false;
    }
    function alAdd(it) {
        alEnsure();
        AL.items.push(it);
        if (!AL.run) { AL.run = true; AL.last = performance.now(); requestAnimationFrame(alFrame); }
    }

    function atomLine(trigger, dy) {
        if (!trigger || trigger._atomLine || !window.matchMedia('(hover: hover)').matches) return;
        trigger._atomLine = true;
        dy = dy == null ? 8 : dy;
        const st = { on: false, p: 0, t: 0, alive: false };
        let atoms = null, n = 0;
        const clamp01 = v => v < 0 ? 0 : (v > 1 ? 1 : v);
        const build = w => {
            const cnt = Math.max(9, Math.round(w / 8));
            if (atoms && Math.abs(cnt - n) <= 3) return;
            n = cnt;
            atoms = Array.from({ length: n }, (_, i) => ({
                u: i / (n - 1), ox: rndA(-23, 23), oy: rndA(-15, 15),
                r: i % 3 === 0 ? 1.9 : 1.2, ph: rndA(0, TAU), d: i / n * 0.35, or: i % 5 === 2
            }));
        };
        const item = {
            step(dt, cx) {
                st.t += dt;
                st.p += ((st.on ? 1 : 0) - st.p) * (1 - Math.exp(-(st.on ? 5 : 7) * dt));
                if (st.p > 0.004) {
                    const r = trigger.getBoundingClientRect(), w = r.width;
                    if (w > 8) {
                        build(w);
                        const y = r.bottom + dy;
                        const pts = atoms.map(a => {
                            const k = clamp01((st.p - a.d) / (1 - a.d)), e = 1 - Math.pow(1 - k, 3);
                            return {
                                x: r.left + a.u * w + a.ox * (1 - e) + Math.sin(st.t * 1.6 + a.ph) * 1.4 * e,
                                y: y + a.oy * (1 - e) + Math.cos(st.t * 1.3 + a.ph) * 1.8 * e,
                                r: a.r, al: k, or: a.or
                            };
                        });
                        cx.lineWidth = 0.8;
                        for (let i = 0; i < pts.length - 1; i++) {
                            cx.strokeStyle = 'rgba(255,255,255,' + (0.7 * Math.min(pts[i].al, pts[i + 1].al)) + ')';
                            cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[i + 1].x, pts[i + 1].y); cx.stroke();
                        }
                        pts.forEach(q => {
                            cx.fillStyle = (q.or ? 'rgba(255,165,0,' : 'rgba(255,255,255,') + q.al + ')';
                            cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, TAU); cx.fill();
                        });
                    }
                }
                st.alive = st.on || st.p > 0.004;
                return st.alive;
            }
        };
        trigger.addEventListener('mouseenter', () => { st.on = true; if (!st.alive) { st.alive = true; alAdd(item); } });
        trigger.addEventListener('mouseleave', () => { st.on = false; });
    }

    /* ---------- Başlıqlarda hover atom effekti ---------- */
    function initTitleAtoms() {
        if (REDUCE_MOTION || !window.matchMedia('(hover: hover)').matches) return;

        const targets = () => [
            document.querySelector('.services-title span')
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
                if (!menuOpen && !st.out && r.bottom > 0 && r.top < H) {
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


    /* ---------- LET'S CHAT: video əvəzinə canlı atom sahəsi ---------- */
    function initChatAtoms() {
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

    /* ---------- Ağır (inertia) scroll ---------- */
    function initInertiaScroll() {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        if (REDUCE_MOTION) return;

        const EASE = 0.045, WHEEL = 1.5;
        const root = document.documentElement;
        root.style.scrollBehavior = 'auto';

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
            if (e.target.closest && e.target.closest('.mobile-menu, .lang-dropdown')) return;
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

    /* ---------- Yuxarıdakı scroll xətti + video parallax ---------- */
    function initScrollFx() {
        const bar = elements.progressBar;
        let ticking = false;

        const update = () => {
            ticking = false;
            const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            if (bar) bar.style.width = Math.min(100, Math.max(0, window.scrollY / max * 100)) + '%';

            if (REDUCE_MOTION) return;
            const vh = window.innerHeight;
            document.querySelectorAll('.media-content').forEach(v => {
                const r = v.parentElement.getBoundingClientRect();
                if (r.bottom < -100 || r.top > vh + 100) return;
                const k = ((r.top + r.height / 2) - vh / 2) / vh;           // -1 ... 1
                v.style.setProperty('--py', (Math.max(-1, Math.min(1, k)) * -22).toFixed(1) + 'px');
            });
        };
        const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
        window.addEventListener('scroll', req, { passive: true });
        window.addEventListener('resize', req);
        update();
        // xidmətlər yüklənəndən sonra da hesabla
        document.addEventListener('servicesRendered', update);
    }

    /* ---------- Sözlər maska içindən qalxır ---------- */
    function splitWords(el, base) {
        const text = el.textContent || '';
        const total = text.split(/\s+/).filter(Boolean).length;
        if (!total) return;
        const step = Math.min(0.05, 0.7 / total);
        let idx = 0;
        const walk = (node, target) => {
            node.childNodes.forEach(ch => {
                if (ch.nodeType === 3) {
                    ch.textContent.split(/(\s+)/).forEach(part => {
                        if (!part) return;
                        if (/^\s+$/.test(part)) { target.appendChild(document.createTextNode(' ')); return; }
                        const m = document.createElement('span'); m.className = 'rw';
                        const i = document.createElement('span'); i.className = 'rw-i';
                        i.textContent = part;
                        i.style.setProperty('--d', (base + idx * step).toFixed(3) + 's');
                        idx++;
                        m.appendChild(i); target.appendChild(m);
                    });
                } else if (ch.nodeName === 'BR') {
                    target.appendChild(document.createElement('br'));
                } else if (ch.nodeType === 1) {
                    const c = ch.cloneNode(false); target.appendChild(c); walk(ch, c);
                }
            });
        };
        const frag = document.createDocumentFragment();
        walk(el, frag);
        el.textContent = '';
        el.appendChild(frag);
    }

    // renderServices-dən sonra: sözləri böl, siyahılara sıra nömrəsi ver, düymələrə atom xətti qoş
    function decorateRows(container) {
        if (!container) return;
        container.querySelectorAll('.page-wrapper').forEach(row => {
            if (!REDUCE_MOTION) {
                const t = row.querySelector('.service-title span');
                const d = row.querySelector('.description');
                if (t) splitWords(t, 0.35);
                if (d) splitWords(d, 0.5);
            }
            row.querySelectorAll('.bullet-list li, .numbered-list li').forEach((li, i) => li.style.setProperty('--i', i));
        });
        document.dispatchEvent(new CustomEvent('servicesRendered'));
    }


    /* ============================================================
        9. INITIALIZATION
        ============================================================ */

    async function init() {
        // Translation və API çağırışlarını paralel başlat
        let currentLang = localStorage.getItem('selectedLang') || 'en';
        if (!SUPPORTED_LANGS.includes(currentLang)) currentLang = 'en';
        window.currentLang = currentLang;

        const translationsPromise = loadTranslations();
        const apiPromise = (async () => {
            await translationsPromise;   // xəta mesajları tərcümə olunsun
            return fetchAndRenderServices(currentLang);
        })();

        // Translation yüklənməsini gözlə (initLanguageSelector üçün lazımdır)
        await translationsPromise;

        initHeaderLogo();        // reveal hadisəsini dinləməsi üçün initPageTransition-dan ƏVVƏL
        try { initMenuAtoms(); initScrollFx(); initInertiaScroll(); initTitleAtoms(); initChatAtoms(); } catch (err) { console.warn('service fx', err); }
        initPageTransition();
        initLanguageSelector();
        initVideoAutoplay();
        setupNavButtons();

        if (elements.chatSection) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('active');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.15 });
            observer.observe(elements.chatSection);
        }

        // API yüklənməsini gözlə (xəta olarsa fallback göstəriləcək)
        await apiPromise;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    /* ============================================================
       GLOBAL CONTACT INFO UPDATER (Footer & Contact Page)
       ============================================================ */

    async function updateGlobalContactInfo() {
        try {
            // Admin paneldəki About məlumatlarını gətiririk
            const baseUrl = "https://cinechord-admin-production.up.railway.app";
            const response = await fetch(`${baseUrl}/api/about?lang=${window.currentLang || 'en'}`);

            if (!response.ok) {
                console.error("Məlumat tapılmadı");
                return;
            }

            const data = await response.json();

            if (data.email) {
                document.querySelectorAll('.global-email').forEach(el => {
                    el.textContent = data.email;
                    el.href = `mailto:${data.email}`;
                });
            }

            if (data.phone) {
                document.querySelectorAll('.global-phone').forEach(el => {
                    el.textContent = data.phone;
                    // tel: linki üçün boşluqları silirik (+994 50... -> +99450...)
                    el.href = `tel:${data.phone.replace(/\s+/g, '')}`;
                });
            }

            if (data.address) {
                document.querySelectorAll('.global-address').forEach(el => {
                    el.textContent = data.address;
                });
            }

        } catch (error) {
            console.error("Əlaqə məlumatları yenilənərkən xəta:", error);
        }
    }

    // Səhifə tam yüklənəndə funksiyanı işə sal
    document.addEventListener('DOMContentLoaded', () => {
        updateGlobalContactInfo();
    });

})();