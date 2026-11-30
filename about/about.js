/* ============================================================
   CineChord About - Main JavaScript
   Version: 11.2 - VIDEO INSIDE TEXT HERO + HOME HEADER
   ============================================================ */

(function() {
    'use strict';

    /* ============================================================
1. CONFIGURATION & CONSTANTS
       ============================================================ */
    
    const getBackendUrl = () => {
        return 'https://cinechord-admin-production.up.railway.app';
    };
    
    const LOW = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || Math.min(window.innerWidth, window.innerHeight) < 600;
    const CONFIG = {
        BACKEND_URL: getBackendUrl(),
        ENDPOINTS: {
            ABOUT: '/api/about'
        },
        // STATIC_VIDEO: '../videos/Showreel.mp4',
        
        PAGE_LOAD_DELAY: 100,
        NAVIGATION_DELAY: 900,
        FALLBACK_DELAY: 2000,
        LOGO_ENTRY_DELAY: 500,
        
        SCROLL_THROTTLE: 16,
        RETRY_ATTEMPTS: 2,
        RETRY_DELAY: 1000,
        REQUEST_TIMEOUT: 30000
    };

    /* ============================================================
2. DOM ELEMENT REFERENCES
       ============================================================ */
    
    const elements = {
        pageTransition: document.querySelector('.page-transition'),
        progressBarTop: document.querySelector('.progress-bar-top'),
        centerLogo: document.querySelector('.center-logo'),
                
        langSelector: document.getElementById('langSelector'),
        langGlobeBtn: document.getElementById('langGlobeBtn'),
        langOptions: document.querySelectorAll('.lang-option'),
        currentLangText: document.getElementById('currentLangText'),
        
        contentSection: document.querySelector('.content-section'),
        aboutVideo: document.getElementById('about-video'),
        
        mainTitle: document.getElementById('main-title'),
        subtitle: document.getElementById('subtitle'),
        whoWeAre: document.getElementById('who-we-are'),
        ourMission: document.getElementById('our-mission'),
        ourApproach: document.getElementById('our-approach'),
        emailLink: document.getElementById('email-link'),
        phoneLink: document.getElementById('phone-link'),
        address: document.getElementById('address'),
        
        // Why CineChord Section
        whyLabel: document.getElementById('why-label'),
        whyMediaContainer: document.getElementById('why-media-container'),
        whyTitle: document.getElementById('why-title'),
        whyDescription1: document.getElementById('why-description-1'),
        whyDescription2: document.getElementById('why-description-2'),
        
        // Team Section
        teamGrid: document.getElementById('team-grid')
    };

    let isTransitioning = false;

    /* ============================================================
3. UTILITY FUNCTIONS
       ============================================================ */
    
    function throttle(func, delay) {
        let lastCall = 0;
        return function(...args) {
            const now = new Date().getTime();
            if (now - lastCall < delay) return;
            lastCall = now;
            return func(...args);
        };
    }

    function fetchWithTimeout(url, options = {}, timeout = CONFIG.REQUEST_TIMEOUT) {
        return Promise.race([
            fetch(url, options),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Request timeout')), timeout)
            )
        ]);
    }

    async function retryFetch(fetchFn, attempts = CONFIG.RETRY_ATTEMPTS) {
        let lastError;
        for (let i = 0; i < attempts; i++) {
            try {
                return await fetchFn();
            } catch (error) {
                lastError = error;
                if (i < attempts - 1) {
                    const delay = CONFIG.RETRY_DELAY * Math.pow(2, i);
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }
        }
        throw lastError;
    }

    /* ---------- yumşaq scroll (panelin açılış sürətinə uyğun) ---------- */
    let autoScrollRaf = 0;
    let autoScrollPrev = '';

    function cancelAutoScroll() {
        if (!autoScrollRaf) return;
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = 0;
        document.documentElement.style.scrollBehavior = autoScrollPrev;
    }

    // istifadəçi özü scroll edəndə animasiya dayansın
    ['wheel', 'touchstart', 'keydown'].forEach(ev =>
        window.addEventListener(ev, cancelAutoScroll, { passive: true })
    );

    // inertia scroll (10.5) öz dayandırma funksiyasını bura qoyur
    let inertiaStop = () => {};

    function smoothScrollToY(targetY, duration) {
        cancelAutoScroll();
        inertiaStop();

        const root = document.documentElement;
        const startY = window.scrollY;
        const dist = targetY - startY;
        if (Math.abs(dist) < 2) return;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            window.scrollTo(0, targetY);
            return;
        }

        // CSS-dəki "scroll-behavior: smooth" kadr-kadr scrollla toqquşmasın
        autoScrollPrev = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';

        const t0 = performance.now();
        const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        function step(now) {
            const p = Math.min(1, (now - t0) / duration);
            window.scrollTo(0, startY + dist * ease(p));
            if (p < 1) {
                autoScrollRaf = requestAnimationFrame(step);
            } else {
                autoScrollRaf = 0;
                root.style.scrollBehavior = autoScrollPrev;
            }
        }
        autoScrollRaf = requestAnimationFrame(step);
    }

    /* ============================================================
       3.5 TEXT HELPERS — word-by-word mask reveal markup
       ============================================================ */

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function wrapWordsForReveal(text) {
        if (!text) return '';

        const clean = String(text).replace(/\r\n/g, '\n');
        const total = clean.split(/\s+/).filter(Boolean).length;

        // bütün sözlər ən çox 1.2 saniyəyə paylanır, amma qısa mətndə də
        // söz arası 0.04s-dən çox olmur (çox yavaş görünməsin)
        const step = Math.min(0.04, 1.2 / Math.max(total, 1));

        let i = 0;

        const html = clean
            .split('\n')
            .map(line =>
                line
                    .split(/\s+/)
                    .filter(Boolean)
                    .map(word => `<span class="word"><span class="word-inner" style="--i:${i++}">${escapeHtml(word)}</span></span>`)
                    .join(' ')
            )
            .join('<br>');

        return `<span class="bio-steps" style="--step:${step.toFixed(4)}s">${html}</span>`;
    }

    /* ============================================================
4. PAGE TRANSITION SYSTEM
       ============================================================ */
    
    function initPageTransition() {
        if (!elements.pageTransition) return;
        setTimeout(() => {
            elements.pageTransition.classList.add('page-loaded');
        }, CONFIG.PAGE_LOAD_DELAY);
    }

    function navigateWithTransition(href) {
        if (isTransitioning) return;
        isTransitioning = true;
        
        if (elements.pageTransition) {
            elements.pageTransition.classList.remove('page-loaded');
        }
        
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
6. LOGO ANIMATION
       ============================================================ */
    
    function initLogoAnimation() {
        setTimeout(() => {
            if (elements.centerLogo) {
                elements.centerLogo.classList.add('entry-done');
            }
        }, CONFIG.LOGO_ENTRY_DELAY);
    }

    /* ============================================================
6.5 HEADER LOQOSU (home ilə eyni: video bir dəfə oynayır, 12 san-dən bir təkrar)
       ============================================================ */

    function initHeaderLogo() {
        const v = document.querySelector('.center-logo .logo-video');
        if (!v) return;
        const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const INTERVAL = 12000;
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

        if (!REDUCE) {
            v.addEventListener('ended', () => {
                clearTimeout(timer);
                timer = setTimeout(replay, INTERVAL);
            });
        }
        setTimeout(replay, CONFIG.LOGO_ENTRY_DELAY + 300);
    }

    /* ============================================================
6.6 MENU DÜYMƏSİ: hover-də atomlardan yaranan xətt (home ilə eyni)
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
7. TRANSLATION SYSTEM (LOCALIZED)
       ============================================================ */

    async function loadTranslations() {
        window.translations = {
            "en": {
                "menu": "MENU",
                "close": "CLOSE",
                "home": "HOME",
                "work": "WORK",
                "service": "SERVICE",
                "archive": "ARCHIVE",
                "about": "ABOUT",
                "contact": "CONTACT",
                "who_we_are": "WHY CINECHORD",
                "meet_us": "MEET US",
                "get_in_touch": "GET IN TOUCH",
                "contact_headline": "WANT TO START A PROJECT?",
                "email_label": "EMAIL",
                "phone_label": "PHONE",
                "address_label": "ADDRESS",
                "address": "ADDRESS",
                "follow_us": "FOLLOW US",
                "copyright": "© 2025 CINE CHORD. ALL RIGHTS RESERVED.",
                "scroll": "SCROLL"
            },
            "az": {
                "menu": "MENYU",
                "close": "BAĞLA",
                "home": "ANA SƏHİFƏ",
                "work": "İŞLƏR",
                "service": "XİDMƏTLƏR",
                "archive": "ARXİV",
                "about": "HAQQIMIZDA",
                "contact": "ƏLAQƏ",
                "who_we_are": "NİYƏ CINECHORD",
                "meet_us": "KOMANDA",
                "get_in_touch": "ƏLAQƏ SAXLAYIN",
                "contact_headline": "LAYİHƏYƏ BAŞLAMAQ İSTƏYİRSİNİZ?",
                "email_label": "E-POÇT",
                "phone_label": "TELEFON",
                "address_label": "ÜNVAN",
                "address": "ÜNVAN",
                "follow_us": "BİZİ İZLƏYİN",
                "copyright": "© 2025 CINE CHORD. BÜTÜN HÜQUQLAR QORUNUR.",
                "scroll": "SCROLL"
            },
            "ru": {
                "menu": "МЕНЮ",
                "close": "ЗАКРЫТЬ",
                "home": "ГЛАВНАЯ",
                "work": "РАБОТЫ",
                "service": "УСЛУГИ",
                "archive": "АРХИВ",
                "about": "О НАС",
                "contact": "КОНТАКТЫ",
                "who_we_are": "ПОЧЕМУ CINECHORD",
                "meet_us": "КОМАНДА",
                "get_in_touch": "СВЯЗАТЬСЯ",
                "contact_headline": "ХОТИТЕ НАЧАТЬ ПРОЕКТ?",
                "email_label": "ЭЛ. ПОЧТА",
                "phone_label": "ТЕЛЕФОН",
                "address_label": "АДРЕС",
                "address": "АДРЕС",
                "follow_us": "МЫ В СОЦСЕТЯХ",
                "copyright": "© 2025 CINE CHORD. ВСЕ ПРАВА ЗАЩИЩЕНЫ.",
                "scroll": "СКРОЛЛ"
            }
        };
        return window.translations;
    }

    function applyTranslations(lang) {
        if (!window.translations || !window.translations[lang]) return;

        const t = window.translations[lang];
        window.currentLang = lang;

        document.querySelectorAll('[data-key]').forEach(el => {
            // menyunun mətnlərini menu.js özü idarə edir (burda toxunsaq menyu pozulur)
            if (el.closest('.mobile-menu')) return;
            const key = el.getAttribute('data-key');
            if (key && t[key]) {
                el.textContent = t[key];
            }
        });

        document.body.classList.remove('lang-az', 'lang-ru');
        if (lang === 'az') {
            document.body.classList.add('lang-az');
            document.documentElement.setAttribute('lang', 'az');
        } else if (lang === 'ru') {
            document.body.classList.add('lang-ru');
            document.documentElement.setAttribute('lang', 'ru');
        } else {
            document.documentElement.setAttribute('lang', 'en');
        }
    }

    /* ============================================================
8. GLOBE LANGUAGE SELECTOR
       ============================================================ */

    function initLanguageSelector() {
        if (!elements.langSelector || !elements.langGlobeBtn) return;
        
        const savedLang = localStorage.getItem('selectedLang') || 'en';
        window.currentLang = savedLang;
        
        applyTranslations(savedLang);
        
        elements.langOptions.forEach(option => {
            if (option.dataset.lang === savedLang) {
                option.classList.add('active');
                if (elements.currentLangText) elements.currentLangText.textContent = savedLang.toUpperCase();
            } else {
                option.classList.remove('active');
            }
        });
        
        elements.langGlobeBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            elements.langSelector.classList.toggle('active');
        };
        
        elements.langOptions.forEach(option => {
            option.onclick = function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const lang = option.dataset.lang;
                
                if (option.classList.contains('active')) {
                    elements.langSelector.classList.remove('active');
                    return;
                }
                
                elements.langOptions.forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');
                
                if (elements.currentLangText) elements.currentLangText.textContent = lang.toUpperCase();
                
                localStorage.setItem('selectedLang', lang);
                applyTranslations(lang);
                loadDynamicContent(lang);

                // Menyunun (menu.js) mətnlərini yeniləmək üçün
                document.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: lang } }));
                
                setTimeout(() => {
                    elements.langSelector.classList.remove('active');
                }, 200);
            };
        });
        
        document.addEventListener('click', (e) => {
            if (!elements.langSelector.contains(e.target)) {
                elements.langSelector.classList.remove('active');
            }
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && elements.langSelector.classList.contains('active')) {
                elements.langSelector.classList.remove('active');
            }
        });
    }

    /* ============================================================
9. VIDEO HANDLING (DYNAMIC VERSION)
       ============================================================ */
    
    function forceVideoPlay() {
        if (!elements.aboutVideo) return;
        
        elements.aboutVideo.muted = true;
        elements.aboutVideo.playsInline = true;
        elements.aboutVideo.autoplay = true;
        
        const playPromise = elements.aboutVideo.play();
        
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                setTimeout(() => {
                    if (elements.aboutVideo) elements.aboutVideo.play().catch(() => {});
                }, 500);
            });
        }
    }

    function loadStaticVideo() {
        if (!elements.aboutVideo) return;

        if (CONFIG.STATIC_VIDEO) {
            elements.aboutVideo.src = CONFIG.STATIC_VIDEO;
            elements.aboutVideo.load();
        } else {
            console.log("No video source provided (Admin or Static).");
            return;
        }

        elements.aboutVideo.addEventListener('loadeddata', function() {
            forceVideoPlay();
        }, { once: true });
    }

    if (elements.aboutVideo) {
        elements.aboutVideo.addEventListener('pause', function() {
            if (!document.hidden) forceVideoPlay();
        });

        document.addEventListener('visibilitychange', function() {
            if (!document.hidden && elements.aboutVideo) forceVideoPlay();
        });
        
        const interactionEvents = ['click', 'touchstart', 'scroll'];
        interactionEvents.forEach(eventType => {
            document.addEventListener(eventType, function initVideoOnInteraction() {
                forceVideoPlay();
                interactionEvents.forEach(type => {
                    document.removeEventListener(type, initVideoOnInteraction);
                });
            }, { once: true, passive: true });
        });
    }

    /* ============================================================
10. DYNAMIC CONTENT LOADING (SECURE & DYNAMIC)
       ============================================================ */
    
    let cachedApiData = null;

    async function loadDynamicContent(lang = 'en') {
        try {
            const normalizedLang = ['az', 'ru'].includes(lang) ? lang : 'en';
            const url = `${CONFIG.BACKEND_URL}${CONFIG.ENDPOINTS.ABOUT}?lang=${normalizedLang}`;
            
            const response = await retryFetch(() => 
                fetchWithTimeout(url, { method: 'GET' })
            );
            
            const apiData = await response.json();
            processApiData(apiData, normalizedLang);
            
        } catch (error) {
            console.error('❌ API error:', error);
            if (typeof showFallbackContent === 'function') {
                showFallbackContent(lang);
            }
        }
    }

    function processApiData(data, lang = 'en') {
        console.log('🔧 processApiData called');
        console.log('📦 API data received:', data);
        
        function formatText(text) {
            if (!text) return '';
            return text.replace(/\r\n/g, '<br>').replace(/\n/g, '<br>');
        }

        // Cloudinary optimizasiyalı HTTPS çevirici
        const ensureHttps = (url) => {
            if (!url) return null;
            
            url = url.replace('http://', 'https://');
            
            if (
                url.includes('cloudinary.com') &&
                url.includes('/video/upload/') &&
                !url.includes('/f_auto,q_auto,vc_auto/') &&
                !url.includes('/f_auto,q_auto/')
            ) {
                const uploadIndex = url.indexOf('/video/upload/');
                const before = url.substring(0, uploadIndex + '/video/upload/'.length);
                const after = url.substring(uploadIndex + '/video/upload/'.length);
                
                return `${before}f_auto,q_auto,vc_auto/${after}`;
            }
            
            return url;
        };

        const fallbackTitle = lang === 'az'
            ? "HAQQIMIZDA"
            : lang === 'ru'
                ? "О НАС"
                : "ABOUT US";

        const fallbackAddress = lang === 'az'
            ? "BAKI, AZƏRBAYCAN"
            : lang === 'ru'
                ? "БАКУ, АЗЕРБАЙДЖАН"
                : "BAKU, AZERBAIJAN";

        const fallbackWhyTitle = lang === 'az'
            ? "VİZUAL HEKAYƏLƏRİ YARADIRIZ"
            : lang === 'ru'
                ? "СОЗДАЁМ ВИЗУАЛЬНЫЕ ИСТОРИИ"
                : "WE CRAFT VISUAL STORIES";
        
        const content = {
            mainTitle: data.mainTitle || fallbackTitle,
            subTitle: data.subTitle || "",
            whoWeAreText: formatText(data.whoWeAreText || ''),
            ourMissionText: formatText(data.ourMissionText || ''),
            ourApproachText: formatText(data.ourApproachText || ''),
            email: data.email || "hello@cinechord.com",
            phone: data.phone || "+994 50 123 45 67",
            address: data.address || fallbackAddress,
            
            videoUrl: ensureHttps(data.videoUrl),
            
            // Why CineChord
            whyTitle: data.whyTitle || fallbackWhyTitle,
            whyDescription: data.whyDescription || "",
            whyMediaUrl: ensureHttps(data.whyMediaUrl),
            whyMediaType: data.whyMediaType || 'video',
            
            // Team
            teamMembers: data.teamMembers || []
        };
        
        console.log('👥 Team members in content:', content.teamMembers.length);
        
        populateContent(content);
    }

    function populateContent(content) {
        console.log('🎨 populateContent called');
        console.log('👥 Team members to populate:', content.teamMembers?.length || 0);
        
        const safeUpdate = (el, val, isHTML = false) => {
            if (el) {
                if (isHTML) el.innerHTML = val;
                else el.textContent = val;
            }
        };

        // 1. Main Title (text-mask hero: <h1 id="main-title"><span class="mask-line">)
        if (elements.mainTitle) {
            const span = elements.mainTitle.querySelector('span');
            if (span) {
                if (span.textContent !== content.mainTitle) {
                    if (span.firstChild && span.firstChild.nodeType === 3) span.firstChild.nodeValue = content.mainTitle;
                    else span.textContent = content.mainTitle;
                    window.dispatchEvent(new Event('cc:hero-text'));
                }
            } else {
                elements.mainTitle.innerHTML = `<span class="mask-line">${content.mainTitle}</span>`;
            }
            elements.mainTitle.setAttribute('data-text', content.mainTitle);
        }

        // Narıncı qatdakı klon başlıq da eyni mətni göstərsin
        document.querySelectorAll('.mask-title-clone .mask-line').forEach(s => {
            if (s.textContent !== content.mainTitle) s.textContent = content.mainTitle;
        });
        try { if (content.mainTitle) localStorage.setItem('cc_about_title_' + (localStorage.getItem('selectedLang') || 'en'), content.mainTitle); } catch (e) {}
        
        // 2. Text Content
        safeUpdate(elements.subtitle, content.subTitle);
        safeUpdate(elements.whoWeAre, content.whoWeAreText, true);
        safeUpdate(elements.ourMission, content.ourMissionText, true);
        safeUpdate(elements.ourApproach, content.ourApproachText, true);
        safeUpdate(elements.address, content.address);

        // 3. Email & Phone (footer elements)
        if (elements.emailLink) {
            elements.emailLink.href = `mailto:${content.email}`;
            const eSpan = elements.emailLink.querySelector('span');
            if(eSpan) {
                eSpan.textContent = content.email;
                eSpan.setAttribute('data-text', content.email);
            }
        }

        if (elements.phoneLink) {
            elements.phoneLink.href = `tel:${content.phone.replace(/\s/g, '')}`;
            const pSpan = elements.phoneLink.querySelector('span');
            if(pSpan) {
                pSpan.textContent = content.phone;
                pSpan.setAttribute('data-text', content.phone);
            }
        }
        
        // 3.5 Contact Section (ayrıca bölmə)
        const contactEmail = document.getElementById('contact-email');
        const contactPhone = document.getElementById('contact-phone');
        const contactAddress = document.getElementById('contact-address');

        if (contactEmail) {
            const span = contactEmail.querySelector('span');
            if (span) {
                span.textContent = content.email;
                contactEmail.setAttribute('data-text', content.email);
            }
            contactEmail.href = `mailto:${content.email}`;
        }

        if (contactPhone) {
            const span = contactPhone.querySelector('span');
            if (span) {
                span.textContent = content.phone;
                contactPhone.setAttribute('data-text', content.phone);
            }
            contactPhone.href = `tel:${content.phone.replace(/\s/g, '')}`;
        }

        if (contactAddress) {
            contactAddress.textContent = content.address;
        }
        
        // 4. Hero Video Handling (Secure)
        // Hero (OUR STORY yazısının içindəki video) = "Why CineChord" videosu.
        // Why media şəkildirsə və ya boşdursa, köhnə videoUrl istifadə olunur.
        const heroVideoUrl = (content.whyMediaType === 'video' && content.whyMediaUrl)
            ? content.whyMediaUrl
            : content.videoUrl;

        if (heroVideoUrl && elements.aboutVideo) {
            elements.aboutVideo.src = heroVideoUrl;
            elements.aboutVideo.load();
            elements.aboutVideo.addEventListener('loadeddata', function() {
                if (typeof forceVideoPlay === 'function') forceVideoPlay();
            }, { once: true });
        } else if (elements.aboutVideo) {
            if (typeof loadStaticVideo === 'function') loadStaticVideo();
        }
        
        // 5. Why Section & Team
        populateWhySection(content);
        
        console.log('🚀 Calling populateTeamMembers with', content.teamMembers?.length || 0, 'members');
        populateTeamMembers(content.teamMembers || []);
    }

    function populateWhySection(content) {
        // 1. Başlıq
        if (elements.whyTitle) {
            elements.whyTitle.textContent = content.whyTitle;
        }
        
        // 2. Description split
        if (content.whyDescription && elements.whyDescription1 && elements.whyDescription2) {
            
            const cleanText = content.whyDescription.trim();
            
            // Method 1: Double line break
            let parts = cleanText.split(/\n\n+|\r\n\r\n+|<br\s*\/?>\s*<br\s*\/?>/gi);
            
            if (parts.length >= 2 && parts[0].length > 10 && parts[1].length > 10) {
                elements.whyDescription1.innerHTML = parts[0].trim().replace(/\n/g, '<br>');
                elements.whyDescription2.innerHTML = parts[1].trim().replace(/\n/g, '<br>');
            } else {
                // Method 2: Single line break
                parts = cleanText.split(/\n+|\r\n+/);
                
                if (parts.length >= 2) {
                    const midIndex = Math.ceil(parts.length / 2);
                    const firstHalf = parts.slice(0, midIndex).join('<br>').trim();
                    const secondHalf = parts.slice(midIndex).join('<br>').trim();
                    
                    elements.whyDescription1.innerHTML = firstHalf;
                    elements.whyDescription2.innerHTML = secondHalf;
                } else {
                    // Method 3: Character-based split
                    const totalLength = cleanText.length;
                    
                    if (totalLength < 100) {
                        elements.whyDescription1.innerHTML = cleanText;
                        elements.whyDescription2.innerHTML = '';
                    } else {
                        const midPoint = Math.floor(totalLength / 2);
                        const breakChars = ['. ', '! ', '? ', ', ', '; ', ' '];
                        let splitIndex = midPoint;
                        
                        for (const breakChar of breakChars) {
                            const nearestBreak = cleanText.indexOf(breakChar, midPoint - 100);
                            if (nearestBreak > midPoint - 100 && nearestBreak < midPoint + 100) {
                                splitIndex = nearestBreak + breakChar.length;
                                break;
                            }
                        }
                        
                        if (splitIndex === midPoint) {
                            splitIndex = cleanText.lastIndexOf(' ', midPoint);
                            if (splitIndex === -1 || splitIndex < midPoint - 100) {
                                splitIndex = cleanText.indexOf(' ', midPoint);
                            }
                        }
                        
                        const firstHalf = cleanText.substring(0, splitIndex).trim();
                        const secondHalf = cleanText.substring(splitIndex).trim();
                        
                        elements.whyDescription1.innerHTML = firstHalf.replace(/\n/g, '<br>');
                        elements.whyDescription2.innerHTML = secondHalf.replace(/\n/g, '<br>');
                    }
                }
            }
        }
        
        // 3. Media (Video/Image)
        if (elements.whyMediaContainer && content.whyMediaUrl) {
            if (content.whyMediaType === 'video') {
                elements.whyMediaContainer.innerHTML = `
                    <video autoplay muted loop playsinline class="side-video">
                        <source src="${content.whyMediaUrl}" type="video/mp4">
                    </video>
                `;
                const video = elements.whyMediaContainer.querySelector('video');
                if (video) {
                    video.play().catch(() => {
                        setTimeout(() => video.play().catch(() => {}), 500);
                    });
                }
            } else {
                elements.whyMediaContainer.innerHTML = `
                    <img src="${content.whyMediaUrl}" alt="Why CineChord" class="side-video" style="object-fit: cover;">
                `;
            }
        } else if (elements.whyMediaContainer) {
            elements.whyMediaContainer.innerHTML = `<div class="placeholder-video-bg"></div>`;
        }
    }

    /* ============================================================
       TEAM MEMBERS — simple grid, click scrolls to a detail stage
       ============================================================ */

    function populateTeamMembers(teamMembers) {
        console.log('🔍 populateTeamMembers called');
        
        if (!elements.teamGrid) {
            console.error('❌ Team grid element NOT FOUND!');
            return;
        }

        const isMobile = window.matchMedia('(max-width: 768px)').matches;
        const currentLang = localStorage.getItem('selectedLang') || 'en';

        const getLocalizedMemberField = (member, field) => {
            if (currentLang === 'az') return member[`${field}Az`] || member[field] || '';
            if (currentLang === 'ru') return member[`${field}Ru`] || member[field] || '';
            return member[field] || '';
        };

        if (!teamMembers || !teamMembers.length) {
            console.warn('⚠️ No team members data available');
            elements.teamGrid.innerHTML = '<p style="color: rgba(255,255,255,0.5); text-align: center; padding: 40px;">No team members available.</p>';
            return;
        }

        const sorted = teamMembers.slice().sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

        const teamHTML = sorted.map((member, index) => {
            // MOBİL SIĞORTA: Mobildə birbaşa 'active' klassı veririk ki, gizli qalmasın
            const cardClass = isMobile ? 'chew-card active force-visible' : 'chew-card reveal-item';

            const name = getLocalizedMemberField(member, 'name');
            const role = getLocalizedMemberField(member, 'role');

            return `
                <div class="${cardClass}" data-index="${index}" role="button" tabindex="0" aria-label="${escapeHtml(name)}">
                    <div class="chew-img-box">
                        <img src="${(member.imageUrl || '').replace('http://', 'https://')}"
                             alt="${escapeHtml(name)}"
                             loading="lazy">
                        <span class="view-hint" aria-hidden="true"></span>
                    </div>
                    <div class="chew-card-head">
                        <div class="member-name">${escapeHtml(name)}</div>
                        <div class="member-role">${escapeHtml(role)}</div>
                    </div>
                </div>
            `;
        }).join('');

        // shared detail stage, appended once after the cards
        const detailHTML = `
            <div class="team-detail" id="team-detail-stage">
                <div class="team-detail-inner">
                    <button type="button" class="team-detail-close" aria-label="Close">&times;</button>
                    <div class="team-detail-photo"><img alt=""></div>
                    <div class="team-detail-text">
                        <div class="team-detail-name"></div>
                        <div class="team-detail-role"></div>
                        <p class="team-detail-bio"></p>
                    </div>
                </div>
            </div>
        `;

        elements.teamGrid.innerHTML = teamHTML + detailHTML;

        const detailStage = elements.teamGrid.querySelector('#team-detail-stage');
        const detailInner = detailStage.querySelector('.team-detail-inner');
        const detailPhoto = detailStage.querySelector('.team-detail-photo img');
        const detailName = detailStage.querySelector('.team-detail-name');
        const detailRole = detailStage.querySelector('.team-detail-role');
        const detailBio = detailStage.querySelector('.team-detail-bio');
        const detailClose = detailStage.querySelector('.team-detail-close');

        let lastOpenedCard = null;

        function fillDetail(member) {
            const name = getLocalizedMemberField(member, 'name');
            const role = getLocalizedMemberField(member, 'role');
            const bio = getLocalizedMemberField(member, 'bio');

            detailPhoto.src = (member.imageUrl || '').replace('http://', 'https://');
            detailPhoto.alt = name;
            detailName.textContent = name;
            detailRole.textContent = role;
            detailBio.innerHTML = wrapWordsForReveal(bio);
        }

        function closeDetail() {
            const returnTo = lastOpenedCard;

            detailStage.classList.remove('active');
            elements.teamGrid.querySelectorAll('.chew-card.is-active').forEach(c => c.classList.remove('is-active'));
            lastOpenedCard = null;

            // scroll back to whichever card opened the panel
            if (returnTo) {
                const r = returnTo.getBoundingClientRect();
                const y = r.top + window.scrollY - (window.innerHeight - r.height) / 2;
                smoothScrollToY(y, isMobile ? 1300 : 1100);
            }
        }

        function openDetail(member, cardEl) {
            const wasOpen = detailStage.classList.contains('active');
            const isSameCard = cardEl && cardEl.classList.contains('is-active');

            elements.teamGrid.querySelectorAll('.chew-card.is-active').forEach(c => c.classList.remove('is-active'));
            if (cardEl) cardEl.classList.add('is-active');
            lastOpenedCard = cardEl || lastOpenedCard;

            if (wasOpen && !isSameCard) {
                // panel already open for someone else — cross-fade the content
                detailInner.style.transition = 'opacity .65s ease';
                detailInner.style.opacity = '0';
                setTimeout(() => {
                    fillDetail(member);
                    detailInner.style.opacity = '1';
                    setTimeout(() => { detailInner.style.transition = ''; }, 670);
                }, 560);
                return;
            }

            fillDetail(member);
            requestAnimationFrame(() => {
                detailStage.classList.add('active');
                const y = detailStage.getBoundingClientRect().top + window.scrollY;
                smoothScrollToY(y, isMobile ? 1800 : 1500);
            });
        }

        if (detailClose) {
            detailClose.addEventListener('click', (e) => {
                e.stopPropagation();
                closeDetail();
            });
        }

        elements.teamGrid.querySelectorAll('.chew-card').forEach(card => {
            const idx = parseInt(card.getAttribute('data-index'), 10);
            const member = sorted[idx];
            if (!member) return;

            card.addEventListener('click', () => openDetail(member, card));
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openDetail(member, card);
                }
            });
        });

        // Aktivasiya məntiqi (scroll-reveal on page load)
        if (isMobile) {
            const cards = elements.teamGrid.querySelectorAll('.chew-card');
            cards.forEach(card => {
                card.style.opacity = '1';
                card.style.visibility = 'visible';
                card.style.transform = 'none';
                card.style.filter = 'none';
            });
        } else {
            const observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('active');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1, rootMargin: '100px' });

            elements.teamGrid.querySelectorAll('.reveal-item').forEach(el => observer.observe(el));
        }
    }

    /* ============================================================
10.5 INERTIA SCROLL (ağır, süzülən scroll)
       ------------------------------------------------------------
       Mouse çarxı səhifəni birbaşa tərpətmir: hədəf mövqe yığılır,
       real scroll isə ona doğru yavaş-yavaş "yaxınlaşır". Nəticədə
       çarxı bir dəfə fırladanda səhifə özü süzülür və sonda
       yumşaq, ağır şəkildə dayanır.
       ============================================================ */

    function initInertiaScroll() {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const EASE = 0.045;   // kiçik = daha ağır və uzun süzülmə (0.03 – 0.12)
        const WHEEL = 1.5;    // çarxın hər addımının məsafəsi (1 = normal)

        const root = document.documentElement;
        root.style.scrollBehavior = 'auto'; // CSS smooth kadr-kadr scrollla toqquşmasın

        let current = window.scrollY;
        let target = current;
        let raf = 0;
        let last = 0;

        const maxY = () => Math.max(0, root.scrollHeight - window.innerHeight);
        const clamp = (v) => Math.min(Math.max(v, 0), maxY());

        function tick(now) {
            const dt = Math.min(now - last, 50);
            last = now;

            const diff = target - current;
            if (Math.abs(diff) < 0.4) {
                current = target;
                window.scrollTo(0, current);
                raf = 0;
                return;
            }

            // kadr sürətindən asılı olmayan yaxınlaşma
            const k = 1 - Math.pow(1 - EASE, dt / 16.667);
            current += diff * k;
            window.scrollTo(0, current);
            raf = requestAnimationFrame(tick);
        }

        function stop() {
            if (raf) cancelAnimationFrame(raf);
            raf = 0;
            current = target = window.scrollY;
        }
        inertiaStop = stop;

        window.addEventListener('wheel', (e) => {
            if (e.ctrlKey) return; // zoom
            if (document.body.classList.contains('menu-is-open')) return;
            if (e.target.closest && e.target.closest('.mobile-menu, .lang-dropdown')) return;

            e.preventDefault();

            if (!raf) {
                current = window.scrollY;
                target = current;
            }

            let dy = e.deltaY;
            if (e.deltaMode === 1) dy *= 32;
            else if (e.deltaMode === 2) dy *= window.innerHeight;

            target = clamp(target + dy * WHEEL);

            if (!raf) {
                last = performance.now();
                raf = requestAnimationFrame(tick);
            }
        }, { passive: false });

        // scrollbar sürükləmə, klaviatura və s. ilə scroll olanda mövqe sinxron qalsın
        window.addEventListener('scroll', () => {
            if (!raf && !autoScrollRaf) {
                current = target = window.scrollY;
            }
        }, { passive: true });

        window.addEventListener('resize', () => {
            if (!raf) current = target = window.scrollY;
        });
    }

    /* ============================================================
10.6 SCROLL REVEAL (hərf-hərf yazılma effekti)
       ============================================================ */

    /* sözlər maska içindən yumşaq qalxır (hər söz öz xəttində "doğulur") */
    function splitIntoTyping(el, baseDelay) {
        const text = el.textContent || '';
        const total = text.split(/\s+/).filter(Boolean).length;
        if (!total) return;

        // bütün mətn ~1.1 saniyəyə pilləli açılsın, söz arası ən çox 0.08s
        const step = Math.min(0.05, 0.7 / Math.max(total, 1));
        let idx = 0;

        const walk = (node, target) => {
            node.childNodes.forEach(child => {
                if (child.nodeType === 3) {
                    child.textContent.split(/(\s+)/).forEach(part => {
                        if (!part) return;
                        if (/^\s+$/.test(part)) {
                            target.appendChild(document.createTextNode(' '));
                            return;
                        }
                        const mask = document.createElement('span');
                        mask.className = 'rw';
                        const inner = document.createElement('span');
                        inner.className = 'rw-i';
                        inner.textContent = part;
                        inner.style.setProperty('--d', (baseDelay + idx * step).toFixed(3) + 's');
                        idx++;
                        mask.appendChild(inner);
                        target.appendChild(mask);
                    });
                } else if (child.nodeName === 'BR') {
                    target.appendChild(document.createElement('br'));
                } else if (child.nodeType === 1) {
                    const clone = child.cloneNode(false);
                    target.appendChild(clone);
                    walk(child, clone);
                }
            });
        };

        const frag = document.createDocumentFragment();
        walk(el, frag);
        el.textContent = '';
        el.appendChild(frag);
    }

    function initScrollReveal() {
        if (!('IntersectionObserver' in window)) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        // hərf-hərf yazılan elementlər
        const typed = '.sidebar-label, .big-statement, .desc-text, .subtitle, .contact-big-title';
        // bütöv blok kimi aşağıdan çıxan elementlər
        const blocks = '.contact-block, .footer-col';

        const items = Array.from(document.querySelectorAll(typed + ',' + blocks));

        // eyni valideyndəki qardaşlar pilləli çıxsın
        const counters = new Map();
        items.forEach(el => {
            const parent = el.parentElement;
            const n = counters.get(parent) || 0;
            counters.set(parent, n + 1);
            const delay = Math.min(n * 0.12, 0.4);

            el.style.setProperty('--rv-delay', delay.toFixed(2) + 's');
            el.classList.add('rv');

            if (el.matches(typed)) {
                el.classList.add('rv-type');
                splitIntoTyping(el, delay + 0.1);
            }
        });

        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('rv-in');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

        items.forEach(el => io.observe(el));
    }

    /* ============================================================
10.8 HERO ATOMLARI (OUR STORY) — home-dakı CINECHORD effekti ilə eyni
       1) Yaranma: atomlar ekranın kənarlarından axıb hərflərə yığılır,
          hərf xətləri sıfırdan çəkilir, sonra video hərflərin içində açılır.
       2) Hover: kursor yazıya yaxınlaşanda hərflərin kənarından ağ xətlər
          keçir, ətrafda atomlar üzə çıxıb iki yana yarılır.
       ============================================================ */

    function heroVeilCreate(section) {
        if (!section || section.querySelector('.hero-veil')) return;
        const v = document.createElement('div');
        v.className = 'hero-veil';
        v.setAttribute('aria-hidden', 'true');
        section.appendChild(v);
        // sığorta: nə olursa olsun pərdə açılsın
        setTimeout(() => { v.style.opacity = ''; v.classList.add('is-open'); }, 9000);
    }

    /* "SCROLL" yazısı: yazı yarandıqdan sonra görünür, skroll edəndə itir */
    function heroScrollHint(section) {
        if (!section || section.querySelector('.hero-scroll')) return;
        const el = document.createElement('div');
        el.className = 'hero-scroll';
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = '<span class="hero-scroll-text" data-key="scroll">SCROLL</span><span class="hero-scroll-line"></span>';
        section.appendChild(el);
        const show = () => el.classList.add('is-on');
        setTimeout(show, 7000); // sığorta
        window.addEventListener('cc:hero-done', show, { once: true });
        window.addEventListener('scroll', () => {
            el.classList.toggle('is-gone', window.scrollY > 40);
        }, { passive: true });
    }

    function initHeroAtoms(section) {
        if (!section) return;
        const veil = section.querySelector('.hero-veil');
        const open = () => { if (veil) { veil.style.opacity = ''; veil.classList.add('is-open'); } window.dispatchEvent(new Event('cc:hero-done')); };
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { open(); return; }

        try {
            const line = section.querySelector('.text-mask .mask-line');
            const node = line && line.firstChild;
            if (!node || node.nodeType !== 3) { open(); return; }

            const dpr = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
            const TAU = Math.PI * 2;
            const c01 = v => Math.max(0, Math.min(1, v));
            const sst = v => v * v * (3 - 2 * v);
            const damp = (k, dt) => 1 - Math.exp(-k * dt);
            const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

            let sr = section.getBoundingClientRect();
            let W = sr.width, H = sr.height;

            /* --- hərflərin yeri --- */
            const cs = getComputedStyle(line);
            const fs = parseFloat(cs.fontSize) || 100;
            const up = cs.textTransform === 'uppercase';
            let txt = node.nodeValue;
            const rg = document.createRange();
            let chars = [];
            const measureChars = () => {
                sr = section.getBoundingClientRect();
                chars = [];
                for (let i = 0; i < txt.length; i++) {
                    const ch = txt.charAt(i);
                    if (/\s/.test(ch)) continue;
                    rg.setStart(node, i); rg.setEnd(node, i + 1);
                    const r = rg.getBoundingClientRect();
                    chars.push({ ch: up ? ch.toUpperCase() : ch, x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height });
                }
            };
            measureChars();
            if (!chars.length || W * H > 6e6) { open(); return; }

            const font = (cs.fontStyle || 'normal') + ' ' + (cs.fontWeight || 700) + ' ' + fs + 'px ' + cs.fontFamily;
            const oc = document.createElement('canvas');
            oc.width = Math.ceil(W); oc.height = Math.ceil(H);
            const o = oc.getContext('2d', { willReadFrequently: true });
            o.font = font; o.textBaseline = 'alphabetic';
            const m0 = o.measureText('H');
            const asc = m0.fontBoundingBoxAscent || fs * 0.8, dsc = m0.fontBoundingBoxDescent || fs * 0.2;
            const baseY = c => c.y + (c.h - (asc + dsc)) / 2 + asc;

            // yazının sərhədləri
            let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9, sw = 0;
            const bounds = () => {
                bx0 = 1e9; bx1 = -1e9; by0 = 1e9; by1 = -1e9; sw = 0;
                chars.forEach(c => { bx0 = Math.min(bx0, c.x); bx1 = Math.max(bx1, c.x + c.w); by0 = Math.min(by0, c.y); by1 = Math.max(by1, c.y + c.h); sw += c.w; });
            };
            bounds();
            const R = () => Math.max(60, Math.min(260, sw / chars.length * 1.8));

            /* --- hədəf nöqtələr: hərf piksellərindən --- */
            const buildTargets = () => {
                o.clearRect(0, 0, oc.width, oc.height);
                o.fillStyle = '#fff';
                chars.forEach(c => o.fillText(c.ch, c.x, baseY(c)));
                const step = Math.max(5, Math.round(fs / 21));
                const pts = [];
                chars.forEach(c => {
                    const x0 = Math.max(0, Math.floor(c.x)), y0 = Math.max(0, Math.floor(c.y));
                    const x1 = Math.min(oc.width, Math.ceil(c.x + c.w)), y1 = Math.min(oc.height, Math.ceil(c.y + c.h));
                    const ww = x1 - x0, hh = y1 - y0;
                    if (ww < 1 || hh < 1) return;
                    const d = o.getImageData(x0, y0, ww, hh).data;
                    for (let y = 0; y < hh; y += step) for (let x = 0; x < ww; x += step)
                        if (d[(y * ww + x) * 4 + 3] > 128) pts.push({ tx: x0 + x + (Math.random() - .5) * 2, ty: y0 + y + (Math.random() - .5) * 2 });
                });
                return pts;
            };
            const targets = buildTargets();
            if (!targets.length) { open(); return; }

            const cv = document.createElement('canvas');
            cv.setAttribute('aria-hidden', 'true');
            cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:4;pointer-events:none;display:block;';
            section.appendChild(cv);
            const cx = cv.getContext('2d');
            const fit = () => {
                sr = section.getBoundingClientRect();
                W = sr.width; H = sr.height;
                cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
                cx.setTransform(dpr, 0, 0, dpr, 0, 0);
            };
            fit();

            /* --- yaranma atomları --- */
            const mkAtoms = () => Array.from({ length: 1300 }, (_, ii) => {
                const bp = targets[Math.floor(Math.random() * targets.length)];
                const jr = fs * 0.1 * Math.sqrt(Math.random()), ja = Math.random() * TAU;
                const tx = bp.tx + Math.cos(ja) * jr, ty = bp.ty + Math.sin(ja) * jr;
                const side = Math.floor(Math.random() * 4);
                const sx = side === 0 ? -30 : side === 1 ? W + 30 : Math.random() * W;
                const sy = side === 2 ? -30 : side === 3 ? H + 30 : Math.random() * H;
                const dx = tx - sx, dy = ty - sy, len = Math.hypot(dx, dy) || 1, bend = (Math.random() - .5) * 0.8 * len;
                return {
                    sx, sy, tx, ty, cx: (sx + tx) / 2 - dy / len * bend, cy: (sy + ty) / 2 + dx / len * bend,
                    delay: Math.random() * 0.25, dur: 0.9 + Math.random() * 0.5,
                    node: ii < 48, r: ii < 48 ? 1.0 + Math.random() * 1.2 : 0.55 + fs / 700,
                    ph: Math.random() * TAU, fq: (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .9), wb: 8 + Math.random() * 22
                };
            });
            let wr = { t0: performance.now(), at: mkAtoms() };

            /* --- hover sahəsi (home ilə eyni) --- */
            let atoms = [], fKey = '';
            const buildField = () => {
                const key = W + 'x' + H + '|' + bx1 + 'x' + by1;
                if (key === fKey) return;
                fKey = key;
                const m = R() * 0.85;
                const x0 = bx0 - m, y0 = by0 - m * 0.7;
                const w = (bx1 - bx0) + m * 2, hh = (by1 - by0) + m * 1.4;
                const cell = 31 * Math.max(0.35, R() / 127), cols = Math.ceil(w / cell), rows = Math.ceil(hh / cell);
                atoms = [];
                for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
                    const k = Math.random();
                    const hx0 = x0 + (i + Math.random()) * cell, hy0 = y0 + (j + Math.random()) * cell;
                    const nd = Math.hypot((hx0 - (x0 + w / 2)) / (w / 2), (hy0 - (y0 + hh / 2)) / (hh / 2));
                    const ef = 1 - Math.min(1, Math.max(0, (nd - 0.42) / 0.58)); const efs = ef * ef * (3 - 2 * ef);
                    if (efs < 0.03 || Math.random() > 0.35 + 0.65 * efs) continue;
                    atoms.push({
                        ef: efs, hx: hx0, hy: hy0,
                        r: k < 0.1 ? 2.5 + Math.random() * 1.5 : k < 0.4 ? 1.5 + Math.random() * 1.0 : 0.8 + Math.random() * 0.8,
                        ph: Math.random() * TAU, fq: (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .8), wb: 20 + Math.random() * 34,
                        w2: 0.5 + Math.random() * 1.1, p2: Math.random() * TAU,
                        g: .55 + Math.random() * .95, side: Math.random() < .5 ? -1 : 1,
                        tw: Math.random() * TAU, x: 0, y: 0, vx: 0, vy: 0, init: false, or: Math.random() < 0.12
                    });
                }
            };

            const st = { px: -9999, py: -9999, out: true, sx: -9999, sy: -9999, rad: 0, act: 0, mvx: 0, mvy: 0, en: 0, at: 0, bt: 0, ct: 0, lastT: 0, lastX: 0, lastY: 0 };
            let sweep = null;
            window.addEventListener('mousemove', e => {
                const r = section.getBoundingClientRect();
                const nx = e.clientX - r.left, ny = e.clientY - r.top, nt = performance.now();
                if (nx < 0 || ny < 0 || nx > r.width || ny > r.height) { st.out = true; return; }
                if (st.lastT) {
                    const d = Math.max(8, nt - st.lastT) / 1000;
                    st.mvx += ((nx - st.lastX) / d - st.mvx) * 0.35; st.mvy += ((ny - st.lastY) / d - st.mvy) * 0.35;
                }
                st.lastT = nt; st.lastX = nx; st.lastY = ny; st.px = nx; st.py = ny; st.out = false;
            }, { passive: true });
            document.addEventListener('mouseleave', () => { st.out = true; });
            window.addEventListener('resize', () => { fit(); measureChars(); bounds(); fKey = ''; });
            window.addEventListener('cc:hero-text', () => { txt = node.nodeValue; fit(); measureChars(); bounds(); fKey = ''; });

            let last = performance.now(), visible = true, raf = 0;
            if ('IntersectionObserver' in window) {
                new IntersectionObserver(es => {
                    visible = es[0].isIntersecting;
                    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
                }).observe(section);
            }

            const strokeChars = (style, lw, dashes, ph) => {
                cx.lineWidth = lw; cx.strokeStyle = style;
                dashes.forEach(([dash, off]) => {
                    cx.setLineDash(dash); cx.lineDashOffset = off(ph);
                    chars.forEach(c => cx.strokeText(c.ch, c.x, baseY(c)));
                });
                cx.setLineDash([]);
            };

            function tick(now) {
                raf = 0;
                const dt = Math.min(0.05, (now - last) / 1000); last = now;
                cx.clearRect(0, 0, W, H);
                const r = R();

                /* ---- yaranma ---- */
                if (wr) {
                    const el = (now - wr.t0) / 1000;
                    const L0 = 0.15, Ld = 1.2, L1 = L0 + Ld;
                    const prog = c01((el - L0) / Ld), gr = sst(c01((el - L0) / 1.4));
                    const sa = sst(c01((el - L1 + 0.3) / 0.5));
                    const se = sst(c01((el - L1 + 0.1) / 0.9));
                    const atomA = 1 - sa;
                    const pts = [], dotsA = [], dotsB = [];
                    if (atomA > 0.01) wr.at.forEach(p => {
                        const u = (el - p.delay) / p.dur;
                        if (u <= 0) return;
                        const k = u >= 1 ? 1 : 1 - Math.pow(1 - u, 4), q = 1 - k;
                        let x = q * q * p.sx + 2 * q * k * p.cx + k * k * p.tx;
                        let y = q * q * p.sy + 2 * q * k * p.cy + k * k * p.ty;
                        const ang = el * p.fq + p.ph, oo = k * k;
                        x += Math.cos(ang) * p.wb * oo; y += Math.sin(ang * 1.13) * p.wb * 0.8 * oo;
                        if (p.node) pts.push({ x, y, r: p.r, node: true, al: Math.min(1, u * 4) * atomA });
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
                    // hərf xətləri sıfırdan çəkilir
                    if (el > L0) {
                        cx.save();
                        cx.font = font; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round'; cx.lineCap = 'round';
                        const ga = sst(c01((el - L0) / 1.0)), lineA = 1 - se, ct = st.ct;
                        strokeChars('rgba(255,255,255,' + (0.95 * lineA * ga) + ')', 1.5,
                            [[[56 * gr + 1, 105], p => -p], [[18 * gr + 1, 70], p => p * 0.7 + 60]], ct);
                        cx.restore();
                    }
                    st.ct += dt * 24;
                    // pərdə açılır: video hərflərin içində görünür
                    if (veil) veil.style.opacity = String(1 - se);
                    if (el > L1 + 1.0) {
                        wr = null; open();
                    }
                }

                /* ---- hover ---- */
                let tx = st.px, ty = st.py, want = 0;
                if (!wr && !st.out && st.px > -9000) {
                    const m = r * 0.45, top = by0 + (by1 - by0) * 0.14, bot = by1 - (by1 - by0) * 0.14;
                    const dx = Math.max(bx0 - st.px, 0, st.px - bx1), dy = Math.max(top - st.py, 0, st.py - bot);
                    const p = Math.max(0, 1 - Math.hypot(dx, dy) / m);
                    want = p * p * (3 - 2 * p);
                }
                if (sweep) {
                    const p = Math.min(1, (now - sweep.t0) / sweep.dur);
                    tx = sweep.x0 + (sweep.x1 - sweep.x0) * ease(p);
                    ty = sweep.y + Math.sin(p * 7) * 14;
                    want = 1;
                    if (p >= 1) sweep = null;
                }
                st.act += (want - st.act) * damp(5, dt);
                st.rad += (r * want - st.rad) * damp(7, dt);
                if (st.sx < -9000 || st.act < 0.05) { st.sx = tx; st.sy = ty; }
                st.sx += (tx - st.sx) * damp(14, dt);
                st.sy += (ty - st.sy) * damp(14, dt);
                if (now - st.lastT > 90) { st.mvx *= Math.exp(-4 * dt); st.mvy *= Math.exp(-4 * dt); }
                const speed = Math.hypot(st.mvx, st.mvy);
                const target = Math.min(3, speed / 450);
                st.en += (target - st.en) * damp(target > st.en ? 3.6 : 1.5, dt);
                st.at += dt * (0.045 + st.en * 1.4);
                st.ct += dt * (st.en * 160);
                st.bt += dt * (0.085 + st.en * 0.7);

                // hərflərin kənarı boyunca keçən ağ xətlər
                if (st.act > 0.02) {
                    cx.save();
                    cx.font = font; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.lineCap = 'round';
                    const g = cx.createRadialGradient(st.sx, st.sy, 0, st.sx, st.sy, r * 1.6);
                    g.addColorStop(0, 'rgba(255,255,255,' + st.act + ')');
                    g.addColorStop(0.6, 'rgba(255,255,255,' + (0.85 * st.act) + ')');
                    g.addColorStop(1, 'rgba(255,255,255,0)');
                    const gd = cx.createRadialGradient(st.sx, st.sy, 0, st.sx, st.sy, r * 1.5);
                    gd.addColorStop(0, 'rgba(0,0,0,' + (0.7 * st.act) + ')');
                    gd.addColorStop(1, 'rgba(0,0,0,0)');
                    const ph = st.ct + st.bt * 24;
                    const dashes = [[[56, 105], p => -p], [[18, 70], p => p * 0.7 + 60]];
                    strokeChars(gd, 3.4, dashes, ph);
                    strokeChars(g, 1.5, dashes, ph);
                    cx.restore();
                }

                // atomlar: sabit sahə; kursorun yanındakılar görünür, mouse keçəndə iki yana yarılır
                if (st.act > 0.02) {
                    buildField();
                    const pos = [], vr = r * 1.2;
                    const spd = Math.hypot(st.mvx, st.mvy), ux = spd > 1 ? st.mvx / spd : 0, uy = spd > 1 ? st.mvy / spd : 0;
                    const sm = Math.min(1, Math.max(0, (spd - 50) / 450));
                    const K = 30, C = 5.2, steps = 2, hs = dt / steps, lim = r * 0.55;
                    for (let n = 0; n < atoms.length; n++) {
                        const a = atoms[n];
                        const ang = st.bt * a.fq * 2.4 + a.ph, ang2 = st.bt * a.w2 * 1.7 + a.p2;
                        const gx = a.hx + Math.cos(ang) * a.wb + Math.cos(ang2) * a.wb * 0.45;
                        const gy = a.hy + Math.sin(ang * 1.13) * a.wb * 0.85 + Math.sin(ang2 * 0.8) * a.wb * 0.45;
                        if (!a.init) { a.x = gx; a.y = gy; a.vx = 0; a.vy = 0; a.init = true; }
                        const dc = Math.hypot(a.x - st.sx, a.y - st.sy), hm = Math.hypot(a.hx - st.sx, a.hy - st.sy);
                        if (dc > vr * 1.6 + 40 && hm > vr * 1.6 + 40 && Math.abs(a.vx) + Math.abs(a.vy) < 1) { a.x = gx; a.y = gy; continue; }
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
                        const ex = a.x - gx, ey = a.y - gy, el2 = Math.hypot(ex, ey);
                        if (el2 > lim) { a.x = gx + ex / el2 * lim; a.y = gy + ey / el2 * lim; }
                        const dv = Math.hypot(a.x - st.sx, a.y - st.sy) / vr;
                        if (dv >= 1) continue;
                        const v = 1 - dv, vis = v * v * (3 - 2 * v);
                        pos.push({ x: a.x, y: a.y, r: a.r * 1.15, or: a.or, al: Math.min(1, vis * 1.9) * a.ef * st.act * (0.88 + 0.12 * Math.sin(st.bt * 1.6 + a.tw)) });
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
                        cx.fillStyle = (q.or ? 'rgba(255,165,0,' : 'rgba(255,255,255,') + Math.min(1, q.al) + ')';
                        cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, TAU); cx.fill();
                    });
                } else {
                    atoms.forEach(a => { a.init = false; });
                }
                if (visible) raf = requestAnimationFrame(tick);
            }
            raf = requestAnimationFrame(tick);
        } catch (err) {
            console.warn('hero atoms', err);
            if (veil) { veil.style.opacity = ''; veil.classList.add('is-open'); }
        }
    }

    /* ============================================================
11. SCROLL LOGIC
       ============================================================ */
    
    function initScrollLogic() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    
                    entry.target.style.filter = "blur(0)";
                    entry.target.style.opacity = "1";
                    
                    observer.unobserve(entry.target);
                }
            });
        }, { 
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px' 
        });

        document.querySelectorAll('.reveal-item, .chew-card').forEach(el => observer.observe(el));
    }

    /* ============================================================
12. GLOBAL NAVIGATION LINKS
       ============================================================ */

    function setupNavLinks() {
        const internalLinks = document.querySelectorAll('a:not([href^="#"]):not([target="_blank"])');
        
        internalLinks.forEach(link => {
            if (link.closest('.mobile-menu')) return;

            link.addEventListener('click', function(e) {
                const href = this.getAttribute('href');
                if (href.startsWith('mailto') || href.startsWith('tel')) return;
                
                e.preventDefault();
                navigateWithTransition(href);
            });
        });
    }

    /* ============================================================
13. DYNAMIC CONTACT LOADER
       ============================================================ */

    function renderContactSection(data, lang) {
        const addressField = document.getElementById('dynamic-address');
        const emailField = document.getElementById('dynamic-email');
        const phoneField = document.getElementById('dynamic-phone');

        if (addressField) {
            addressField.innerText = lang === 'az'
                ? (data.addressAz || "")
                : lang === 'ru'
                    ? (data.addressRu || "")
                    : (data.address || "");
        }

        if (emailField) {
            emailField.innerText = data.email || "";
            emailField.href = `mailto:${data.email}`;
        }

        if (phoneField) {
            phoneField.innerText = data.phone || "";
        }
    }


    /* ============================================================
       GET IN TOUCH: interaktiv atom sahəsi
       Atomlar sərbəst axır; kursora yaxınlaşanda şəbəkə qurur;
       sıranın üzərinə gələndə atomlar həmin xəttin boyu axışıb düzülür.
       ============================================================ */
    function initContactAtoms() {
        const sec = document.querySelector('.contact-section-adjustment');
        const cv = sec && sec.querySelector('canvas.ct-atoms');
        if (!sec || !cv) return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const fine = window.matchMedia('(hover: hover)').matches;
        const cx = cv.getContext('2d');
        const dpr = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
        const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
        let W = 0, H = 0, atoms = [], run = false, vis = false, last = 0, rowIdx = -1, E = null;
        const m = { x: -9999, y: -9999, sx: -9999, sy: -9999, in: false };

        function fit() {
            const r = sec.getBoundingClientRect();
            W = Math.max(1, r.width); H = Math.max(1, r.height);
            cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
            cx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = Math.round(Math.max(60, Math.min(170, W * H / 4200)) * (LOW ? 0.6 : 1));
            atoms = [];
            for (let i = 0; i < n; i++) {
                const a = rnd(0, TAU), sp = rnd(3, 12);
                atoms.push({ x: rnd(0, W), y: rnd(0, H), hx: 0, hy: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                    r: rnd(0.5, 1.5), or: Math.random() < 0.12, grp: false,
                    s: 0, ang: rnd(0, TAU), w: rnd(0.12, 0.3) * (Math.random() < 0.5 ? -1 : 1), o: rnd(4, 30) });
            }
            atoms.forEach(a => { a.hx = a.x; a.hy = a.y; });
        }

        function rows() {
            const sr = sec.getBoundingClientRect();
            return Array.from(sec.querySelectorAll('.contact-block')).map(b => {
                const r = b.getBoundingClientRect();
                const v = b.querySelector('.contact-value') || b, vr = v.getBoundingClientRect();
                return { x: vr.left - sr.left + vr.width / 2, y: vr.top - sr.top + vr.height / 2, hw: vr.width / 2 + 28, hh: vr.height / 2 + 16 };
            });
        }

        function tick(now) {
            if (!run) return;
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            cx.clearRect(0, 0, W, H);
            m.sx += (m.x - m.sx) * (1 - Math.exp(-12 * dt)); m.sy += (m.y - m.sy) * (1 - Math.exp(-12 * dt));
            const R = rowIdx >= 0 ? rows()[rowIdx] : null;
            if (R) {
                if (!E) E = { x: R.x, y: R.y, hw: R.hw, hh: R.hh };
                const ke = 1 - Math.exp(-5 * dt);
                E.x += (R.x - E.x) * ke; E.y += (R.y - E.y) * ke; E.hw += (R.hw - E.hw) * ke; E.hh += (R.hh - E.hh) * ke;
            }

            for (const a of atoms) {
                a.hx += a.vx * dt; a.hy += a.vy * dt;
                if (a.hx < -10) a.hx = W + 10; else if (a.hx > W + 10) a.hx = -10;
                if (a.hy < -10) a.hy = H + 10; else if (a.hy > H + 10) a.hy = -10;

                const want = (R && a.grp) ? 1 : 0;
                a.s += (want - a.s) * (1 - Math.exp(-(want ? 1.2 : 0.7) * dt));
                let x = a.hx, y = a.hy;
                if (a.s > 0.003 && E) {
                    // seçilmiş dəyərin ətrafında yavaş fırlanan halqa
                    a.ang += a.w * dt;
                    const tx = E.x + Math.cos(a.ang) * (E.hw + a.o), ty = E.y + Math.sin(a.ang) * (E.hh + a.o * 0.45);
                    const s = a.s * a.s * (3 - 2 * a.s);
                    x = a.hx + (tx - a.hx) * s; y = a.hy + (ty - a.hy) * s;
                } else if (a.s <= 0.003) a.s = 0;
                a.x = x; a.y = y;
            }

            // xətlər
            const N = atoms.length, L = 105, L2 = L * L;
            cx.lineWidth = 0.7;
            for (let i = 0; i < N; i++) {
                const p = atoms[i];
                for (let k = i + 1; k < N; k++) {
                    const q = atoms[k], dx = p.x - q.x, dy = p.y - q.y, dd = dx * dx + dy * dy;
                    if (dd < L2) {
                        const near = m.in ? Math.max(0, 1 - Math.hypot((p.x + q.x) / 2 - m.sx, (p.y + q.y) / 2 - m.sy) / 220) : 0;
                        const al = (0.06 + 0.16 * near) * (1 - Math.sqrt(dd) / L);
                        cx.strokeStyle = 'rgba(255,255,255,' + al + ')';
                        cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke();
                    }
                }
            }
            for (const p of atoms) {
                cx.fillStyle = p.or ? 'rgba(255,165,0,0.9)' : 'rgba(255,255,255,' + (0.5 + 0.4 * p.s) + ')';
                cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, TAU); cx.fill();
            }
            requestAnimationFrame(tick);
        }
        function start() { if (run || !vis || reduce) return; run = true; last = performance.now(); requestAnimationFrame(tick); }
        function stop() { run = false; }

        fit();
        let rt = 0;
        window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 150); });
        if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(fit, 150); }).observe(sec);
        new IntersectionObserver(es => { vis = es[0].isIntersecting; vis ? start() : stop(); }, { threshold: 0 }).observe(sec);

        if (fine) {
            sec.addEventListener('mousemove', e => {
                const r = sec.getBoundingClientRect();
                m.x = e.clientX - r.left; m.y = e.clientY - r.top;
                if (!m.in) { m.in = true; m.sx = m.x; m.sy = m.y; }
            });
            sec.addEventListener('mouseleave', () => { m.in = false; });
            sec.querySelectorAll('.contact-block').forEach((b, i) => {
                b.addEventListener('mouseenter', () => { });
                b.addEventListener('mouseleave', () => { });
            });
        }
    }

    /* ============================================================
14. INITIALIZATION
       ============================================================ */
    async function init() {
        console.log('🚀 Initializing About page...');
        const currentLang = localStorage.getItem('selectedLang') || 'en';
        
        // Səhifəni gizli saxlayırıq
        document.body.classList.add('loading-state');

        // Hero pərdəsi: atomlar başlığı yaradana qədər qara qalır
        const heroSection = document.querySelector('.text-mask-hero');
        heroVeilCreate(heroSection);
        heroScrollHint(heroSection);

        // Hero dərhal başlasın: API-ni gözləmirik. Başlıq mətni keşdən (və ya HTML-dən) götürülür.
        let heroStarted = false;
        const startHeroEarly = () => {
            if (heroStarted || !heroSection) return;
            heroStarted = true;
            document.body.classList.add('hero-early');
            Promise.race([
                (document.fonts && document.fonts.ready) || Promise.resolve(),
                new Promise(r => setTimeout(r, 500))
            ]).then(() => initHeroAtoms(heroSection));
        };
        try {
            const cached = localStorage.getItem('cc_about_title_' + currentLang);
            const h1 = document.getElementById('main-title');
            const sp = h1 && h1.querySelector('.mask-line');
            if (sp && cached && sp.textContent !== cached) {
                sp.textContent = cached;
                document.querySelectorAll('.mask-title-clone .mask-line').forEach(x => { x.textContent = cached; });
                h1.setAttribute('data-text', cached);
            }
            // keş varsa və ya ingilis dilidirsə (HTML mətni "OUR STORY") — gözləmədən başla
            if (cached || currentLang === 'en') startHeroEarly();
        } catch (e) { if (currentLang === 'en') startHeroEarly(); }

        // Qara pərdə API-ni gözləmədən qalxsın (əvvəl data gələnə qədər qara qalırdı)
        initPageTransition();

        await loadTranslations();
        
        // ƏSAS: Datanı bazadan çəkirik
        await loadDynamicContent(currentLang);
        
        // Statik hissələri (menyu və s.) tərcümə edirik
        applyTranslations(currentLang);
        
        initLanguageSelector(); 
        initLogoAnimation();
        initHeaderLogo();
        try { initMenuAtoms(); } catch (err) { console.warn('menu atoms', err); }
        setupNavLinks();

        const isMobile = window.matchMedia('(max-width: 768px)').matches;
        if (!isMobile) { initScrollLogic(); }
        initInertiaScroll();
        initScrollReveal();
        try { initContactAtoms(); } catch (err) { console.warn('contact atoms', err); }

        // Hər şey hazır olandan sonra pərdəni açırıq
        setTimeout(() => {
            document.body.classList.remove('loading-state');
            if (heroSection && !heroStarted) {
                heroStarted = true;
                document.body.classList.add('hero-early');
                Promise.race([
                    (document.fonts && document.fonts.ready) || Promise.resolve(),
                    new Promise(r => setTimeout(r, 1500))
                ]).then(() => initHeroAtoms(heroSection));
            }
            document.querySelectorAll('.reveal-item, .chew-card, #main-title span, .member-bio')
                .forEach(el => {
                    el.classList.add('active', 'content-ready');
                });
        }, 400);
    }

    /* ============================================================
15. EXECUTION & PERSISTENCE
       ============================================================ */

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Geri qayıdanda datanın itməməsi üçün tək bir sığorta
    window.onpageshow = function(event) {
        if (event.persisted) {
            window.location.reload();
        }
    };

    /* ============================================================
16. SCROLL HIDE/SHOW ADDON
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
        
        window.addEventListener('scroll', requestScrollTick, { passive: true });
        
        console.log('✅ About page - Scroll hide/show initialized!');
    })();

})();