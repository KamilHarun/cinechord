/* ============================================================
    CineChord Contact - Main JavaScript
    Version: EN / AZ / RU + hərəkətli header loqosu
   ============================================================ */

(function() {
    'use strict';

    /* ============================================================
        1. CONFIGURATION & CONSTANTS
       ============================================================ */

    const CONFIG = {
        BACKEND_URL: 'https://cinechord-admin-production.up.railway.app',
        ENDPOINTS: {
            CONTACT: '/api/createMessage',
            ABOUT: '/api/about'
        },
        SCROLL_THRESHOLD: 50,
        PAGE_LOAD_DELAY: 100,
        NAVIGATION_DELAY: 600,
        FALLBACK_DELAY: 1600,
        BUTTON_RESET_DELAY: 3000
    };

    const API_URLS = {
        CONTACT: `${CONFIG.BACKEND_URL}${CONFIG.ENDPOINTS.CONTACT}`,
        ABOUT: `${CONFIG.BACKEND_URL}${CONFIG.ENDPOINTS.ABOUT}`
    };

    const BUTTON_STATES = {
        DEFAULT: 'SEND MESSAGE',
        SENDING: 'SENDING...',
        SUCCESS: 'MESSAGE SENT!',
        ERROR: 'ERROR! TRY AGAIN'
    };

    const SUPPORTED_LANGS = ['en', 'az', 'ru'];
    const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Global dəyişənlər
    window.translations = null;
    window.currentLang = (function() {
        const l = localStorage.getItem('selectedLang') || 'en';
        return SUPPORTED_LANGS.includes(l) ? l : 'en';
    })();

    /* ============================================================
        2. DOM ELEMENT REFERENCES
       ============================================================ */

    const elements = {
        pageTransition: document.querySelector('.page-transition'),
        contactForm: document.getElementById('contactForm'),
        nameInput: document.getElementById('name'),
        emailInput: document.getElementById('email'),
        messageInput: document.getElementById('message'),
        newsletterCheckbox: document.getElementById('newsletter'),
        textareas: document.querySelectorAll('.textarea-mode'),
    };

    /* ============================================================
        3. GLOBAL CONTACT INFO UPDATER
       ============================================================ */

    async function updateGlobalContactInfo() {
        try {
            const response = await fetch(`${API_URLS.ABOUT}?lang=${window.currentLang}`);

            if (!response.ok) return;

            const data = await response.json();

            // --- 1. EMAIL FIX ---
            if (data.email) {
                document.querySelectorAll('.global-email').forEach(el => {
                    el.href = `mailto:${data.email}`;

                    const span = el.querySelector('span');

                    if (span) {
                        span.textContent = data.email;
                        if (span.hasAttribute('data-text')) {
                            span.setAttribute('data-text', data.email);
                        }
                    } else {
                        el.textContent = data.email;
                    }

                    if (el.hasAttribute('data-text')) {
                        el.setAttribute('data-text', data.email);
                    }
                });
            }

            // --- 2. PHONE FIX ---
            if (data.phone) {
                const cleanPhone = data.phone.replace(/\s+/g, '');

                document.querySelectorAll('.global-phone').forEach(el => {
                    el.href = `tel:${cleanPhone}`;

                    const span = el.querySelector('span');
                    if (span) {
                        span.textContent = data.phone;
                        if (span.hasAttribute('data-text')) {
                            span.setAttribute('data-text', data.phone);
                        }
                    } else {
                        el.textContent = data.phone;
                    }

                    if (el.hasAttribute('data-text')) {
                        el.setAttribute('data-text', data.phone);
                    }
                });
            }

            // --- 3. ADDRESS FIX ---
            if (data.address || data.addressAz || data.addressRu) {
                let address = data.address;
                if (window.currentLang === 'az' && data.addressAz) address = data.addressAz;
                else if (window.currentLang === 'ru' && data.addressRu) address = data.addressRu;

                if (address) {
                    document.querySelectorAll('.global-address').forEach(el => {
                        el.textContent = address;
                    });

                    const footerAddressContainer = document.querySelector('.footer-col .footer-content');
                    if (footerAddressContainer && !footerAddressContainer.querySelector('a')) {
                        const lines = address.split(',');
                        footerAddressContainer.innerHTML = lines.map(line => `<p class="footer-text">${line.trim()}</p>`).join('');
                    }
                }
            }

        } catch (error) {
            console.error("Contact Info Update Error:", error);
        }
    }

    /* ============================================================
        4. UTILITY FUNCTIONS
       ============================================================ */

    function updateButtonState(state) {
        if (!elements.contactForm) return;

        const btnTextContainer = elements.contactForm.querySelector('.rolling-text-btn');
        if (!btnTextContainer) return;

        let displayText = state;
        if (window.translations && window.translations[window.currentLang]) {
            const t = window.translations[window.currentLang];
            if (state === BUTTON_STATES.DEFAULT && (t.send_message || t.form_send)) {
                displayText = t.send_message || t.form_send;
            }
            else if (state === BUTTON_STATES.SENDING && t.sending) displayText = t.sending;
            else if (state === BUTTON_STATES.SUCCESS && t.message_sent) displayText = t.message_sent;
            else if (state === BUTTON_STATES.ERROR && t.error) displayText = t.error;
        }

        const visibleSpan = btnTextContainer.querySelector('span');
        if (visibleSpan) {
            visibleSpan.textContent = displayText;
        }
        btnTextContainer.setAttribute('data-text', displayText);
    }

    /* ============================================================
        5. PAGE TRANSITION & NAVIGATION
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
        6. HEADER LOGO - hərəkətli video (home səhifəsindəki kimi)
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
       6.5 MENU DÜYMƏSİ: hover-də atomlardan yaranan xətt (home ilə eyni)
       ============================================================ */

    function initMenuAtoms() {
        const btn = document.querySelector('.hamburger');
        if (!btn || document.querySelector('canvas.hb-atoms')) return;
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
       7. TRANSLATION SYSTEM (EN / AZ / RU)
       ============================================================ */

    // Həm fallback, həm də translation.json-da çatışmayan açarları doldurmaq üçün
    const DEFAULT_TRANSLATIONS = {
        en: {
            menu: "MENU", close: "CLOSE", home: "HOME", work: "WORK", service: "SERVICE",
            archive: "ARCHIVE", backstage: "BACKSTAGE", about: "ABOUT", contact: "CONTACT",
            lets_work: "LET'S WORK", together: "TOGETHER",
            name_label: "WHAT'S YOUR NAME?", email_label: "EMAIL ADDRESS",
            message_label: "TELL US ABOUT YOUR PROJECT", newsletter: "Stay in the loop with updates",
            send_message: "SEND MESSAGE", sending: "SENDING...", message_sent: "MESSAGE SENT!",
            error: "ERROR! TRY AGAIN", email: "EMAIL", phone: "PHONE",
            description: "We are always looking for new talent and exciting projects. Let's create something visual.",
            address: "ADDRESS", city: "Baku, Azerbaijan", get_in_touch: "GET IN TOUCH", follow_us: "FOLLOW US",
            copyright: "© 2025 CINE CHORD. ALL RIGHTS RESERVED.",
            language: "Language", scroll: "Scroll", page_title: "Cine Chord — Contact"
        },
        az: {
            menu: "MENYU", close: "BAĞLA", home: "ANA SƏHİFƏ", work: "İŞLƏR", service: "XİDMƏTLƏR",
            archive: "ARXİV", backstage: "KULİS", about: "HAQQIMIZDA", contact: "ƏLAQƏ",
            lets_work: "GƏLİN BİRLİKDƏ", together: "İŞLƏYƏK",
            name_label: "ADINIZ NƏDİR?", email_label: "E-POÇT ÜNVANI",
            message_label: "LAYİHƏNİZ HAQQINDA BİZƏ MƏLUMAT VERİN", newsletter: "Yeniliklərdən xəbərdar olun",
            send_message: "MESAJ GÖNDƏR", sending: "GÖNDƏRİLİR...", message_sent: "MESAJ GÖNDƏRİLDİ!",
            error: "XƏTA! YENİDƏN CƏHD EDİN", email: "E-POÇT", phone: "TELEFON",
            description: "Həmişə yeni istedadlar və maraqlı layihələr axtarırıq. Gəlin görkəmli bir şey yaradaq.",
            address: "ÜNVAN", city: "Bakı, Azərbaycan", get_in_touch: "ƏLAQƏ SAXLAYIN", follow_us: "BİZİ İZLƏYİN",
            copyright: "© 2025 CINE CHORD. BÜTÜN HÜQUQLAR QORUNUR.",
            language: "Dil", scroll: "Skroll", page_title: "Cine Chord — Əlaqə"
        },
        ru: {
            menu: "МЕНЮ", close: "ЗАКРЫТЬ", home: "ГЛАВНАЯ", work: "РАБОТЫ", service: "УСЛУГИ",
            archive: "АРХИВ", backstage: "ЗАКУЛИСЬЕ", about: "О НАС", contact: "КОНТАКТЫ",
            lets_work: "ДАВАЙТЕ РАБОТАТЬ", together: "ВМЕСТЕ",
            name_label: "КАК ВАС ЗОВУТ?", email_label: "АДРЕС ЭЛ. ПОЧТЫ",
            message_label: "РАССКАЖИТЕ О ВАШЕМ ПРОЕКТЕ", newsletter: "Получайте новости и обновления",
            send_message: "ОТПРАВИТЬ", sending: "ОТПРАВКА...", message_sent: "СООБЩЕНИЕ ОТПРАВЛЕНО!",
            error: "ОШИБКА! ПОПРОБУЙТЕ СНОВА", email: "ЭЛ. ПОЧТА", phone: "ТЕЛЕФОН",
            description: "Мы всегда в поиске новых талантов и интересных проектов. Давайте создадим что-то визуальное.",
            address: "АДРЕС", city: "Баку, Азербайджан", get_in_touch: "СВЯЗАТЬСЯ С НАМИ", follow_us: "МЫ В СОЦСЕТЯХ",
            copyright: "© 2025 CINE CHORD. ВСЕ ПРАВА ЗАЩИЩЕНЫ.",
            language: "Язык", scroll: "Скролл", page_title: "Cine Chord — Контакты"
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
            const response = await fetch('../lang/translation.json');
            if (!response.ok) throw new Error('Translation file not found');
            window.translations = mergeDefaults(await response.json());
            return window.translations;
        } catch (error) {
            console.error('Error loading translations:', error);
            window.translations = mergeDefaults({});
            return window.translations;
        }
    }

    function applyTranslations(lang) {
        if (!window.translations || !window.translations[lang]) return;

        const t = window.translations[lang];
        window.currentLang = lang;

        // Bütün data-key elementlərini tərcümə et (menyu istisna, onu menu.js idarə edir)
        document.querySelectorAll('[data-key]').forEach(el => {
            if (el.closest('#mobileMenu')) return;

            const key = el.getAttribute('data-key');
            if (t[key]) {
                // HERO LINE (LET'S WORK)
                if (el.classList.contains('hero-line')) {
                    el.textContent = t[key];
                }
                // HERO ROLLING TEXT (TOGETHER)
                else if (el.classList.contains('hero-rolling-text')) {
                    const span = el.querySelector('span');
                    if (span) span.textContent = t[key];
                    el.setAttribute('data-text', t[key]);
                }
                // LABEL
                else if (el.tagName === 'LABEL') {
                    el.textContent = t[key];
                }
                // INPUT/TEXTAREA
                else if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    // Placeholder üçün - boş buraxırıq
                }
                // DİGƏR ELEMENTLƏR
                else {
                    if (!el.classList.contains('rolling-link')) {
                        el.innerHTML = t[key].replace(/\n/g, '<br>');
                    }
                }
            }
        });

        // Button state update
        const sendBtn = document.querySelector('.rolling-text-btn');
        if (sendBtn && (t.send_message || t.form_send)) {
            const txt = t.send_message || t.form_send;
            const span = sendBtn.querySelector('span');
            if (span) span.textContent = txt;
            sendBtn.setAttribute('data-text', txt);
        }

        // Səhifə başlığı və dil seçicisi aria
        if (t.page_title) document.title = t.page_title;
        const globeBtn = document.getElementById('langGlobeBtn');
        if (globeBtn && t.language) globeBtn.setAttribute('aria-label', t.language);

        // Lang class + html lang
        document.body.classList.remove('lang-en', 'lang-az', 'lang-ru');
        document.body.classList.add('lang-' + lang);
        document.documentElement.setAttribute('lang', lang);

        document.dispatchEvent(new CustomEvent('translationsApplied'));

        // Contact info yenilə
        updateGlobalContactInfo();
    }

    /* ============================================================
       8. LANGUAGE SELECTOR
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

        // Initial load
        setTimeout(() => applyTranslations(savedLang), 100);

        if (currentLangText) currentLangText.textContent = savedLang.toUpperCase();

        langOptions.forEach(opt => {
            if (opt.dataset.lang === savedLang) opt.classList.add('active');
            else opt.classList.remove('active');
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

                if (currentLangText) currentLangText.textContent = lang.toUpperCase();
                localStorage.setItem('selectedLang', lang);
                applyTranslations(lang);

                setTimeout(() => langSelector.classList.remove('active'), 200);

                document.dispatchEvent(new CustomEvent('languageChanged', {
                    detail: { language: lang }
                }));
            });
        });

        document.addEventListener('click', (e) => {
            if (!langSelector.contains(e.target)) langSelector.classList.remove('active');
        });
    }

    /* ============================================================
       9. SCROLL REVEAL & TEXTAREA
       ============================================================ */

    function initScrollReveal() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15, rootMargin: "0px 0px -50px 0px" });

        document.querySelectorAll('.reveal-item').forEach((el) => observer.observe(el));

        initTextReveal();
    }

    /* Scroll-da yazılar: sözlər maskanın içindən yumşaq qalxır (About ilə eyni) */
    function initTextReveal() {
        if (REDUCE_MOTION || !('IntersectionObserver' in window)) return;
        const sel = '.label-small, .info-description, .form-checkbox label, .footer-label, .footer-text, .copyright';
        const els = Array.from(document.querySelectorAll(sel));

        const split = (el, base) => {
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
            el._rvText = text;
            el.textContent = '';
            el.appendChild(frag);
        };

        // eyni valideyndəki qardaşlar pilləli çıxsın
        const counters = new Map();
        els.forEach(el => {
            const n = counters.get(el.parentElement) || 0;
            counters.set(el.parentElement, n + 1);
            el._rvBase = Math.min(n * 0.1, 0.3) + 0.02;
            el.classList.add('rv-text');
            split(el, el._rvBase);
        });

        // dil dəyişəndə tərcümə mətni əvəz edir: yenidən böl
        document.addEventListener('translationsApplied', () => {
            els.forEach(el => {
                if (el.querySelector('.rw')) return;
                split(el, 0.02);
            });
        });

        const io = new IntersectionObserver((entries) => {
            entries.forEach(en => {
                if (en.isIntersecting) { en.target.classList.add('rv-in'); io.unobserve(en.target); }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
        els.forEach(el => io.observe(el));
    }

    /* ============================================================
       9.4 INERTIA SCROLL (ağır, süzülən scroll) — About ilə eyni
       Mouse çarxı səhifəni birbaşa tərpətmir: hədəf mövqe yığılır,
       real scroll ona doğru yavaş-yavaş yaxınlaşır və yumşaq dayanır.
       ============================================================ */
    function initInertiaScroll() {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        if (REDUCE_MOTION) return;

        const EASE = 0.045;   // kiçik = daha ağır və uzun süzülmə
        const WHEEL = 1.5;    // çarxın hər addımının məsafəsi

        const root = document.documentElement;
        root.style.scrollBehavior = 'auto';

        let current = window.scrollY, target = current, raf = 0, last = 0;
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
            const k = 1 - Math.pow(1 - EASE, dt / 16.667);
            current += diff * k;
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

    function initTextareaResize() {
        elements.textareas.forEach(textarea => {
            textarea.addEventListener('input', function() {
                this.style.height = 'auto';
                this.style.height = (this.scrollHeight) + 'px';
            });
        });
    }

    /* ============================================================
       9.5 ATOM KİMLİYİ (home ilə eyni)
       - Başlıq (LET'S WORK TOGETHER): atomlar kənarlardan axıb hərfləri yaradır,
         hover-də hərf kənarlarından xətlər və atomlar çıxır
       - Form xanaları: fokus olanda altında atom xətti
       - SEND düyməsi: hover-də altında atom xətti
       ============================================================ */

    // ---- kiçik atom qatı (fokus/hover xətləri üçün) ----
    const AL = { cv: null, cx: null, items: [], run: false, last: 0, W: 0, H: 0 };
    const alRnd = (a, b) => a + Math.random() * (b - a);
    const alClamp = (v, a, b) => v < a ? a : (v > b ? b : v);
    const alEase = k => 1 - Math.pow(1 - k, 3);

    function alEnsure() {
        if (AL.cv) return;
        const cv = document.createElement('canvas');
        cv.setAttribute('aria-hidden', 'true');
        cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;display:block;z-index:800;';
        document.body.appendChild(cv);
        AL.cv = cv; AL.cx = cv.getContext('2d');
        const fit = () => {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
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

    // trigger üzərində hover/fokus olanda geo elementinin altında atomlardan xətt
    function atomLine(trigger, o) {
        if (!trigger) return;
        o = o || {};
        const geo = o.geo || trigger, dy = o.dy != null ? o.dy : 2;
        const st = { on: false, p: 0, t: 0, alive: false };
        let atoms = null, n = 0;
        const build = w => {
            const cnt = Math.max(9, Math.round(w / 8));
            if (atoms && Math.abs(cnt - n) <= 3) return;
            n = cnt;
            atoms = Array.from({ length: n }, (_, i) => ({
                u: i / (n - 1), ox: alRnd(-23, 23), oy: alRnd(-15, 15),
                r: i % 3 === 0 ? 1.9 : 1.2, ph: alRnd(0, 6.283), d: i / n * 0.35, or: i % 5 === 2
            }));
        };
        const item = {
            step(dt, cx) {
                st.t += dt;
                st.p += ((st.on ? 1 : 0) - st.p) * (1 - Math.exp(-(st.on ? 5 : 7) * dt));
                if (st.p > 0.004) {
                    const r = geo.getBoundingClientRect();
                    const w = r.width;
                    if (w > 8) {
                        build(w);
                        const y = r.bottom + dy;
                        const pts = atoms.map(a => {
                            const k = alClamp((st.p - a.d) / (1 - a.d), 0, 1), e = alEase(k);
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
                            cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill();
                        });
                    }
                }
                st.alive = st.on || st.p > 0.004;
                return st.alive;
            }
        };
        const on = () => { st.on = true; if (!st.alive) { st.alive = true; alAdd(item); } };
        const off = () => { st.on = false; };
        if (o.focus) { trigger.addEventListener('focus', on); trigger.addEventListener('blur', off); }
        else if (window.matchMedia('(hover: hover)').matches) {
            trigger.addEventListener('mouseenter', on);
            trigger.addEventListener('mouseleave', off);
        }
    }

    // ---- başlıq: atomlardan yaranma + hover ----
    function initHeroAtoms() {
        const hero = document.querySelector('.hero');
        const defs = [
            { sel: '.hero-line', col: '255,255,255' },
            { sel: '.hero-rolling-text span', col: '255,165,0' }
        ].map(d => Object.assign(d, { el: document.querySelector(d.sel) })).filter(d => d.el);
        if (!hero || !defs.length) return;

        const finish = () => { hero.classList.remove('atoms-pending'); hero.style.removeProperty('--ha'); window.dispatchEvent(new Event('cc:hero-done')); };
        hero.classList.add('atoms-pending');
        setTimeout(finish, 9000);                       // sığorta

        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const TAU = Math.PI * 2;
        const c01 = v => Math.max(0, Math.min(1, v));
        const sst = v => v * v * (3 - 2 * v);
        const damp = (k, dt) => 1 - Math.exp(-k * dt);

        let W = 0, Hc = 0, chars = [], lines = [], fs = 100;
        let bx0 = 0, bx1 = 0, by0 = 0, by1 = 0, sw = 0;
        const oc = document.createElement('canvas');
        const o = oc.getContext('2d', { willReadFrequently: true });
        const rg = document.createRange();

        const measure = () => {
            chars = []; lines = [];
            const sx = window.scrollX, sy = window.scrollY;
            defs.forEach((d, li) => {
                const node = d.el.firstChild;
                if (!node || node.nodeType !== 3) return;
                const cs = getComputedStyle(d.el);
                const f = parseFloat(cs.fontSize) || 100;
                const font = (cs.fontStyle || 'normal') + ' ' + (cs.fontWeight || 900) + ' ' + f + 'px ' + cs.fontFamily;
                o.font = font;
                const m = o.measureText('H');
                const asc = m.fontBoundingBoxAscent || f * 0.8, dsc = m.fontBoundingBoxDescent || f * 0.2;
                const up = cs.textTransform === 'uppercase';
                lines[li] = { font, asc, dsc, col: d.col };
                fs = f;
                const txt = node.nodeValue;
                for (let i = 0; i < txt.length; i++) {
                    const ch = txt.charAt(i);
                    if (/\s/.test(ch)) continue;
                    rg.setStart(node, i); rg.setEnd(node, i + 1);
                    const r = rg.getBoundingClientRect();
                    chars.push({ ch: up ? ch.toUpperCase() : ch, x: r.left + sx, y: r.top + sy, w: r.width, h: r.height, li });
                }
            });
            W = document.documentElement.clientWidth;
            const hb = hero.getBoundingClientRect();
            Hc = Math.ceil(hb.bottom + window.scrollY + 160);
            bx0 = 1e9; bx1 = -1e9; by0 = 1e9; by1 = -1e9; sw = 0;
            chars.forEach(c => { bx0 = Math.min(bx0, c.x); bx1 = Math.max(bx1, c.x + c.w); by0 = Math.min(by0, c.y); by1 = Math.max(by1, c.y + c.h); sw += c.w; });
        };
        const baseY = c => { const L = lines[c.li]; return c.y + (c.h - (L.asc + L.dsc)) / 2 + L.asc; };
        const R = () => Math.max(60, Math.min(260, sw / Math.max(1, chars.length) * 1.8));

        measure();
        if (!chars.length || W * Hc > 8e6) { finish(); return; }

        const buildTargets = () => {
            oc.width = W; oc.height = Hc;
            o.clearRect(0, 0, W, Hc); o.fillStyle = '#fff'; o.textBaseline = 'alphabetic';
            chars.forEach(c => { o.font = lines[c.li].font; o.fillText(c.ch, c.x, baseY(c)); });
            const step = Math.max(4, Math.round(fs / 21));
            const pts = [];
            chars.forEach(c => {
                const x0 = Math.max(0, Math.floor(c.x)), y0 = Math.max(0, Math.floor(c.y));
                const x1 = Math.min(W, Math.ceil(c.x + c.w)), y1 = Math.min(Hc, Math.ceil(c.y + c.h));
                const ww = x1 - x0, hh = y1 - y0;
                if (ww < 1 || hh < 1) return;
                const d = o.getImageData(x0, y0, ww, hh).data;
                for (let y = 0; y < hh; y += step) for (let x = 0; x < ww; x += step)
                    if (d[(y * ww + x) * 4 + 3] > 128) pts.push({ tx: x0 + x + (Math.random() - .5) * 2, ty: y0 + y + (Math.random() - .5) * 2 });
            });
            return pts;
        };
        let targets = buildTargets();
        if (!targets.length) { finish(); return; }

        const cv = document.createElement('canvas');
        cv.setAttribute('aria-hidden', 'true');
        cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;display:block;z-index:5;';
        document.documentElement.appendChild(cv);
        const cx = cv.getContext('2d');
        const fit = () => {
            cv.style.width = W + 'px'; cv.style.height = Hc + 'px';
            cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr);
            cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        fit();

        const VH = () => Math.min(Hc, window.innerHeight);
        const mkAtoms = () => Array.from({ length: 1100 }, (_, ii) => {
            const bp = targets[Math.floor(Math.random() * targets.length)];
            const jr = fs * 0.12 * Math.sqrt(Math.random()), ja = Math.random() * TAU;
            const tx = bp.tx + Math.cos(ja) * jr, ty = bp.ty + Math.sin(ja) * jr;
            const side = Math.floor(Math.random() * 4);
            const sx = side === 0 ? -30 : side === 1 ? W + 30 : Math.random() * W;
            const sy = side === 2 ? -30 : side === 3 ? VH() + 30 : Math.random() * VH();
            const dx = tx - sx, dy = ty - sy, len = Math.hypot(dx, dy) || 1, bend = (Math.random() - .5) * 0.8 * len;
            return {
                sx, sy, tx, ty, cx: (sx + tx) / 2 - dy / len * bend, cy: (sy + ty) / 2 + dx / len * bend,
                delay: Math.random() * 0.8, dur: 1.1 + Math.random() * 0.7,
                node: ii < 40, r: ii < 40 ? 1.0 + Math.random() * 1.2 : 0.7,
                ph: Math.random() * TAU, fq: (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .9), wb: 8 + Math.random() * 22
            };
        });

        let wr = null, done = false;
        const st = { px: -9999, py: -9999, out: true, sx: -9999, sy: -9999, rad: 0, act: 0, mvx: 0, mvy: 0, en: 0, bt: 0, ct: 0, lastT: 0, lastX: 0, lastY: 0 };
        let atoms = [], fKey = '';
        const buildField = () => {
            const key = W + 'x' + Hc + '|' + bx1 + 'x' + by1;
            if (key === fKey) return;
            fKey = key;
            const m = R() * 0.85;
            const x0 = bx0 - m, y0 = by0 - m * 0.7, w = (bx1 - bx0) + m * 2, hh = (by1 - by0) + m * 1.4;
            const cell = 31 * Math.max(0.35, R() / 127), cols = Math.ceil(w / cell), rows = Math.ceil(hh / cell);
            atoms = [];
            for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
                const k = Math.random();
                const hx0 = x0 + (i + Math.random()) * cell, hy0 = y0 + (j + Math.random()) * cell;
                const nd = Math.hypot((hx0 - (x0 + w / 2)) / (w / 2), (hy0 - (y0 + hh / 2)) / (hh / 2));
                const ef = 1 - Math.min(1, Math.max(0, (nd - 0.42) / 0.58)), efs = ef * ef * (3 - 2 * ef);
                if (efs < 0.03 || Math.random() > 0.35 + 0.65 * efs) continue;
                atoms.push({
                    ef: efs, hx: hx0, hy: hy0,
                    r: k < 0.1 ? 2.2 + Math.random() * 1.3 : k < 0.4 ? 1.4 + Math.random() * 0.9 : 0.8 + Math.random() * 0.7,
                    ph: Math.random() * TAU, fq: (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .8), wb: 20 + Math.random() * 34,
                    w2: 0.5 + Math.random() * 1.1, p2: Math.random() * TAU,
                    g: .55 + Math.random() * .95, side: Math.random() < .5 ? -1 : 1,
                    tw: Math.random() * TAU, x: 0, y: 0, vx: 0, vy: 0, init: false, or: Math.random() < 0.12
                });
            }
        };

        window.addEventListener('mousemove', e => {
            const nx = e.pageX, ny = e.pageY, nt = performance.now();
            if (st.lastT) {
                const d = Math.max(8, nt - st.lastT) / 1000;
                st.mvx += ((nx - st.lastX) / d - st.mvx) * 0.35; st.mvy += ((ny - st.lastY) / d - st.mvy) * 0.35;
            }
            st.lastT = nt; st.lastX = nx; st.lastY = ny; st.px = nx; st.py = ny; st.out = false;
        }, { passive: true });
        document.addEventListener('mouseleave', () => { st.out = true; });
        const remeasure = () => {
            measure(); fit(); fKey = '';
            if (!wr) targets = buildTargets();
        };
        window.addEventListener('resize', remeasure);
        document.addEventListener('translationsApplied', () => { if (!wr) remeasure(); });

        let last = performance.now(), raf = 0, visible = true;
        const strokeChars = (alpha, lw, dashes, ph, gradFor) => {
            lines.forEach((L, li) => {
                if (!L) return;
                cx.font = L.font; cx.lineWidth = lw; cx.strokeStyle = gradFor(L, alpha);
                dashes.forEach(([dash, off]) => {
                    cx.setLineDash(dash); cx.lineDashOffset = off(ph);
                    chars.forEach(c => { if (c.li === li) cx.strokeText(c.ch, c.x, baseY(c)); });
                });
            });
            cx.setLineDash([]);
        };
        const start = () => {
            if (wr) return;
            measure(); fit(); fKey = ''; targets = buildTargets();
            if (!targets.length) { finish(); return; }
            wr = { t0: performance.now(), at: mkAtoms() };
            if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
        };

        function tick(now) {
            raf = 0;
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            cx.clearRect(0, 0, W, Hc);
            const r = R();
            cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round'; cx.lineCap = 'round';

            if (wr) {
                const el = (now - wr.t0) / 1000;
                const L0 = 0.9, Ld = 1.7, L1 = L0 + Ld;
                const gr = sst(c01((el - L0) / 1.4));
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
                    const ga = sst(c01((el - L0) / 1.0)), lineA = 1 - se;
                    strokeChars(0, 1.5, [[[56 * gr + 1, 105], p => -p], [[18 * gr + 1, 70], p => p * 0.7 + 60]], st.ct,
                        (L) => 'rgba(' + L.col + ',' + (0.95 * lineA * ga) + ')');
                }
                st.ct += dt * 24;
                hero.style.setProperty('--ha', se.toFixed(3));
                if (el > L1 + 1.0) { wr = null; done = true; finish(); }
            }

            // hover
            let tx = st.px, ty = st.py, want = 0;
            if (done && !wr && !st.out && st.px > -9000) {
                const m = r * 0.45, top = by0 + (by1 - by0) * 0.1, bot = by1 - (by1 - by0) * 0.1;
                const dx = Math.max(bx0 - st.px, 0, st.px - bx1), dy = Math.max(top - st.py, 0, st.py - bot);
                const p = Math.max(0, 1 - Math.hypot(dx, dy) / m);
                want = p * p * (3 - 2 * p);
            }
            st.act += (want - st.act) * damp(5, dt);
            st.rad += (r * want - st.rad) * damp(7, dt);
            if (st.sx < -9000 || st.act < 0.05) { st.sx = tx; st.sy = ty; }
            st.sx += (tx - st.sx) * damp(14, dt); st.sy += (ty - st.sy) * damp(14, dt);
            if (now - st.lastT > 90) { st.mvx *= Math.exp(-4 * dt); st.mvy *= Math.exp(-4 * dt); }
            const speed = Math.hypot(st.mvx, st.mvy);
            const target = Math.min(3, speed / 450);
            st.en += (target - st.en) * damp(target > st.en ? 3.6 : 1.5, dt);
            st.ct += dt * (st.en * 160);
            st.bt += dt * (0.085 + st.en * 0.7);

            if (st.act > 0.02) {
                const ph = st.ct + st.bt * 24;
                const dashes = [[[56, 105], p => -p], [[18, 70], p => p * 0.7 + 60]];
                const gd = cx.createRadialGradient(st.sx, st.sy, 0, st.sx, st.sy, r * 1.5);
                gd.addColorStop(0, 'rgba(0,0,0,' + (0.7 * st.act) + ')'); gd.addColorStop(1, 'rgba(0,0,0,0)');
                strokeChars(0, 3.4, dashes, ph, () => gd);
                strokeChars(0, 1.5, dashes, ph, (L) => {
                    const g = cx.createRadialGradient(st.sx, st.sy, 0, st.sx, st.sy, r * 1.6);
                    g.addColorStop(0, 'rgba(' + L.col + ',' + st.act + ')');
                    g.addColorStop(0.6, 'rgba(' + L.col + ',' + (0.85 * st.act) + ')');
                    g.addColorStop(1, 'rgba(' + L.col + ',0)');
                    return g;
                });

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
                            const px = a.x - st.sx, py = a.y - st.sy, proj = px * ux + py * uy;
                            let lx = px - proj * ux, ly = py - proj * uy, lm = Math.hypot(lx, ly);
                            if (lm < 2) { lx = -uy * a.side; ly = ux * a.side; lm = 1; }
                            lx /= lm; ly /= lm;
                            const t = Math.max(0, Math.min(1, (proj + 0.35 * r) / (0.9 * r))), wf = t * t * (3 - 2 * t);
                            const wp = 1 - Math.min(1, lm / r), w = wf * (0.35 + 0.65 * wp) * sm * a.g;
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
                    pos.push({ x: a.x, y: a.y, r: a.r * 1.15, or: a.or, al: Math.min(1, vis * 1.9) * a.ef * st.act * (0.88 + 0.12 * Math.sin(st.bt * 1.6 + a.tw)) });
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
            } else {
                atoms.forEach(a => { a.init = false; });
            }
            if (wr || st.act > 0.02 || !st.out) raf = requestAnimationFrame(tick);
        }
        // kursor hərəkət edəndə döngü oyansın
        window.addEventListener('mousemove', () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, { passive: true });

        // səhifə açılandan sonra başla (tərcümələr tətbiq olunsun deyə bir az gec)
        let started = false;
        const go = () => { if (started) return; started = true; setTimeout(start, 350); };
        window.addEventListener('cinechord:reveal', go);
        setTimeout(go, 2500);
    }

    /* "SCROLL" yazısı: başlıq yarandıqdan sonra özü görünür, skroll edəndə itir */
    function initScrollHint() {
        if (document.querySelector('.hero-scroll')) return;
        const el = document.createElement('div');
        el.className = 'hero-scroll';
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = '<span class="hero-scroll-text" data-key="scroll">SCROLL</span><span class="hero-scroll-line"></span>';
        document.body.appendChild(el);
        const show = () => el.classList.add('is-on');
        setTimeout(show, 7000);
        window.addEventListener('cc:hero-done', show, { once: true });
        const upd = () => el.classList.toggle('is-gone', window.scrollY > 40);
        window.addEventListener('scroll', upd, { passive: true });
        upd();
    }

    function initFormAtoms() {
        document.documentElement.classList.add('cc-atoms');
        document.querySelectorAll('.input-group').forEach(g => {
            const inp = g.querySelector('.cinematic-input');
            if (inp) atomLine(inp, { focus: true, dy: -1 });
        });
        const send = document.getElementById('sendBtnContainer');
        if (send) atomLine(send, { dy: 12 });
    }

    /* ============================================================
       10. FORM SUBMISSION
       ============================================================ */

    async function handleFormSubmit(e) {
        e.preventDefault();
        updateButtonState(BUTTON_STATES.SENDING);

        const formData = {
            name: elements.nameInput?.value || '',
            email: elements.emailInput?.value || '',
            message: elements.messageInput?.value || '',
            subject: "Saytdan Müraciət",
            newsletter: elements.newsletterCheckbox?.checked || false
        };

        try {
            const response = await fetch(API_URLS.CONTACT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                updateButtonState(BUTTON_STATES.SUCCESS);
                elements.contactForm.reset();
                elements.textareas.forEach(t => t.style.height = 'auto');
            } else {
                throw new Error('Failed');
            }
        } catch (error) {
            console.error('Form error:', error);
            updateButtonState(BUTTON_STATES.ERROR);
        }

        setTimeout(() => updateButtonState(BUTTON_STATES.DEFAULT), CONFIG.BUTTON_RESET_DELAY);
    }

    function initFormSubmission() {
        if (!elements.contactForm) return;
        elements.contactForm.addEventListener('submit', handleFormSubmit);
    }

    /* ============================================================
       11. NAV LINKS SETUP
       ============================================================ */

    function setupNavLinks() {
        const internalLinks = document.querySelectorAll('a:not([href^="#"]):not([target="_blank"])');
        internalLinks.forEach(link => {
            if (link.closest('.mobile-menu')) return;
            link.addEventListener('click', function(e) {
                const href = this.getAttribute('href');
                if (href.startsWith('mailto') || href.startsWith('tel')) return;

                const currentPath = window.location.pathname.replace(/\/$/, '').split('/').pop();
                const targetPath = href ? href.replace(/\.\./g, '').replace(/\/$/, '').split('/').pop() : '';

                if (currentPath === targetPath || (currentPath === 'contact' && targetPath === '')) return;

                e.preventDefault();
                navigateWithTransition(href);
            });
        });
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

        window.addEventListener('scroll', requestScrollTick, { passive: true });

        console.log('✅ Scroll hide/show initialized!');
    })();

    /* ============================================================
       12. INITIALIZATION
       ============================================================ */

    async function init() {
        await loadTranslations();
        initHeaderLogo();        // reveal hadisəsini dinləməsi üçün initPageTransition-dan ƏVVƏL
        try { initMenuAtoms(); } catch (err) { console.warn('menu atoms', err); }
        initPageTransition();
        initLanguageSelector();
        initScrollReveal();
        initTextareaResize();
        initInertiaScroll();
        if (!REDUCE_MOTION) { try { initScrollHint(); initHeroAtoms(); initFormAtoms(); } catch (err) { console.warn('atoms', err); document.querySelector('.hero')?.classList.remove('atoms-pending'); } }
        initFormSubmission();
        setupNavLinks();

        // Contact info yüklə
        updateGlobalContactInfo();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();