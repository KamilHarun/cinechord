/* ================================================================
   CineChord Index - ORTAQ TAM EKRAN MENYU (menu.js)
   Version: 1.3
   Dəyişikliklər (1.2):
   - menyu açılanda CARİ səhifə (is-current) mərkəzdə oturur
   - ÇARX: sonsuz dövr edən silindr formalı scroll, fokus həmişə mərkəzdə
   - wheel-də kənarlarda yüngül rezin effekti
   - Müstəqildir: səhifənin öz JS-indən heç nə tələb etmir

   QURULUM (hər səhifədə):
     <link rel="stylesheet" href="../menu.css">     <!-- səhifənin CSS-indən SONRA -->
     <script src="../menu.js"></script>             <!-- səhifənin JS-indən ƏVVƏL -->
   menu.js və menu.css saytın KÖK qovluğunda (index.html ilə yanaşı) durmalıdır.
   ================================================================ */

(function () {
    'use strict';

    if (window.__cinechordMenuLoaded) return;
    window.__cinechordMenuLoaded = true;

    /* ---------- kök yol: menu.js-in yerləşdiyi qovluqdan ---------- */
    const SCRIPT = document.currentScript || document.querySelector('script[src*="menu.js"]');
    const ROOT = (function () {
        try { return new URL('./', SCRIPT.src).pathname; } catch (e) { return '/'; }
    })();

    const REDUCE_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const NAVIGATION_DELAY = 600;

    const NAV_ITEMS = [
        { key: 'home',      path: '' },
        { key: 'work',      path: 'works/' },
        { key: 'service',   path: 'services/' },
        { key: 'archive',   path: 'archive/' },
        { key: 'backstage', path: 'backstage/' },
        { key: 'about',     path: 'about/' },
        { key: 'contact',   path: 'contact/' }
    ].map(it => ({ ...it, href: ROOT + it.path }));

    const TEXT = {
        en: {
            menu: 'MENU', close: 'CLOSE',
            home: 'HOME', work: 'WORK', service: 'SERVICE', archive: 'ARCHIVE',
            backstage: 'BACKSTAGE', about: 'ABOUT', contact: 'CONTACT'
        },
        az: {
            menu: 'MENYU', close: 'BAĞLA',
            home: 'ANA SƏHİFƏ', work: 'İŞLƏR', service: 'XİDMƏTLƏR', archive: 'ARXİV',
            backstage: 'KULİS', about: 'HAQQIMIZDA', contact: 'ƏLAQƏ'
        },
        ru: {
            menu: 'МЕНЮ', close: 'ЗАКРЫТЬ',
            home: 'ГЛАВНАЯ', work: 'РАБОТЫ', service: 'УСЛУГИ', archive: 'АРХИВ',
            backstage: 'ЗАКУЛИСЬЕ', about: 'О НАС', contact: 'КОНТАКТЫ'
        }
    };

    function getLang() {
        let l = null;
        try { l = localStorage.getItem('selectedLang'); } catch (e) { /* ignore */ }
        l = l || window.currentLang || 'en';
        return TEXT[l] ? l : 'en';
    }

    /* ---------- səhifə keçidi (page-transition ilə) ---------- */
    function navigate(href) {
        if (!href) return;
        if (/^(mailto|tel):/.test(href)) { window.location.href = href; return; }
        const pt = document.querySelector('.page-transition');
        if (pt) pt.classList.remove('page-loaded');
        document.querySelectorAll('video').forEach(v => v.pause());
        setTimeout(() => { window.location.href = href; }, NAVIGATION_DELAY);
    }

    // "Geri" düyməsi ilə qayıdanda qara pərdə ekranda qalmasın
    window.addEventListener('pageshow', (e) => {
        if (e.persisted) {
            const pt = document.querySelector('.page-transition');
            if (pt) pt.classList.add('page-loaded');
        }
    });

    /* ---------- standart sosial / əlaqə (səhifədə yoxdursa) ---------- */
    function buildSocials() {
        const d = document.createElement('div');
        d.className = 'menu-socials';
        d.innerHTML =
            '<a href="https://www.instagram.com/cine.chord/?hl=en" target="_blank" rel="noopener noreferrer">Instagram</a>' +
            '<a href="https://www.youtube.com/@cinechordpro" target="_blank" rel="noopener noreferrer">Youtube</a>' +
            '<a href="#">Vimeo</a>';
        return d;
    }

    function buildContact() {
        const d = document.createElement('div');
        d.className = 'menu-contact-info';
        d.innerHTML =
            '<p><a href="mailto:info@cinechord.az">info@cinechord.az</a></p>' +
            '<p><a href="tel:+994502330454">+994 50 233 04 54</a></p>';
        return d;
    }

    function init() {
        const hamburger = document.getElementById('hamburgerBtn');
        if (!hamburger) {
            console.warn('[CineChord menu] #hamburgerBtn tapılmadı');
            return;
        }

        let mobileMenu = document.getElementById('mobileMenu');
        if (!mobileMenu) {
            mobileMenu = document.createElement('nav');
            mobileMenu.id = 'mobileMenu';
            mobileMenu.className = 'mobile-menu';
            document.body.appendChild(mobileMenu);
        }

        let overlay = document.getElementById('mobileMenuOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'mobileMenuOverlay';
            overlay.className = 'mobile-menu-overlay';
            document.body.insertBefore(overlay, mobileMenu);
        }

        // səhifənin öz wrapper-i (transform / filter / overflow) backdrop-filter-i pozmasın deyə
        // menyunu və overlay-i birbaşa <body>-yə köçürürük
        if (mobileMenu.parentNode !== document.body) document.body.appendChild(mobileMenu);
        if (overlay.parentNode !== document.body) document.body.insertBefore(overlay, mobileMenu);

        const hamburgerText = hamburger.querySelector('.hamburger-text');

        const socials = mobileMenu.querySelector('.menu-socials') || buildSocials();
        const contact = mobileMenu.querySelector('.menu-contact-info') || buildContact();
        const logoEl = document.querySelector('.center-logo .logo-img');
        const logoSrc = logoEl ? logoEl.getAttribute('src') : '';

        /* ---------- cari səhifə ---------- */
        function normPath(p) {
            p = p.replace(/index\.html$/, '');
            if (!p.endsWith('/')) p += '/';
            return p;
        }
        const here = normPath(window.location.pathname);
        const rootNorm = normPath(ROOT);
        function isCurrentHref(href) {
            const h = normPath(href);
            return h === rootNorm ? here === h : here.startsWith(h);
        }

        /* ---------- DOM ---------- */
        const L0 = TEXT[getLang()];
        const links = NAV_ITEMS.map((it, i) => {
            const cur = isCurrentHref(it.href);
            const label = L0[it.key];
            return `<a class="fm-link${cur ? ' is-current' : ''}" href="${it.href}" data-key="${it.key}" draggable="false" ` +
                   `style="--i:${i}"${cur ? ' aria-current="page"' : ''}>` +
                   `<span class="fm-mask"><span class="fm-text" data-text="${label}">${label}</span></span></a>`;
        }).join('');

        
        const fm = document.createElement('div');
        fm.className = 'fm';
        fm.innerHTML =
            `<div class="fm-left">${logoSrc ? `<img class="fm-logo" src="${logoSrc}" alt="">` : ''}</div>` +
            `<div class="fm-main">` +
                `<nav class="fm-list" aria-label="Menu"><div class="fm-track">${links}</div></nav>` +
                `<div class="fm-bottom">` +
                    `<div class="fm-row fm-row-bottom">` +
                        `<div class="fm-socials"></div>` +
                        `<div class="fm-lang" role="group" aria-label="Language">` +
                            `<button type="button" data-lang="en">EN</button><span>/</span>` +
                            `<button type="button" data-lang="az">AZ</button><span>/</span>` +
                            `<button type="button" data-lang="ru">RU</button>` +
                        `</div>` +
                    `</div>` +
                `</div>` +
            `</div>`;

        fm.querySelector('.fm-socials').appendChild(socials);
        mobileMenu.replaceChildren(fm);

        mobileMenu.setAttribute('role', 'dialog');
        mobileMenu.setAttribute('aria-modal', 'true');
        mobileMenu.setAttribute('aria-label', 'Menu');
        hamburger.setAttribute('aria-expanded', 'false');
        hamburger.setAttribute('aria-controls', 'mobileMenu');
        hamburger.setAttribute('aria-label', 'Menu');

        // Sosial linklər lang="en" olmalıdır, yoxsa AZ-da I hərfi "ı" olur
        mobileMenu.querySelectorAll('.menu-socials a, .menu-contact-info a').forEach(a => a.setAttribute('lang', 'en'));

        /* ---------- MENU <-> CLOSE yazısı ---------- */
        function setHamburgerText(text, isClose) {
            if (!hamburgerText) return;
            if (REDUCE_MOTION) {
                hamburgerText.textContent = text;
                hamburgerText.classList.toggle('is-close', !!isClose);
                return;
            }
            hamburgerText.classList.remove('roll');
            void hamburgerText.offsetWidth;
            hamburgerText.classList.add('roll');
            setTimeout(() => {
                hamburgerText.textContent = text;
                hamburgerText.classList.toggle('is-close', !!isClose);
            }, 240);
            hamburgerText.addEventListener('animationend', () => {
                hamburgerText.classList.remove('roll');
            }, { once: true });
        }

        function setInert(on) {
            Array.from(document.body.children).forEach(el => {
                if (el === mobileMenu || el === overlay || el === hamburger) return;
                if (el.contains(hamburger)) return;
                const tag = el.tagName;
                if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK') return;
                if (el.classList.contains('page-transition') ||
                    el.classList.contains('grain-overlay') ||
                    el.classList.contains('lang-selector')) return;
                el.inert = on;
            });
        }

        const isOpen = () => hamburger.classList.contains('active');

        /* ---------- AÇ / BAĞLA ---------- */
        function setOpen(willOpen) {
            if (willOpen === isOpen()) return;

            const langSelector = document.getElementById('langSelector');
            if (langSelector) langSelector.classList.remove('active');

            // scrollbar yoxa çıxanda layout sıçramasın
            if (willOpen) {
                const sbw = window.innerWidth - document.documentElement.clientWidth;
                if (sbw > 0) {
                    document.body.style.paddingRight = sbw + 'px';
                    const pr = parseFloat(getComputedStyle(hamburger).paddingRight) || 0;
                    hamburger.style.paddingRight = (pr + sbw) + 'px';
                }
            } else {
                document.body.style.paddingRight = '';
                hamburger.style.paddingRight = '';
            }

            hamburger.classList.toggle('active', willOpen);
            mobileMenu.classList.toggle('active', willOpen);
            overlay.classList.toggle('active', willOpen);
            document.body.classList.toggle('menu-is-open', willOpen);
            hamburger.setAttribute('aria-expanded', String(willOpen));
            document.body.style.overflow = willOpen ? 'hidden' : '';

            setInert(willOpen);

            const L = TEXT[getLang()];
            setHamburgerText(willOpen ? L.close : L.menu, willOpen);

            onMenuState(willOpen);

            if (!willOpen && mobileMenu.contains(document.activeElement)) {
                hamburger.focus({ preventScroll: true });
            }

            document.dispatchEvent(new CustomEvent('menu:toggle', { detail: { open: willOpen } }));
        }

        // capture + stopImmediatePropagation: səhifənin köhnə menyu kodu qalıbsa belə cüt-toggle olmasın
        hamburger.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopImmediatePropagation();
            setOpen(!isOpen());
        }, true);

        overlay.addEventListener('click', (e) => {
            e.stopImmediatePropagation();
            setOpen(false);
        }, true);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isOpen()) setOpen(false);
        });

        /* ---------- ÇARX (sonsuz, silindr formasında) ---------- */
        const list = fm.querySelector('.fm-list');
        const track = fm.querySelector('.fm-track');
        const countCur = fm.querySelector('.fm-count-cur');
        const items = Array.from(track.children);
        const N = items.length;

        const EASE = 8;            // kiçik = daha yumşaq süzülmə
        const WHEEL_GAIN = 0.85;   // 1 təkər kliki ≈ 1 bənd
        const SNAP_DELAY = 140;    // təkər dayanandan sonra mərkəzə oturma (ms)
        const STEP = 0.36;         // bəndlər arası bucaq (radian): böyük = çarx daha əyri
        const MAX_TILT = 1.45;     // maksimal bucaq (radian)
        const TILT_VIEW = 0.6;     // bəndin yazı əyilməsi (1 = tam silindr)
        const CLICK_SETTLE = 260;  // klikdən sonra mərkəzə oturma müddəti (ms)
        const CLOSE_DELAY = 150;   // menyu bağlandıqdan sonra keçid gecikməsi (ms)

        let rowH = 0, H = 0;
        let pos = 0, target = 0;   // məhdudiyyətsiz: çarx dövr edir
        let focusIdx = -1;
        let raf = 0, last = 0, snapTimer = 0;
        let dragging = false, moved = false;

        const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
        const mod = (i) => ((i % N) + N) % N;
        // d-ni [-N/2, N/2] aralığına gətirir (çarxda ən qısa məsafə)
        const wrapD = (d) => d - N * Math.round(d / N);

        function render() {
            if (!rowH) return;

            const R = rowH / STEP;     // silindrin radiusu
            const half = N / 2;

            // fokus həmişə siyahının tam ortasındadır
            track.style.setProperty('--fy', ((H - rowH) / 2).toFixed(1) + 'px');

            for (let i = 0; i < N; i++) {
                const d = wrapD(i - pos);
                const ad = Math.abs(d);
                const th = clamp(d * STEP, -MAX_TILT, MAX_TILT);

                const a = clamp((ad - 1) / 2.2, 0, 1);            // uzaqlıq: solma, blur, kiçilmə
                const edge = clamp((half - ad) / 1.2, 0, 1);      // çarxın arxasına keçəndə görünməz olur
                const o = (1 - a * 0.7) * edge;

                const el = items[i];
                el.style.setProperty('--y', (R * Math.sin(th)).toFixed(1) + 'px');
                el.style.setProperty('--rx', (-th * 180 / Math.PI * TILT_VIEW).toFixed(1) + 'deg');
                el.style.setProperty('--sc', (1 - a * 0.3).toFixed(3));
                el.style.setProperty('--a', a.toFixed(3));
                el.style.setProperty('--o', o.toFixed(3));
                el.style.pointerEvents = o < 0.05 ? 'none' : '';
            }

            const best = mod(Math.round(pos));
            if (best !== focusIdx) {
                if (focusIdx >= 0) items[focusIdx].classList.remove('is-focus');
                items[best].classList.add('is-focus');
                focusIdx = best;
                if (countCur) countCur.textContent = String(best + 1).padStart(2, '0');
            }
        }

       function measure() {
    rowH = items[0].offsetHeight;
    H = list.clientHeight;

    // logonu hamburger / CLOSE düyməsinin şaquli ortasına uyğunlaşdır
    const hb = hamburger.getBoundingClientRect();
    if (hb.height) {
        fm.style.setProperty('--hb-cy', (hb.top + hb.height / 2).toFixed(1) + 'px');
    }

    render();
}

        function tick(now) {
            const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
            last = now;
            const diff = target - pos;
            if (Math.abs(diff) < 0.001) {
                pos = target;
                render();
                raf = 0;
                return;
            }
            pos += diff * (1 - Math.exp(-dt * EASE));
            render();
            raf = requestAnimationFrame(tick);
        }

        function run() {
            if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
        }

        function moveTo(v, instant) {
            target = v;
            if (instant || REDUCE_MOTION) { pos = target; render(); }
            else run();
        }

        // idx bəndinə ən qısa yolla getmək üçün hədəf (çarxda irəli və ya geri)
        function nearest(idx, from) {
            return from + wrapD(idx - mod(from));
        }

        function snapSoon() {
            clearTimeout(snapTimer);
            snapTimer = setTimeout(() => moveTo(Math.round(target)), SNAP_DELAY);
        }

        function go(a) {
            const href = a.getAttribute('href');
            if (a.classList.contains('is-current')) { setOpen(false); return; }
            setOpen(false);
            setTimeout(() => navigate(href), CLOSE_DELAY);
        }

        /* təkər / touchpad: menyu açıqdırsa ekranın HƏR YERİNDƏ işləyir */
        document.addEventListener('wheel', (e) => {
            if (!isOpen()) return;
            e.preventDefault();
            let dy = e.deltaY;
            if (e.deltaMode === 1) dy *= 32;
            else if (e.deltaMode === 2) dy *= H;
            dy = clamp(dy, -140, 140);
            target += (dy / rowH) * WHEEL_GAIN;
            if (REDUCE_MOTION) { pos = target; render(); } else run();
            snapSoon();
        }, { passive: false });

        // mobil: arxadakı səhifə sürüşməsin
        document.addEventListener('touchmove', (e) => {
            if (isOpen()) e.preventDefault();
        }, { passive: false });

        /* toxunma / siçanla sürüşdürmə */
        let sy = 0, sp = 0, lastY = 0, lastT = 0, vel = 0;

        list.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            dragging = true; moved = false;
            sy = lastY = e.clientY; sp = pos; lastT = e.timeStamp; vel = 0;
            clearTimeout(snapTimer);
        });

        window.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const dy = e.clientY - sy;
            if (!moved && Math.abs(dy) > 6) moved = true;
            if (!moved) return;
            const dt = e.timeStamp - lastT;
            if (dt > 0) vel = vel * 0.6 + ((e.clientY - lastY) / dt) * 0.4;
            lastY = e.clientY; lastT = e.timeStamp;
            target = pos = sp - dy / rowH;
            render();
        });

        function endDrag() {
            if (!dragging) return;
            dragging = false;
            if (moved) moveTo(Math.round(pos - clamp((vel * 320) / rowH, -4, 4)));
        }
        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
        list.addEventListener('dragstart', (e) => e.preventDefault());

        /* klik: əvvəl mərkəzə fırlanır, sonra keçid */
        list.addEventListener('click', (e) => {
            const a = e.target.closest('.fm-link');
            if (!a) return;

            const wasMoved = moved;
            moved = false;
            if (wasMoved) { e.preventDefault(); return; }

            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
            e.preventDefault();

            const idx = items.indexOf(a);
            const cur = Math.round(pos);
            if (idx !== mod(cur)) {
                moveTo(nearest(idx, cur));
                setTimeout(() => go(a), REDUCE_MOTION ? 0 : CLICK_SETTLE);
            } else {
                go(a);
            }
        });

        /* Tab ilə fokus */
        list.addEventListener('focusin', (e) => {
            const a = e.target.closest('.fm-link');
            if (a) moveTo(nearest(items.indexOf(a), Math.round(target)));
        });
        list.addEventListener('scroll', () => { list.scrollTop = 0; list.scrollLeft = 0; });

        /* ↑ ↓ Enter */
        document.addEventListener('keydown', (e) => {
            if (!isOpen()) return;
            if (e.key === 'ArrowDown') { e.preventDefault(); moveTo(Math.round(target) + 1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); moveTo(Math.round(target) - 1); }
            else if (e.key === 'Enter' && items[focusIdx] && document.activeElement !== items[focusIdx]) {
                e.preventDefault();
                go(items[focusIdx]);
            }
        });

        window.addEventListener('resize', measure);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
        measure();

        /* ---------- mətnlər (dilə görə) ---------- */
        const clockEl = null;
        const fmt = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Baku', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        let clockTimer = null;

        function tickClock() {
            if (!clockEl) return;
            const lgc = getLang(), city = lgc === 'az' ? 'Bakı' : lgc === 'ru' ? 'Баку' : 'Baku';
            clockEl.textContent = city + ' ' + fmt.format(new Date());
        }

        function applyTexts() {
            const lg = getLang();
            const L = TEXT[lg];
            items.forEach(a => {
                const v = L[a.dataset.key];
                const txt = a.querySelector('.fm-text');
                if (txt) { txt.textContent = v; txt.setAttribute('data-text', v); }
                a.setAttribute('aria-label', v);
            });
            mobileMenu.setAttribute('aria-label', L.menu);
            fm.classList.toggle('is-ru', lg === 'ru');
            fm.setAttribute('lang', lg);
            if (hamburgerText && !hamburgerText.classList.contains('roll')) {
                hamburgerText.textContent = isOpen() ? L.close : L.menu;
            }
            tickClock();
        }

        /* ---------- dil seçimi ---------- */
        const langBtns = fm.querySelectorAll('.fm-lang button');
        function syncLang() {
            const lg = getLang();
            langBtns.forEach(b => b.classList.toggle('active', b.dataset.lang === lg));
        }

        fm.querySelector('.fm-lang').addEventListener('click', (e) => {
            const b = e.target.closest('button');
            if (!b) return;
            const lg = b.dataset.lang;
            if (lg === getLang()) return;

            // səhifənin öz dil seçicisi varsa, onu işə salırıq (səhifə tərcümələri də yenilənsin)
            const opt = document.querySelector(`.lang-option[data-lang="${lg}"]`);
            if (opt) {
                opt.click();
            } else {
                try { localStorage.setItem('selectedLang', lg); } catch (err) { /* ignore */ }
                window.currentLang = lg;
                document.body.classList.remove('lang-en', 'lang-az', 'lang-ru'); document.body.classList.add('lang-' + lg);
                document.documentElement.setAttribute('lang', lg);
                document.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: lg } }));
            }
            syncLang();
            applyTexts();
        });

        document.addEventListener('languageChanged', () => { syncLang(); applyTexts(); measure(); });

        syncLang();
        applyTexts();

        /* ---------- ATOM EFFEKTLƏRİ ----------
           1) menyu açılanda hər söz 0-dan atomların yığılmasıyla yaranır (PLAY kimi)
           2) hover-də atomlar yazının içindən çıxıb ətrafında yüngül bürcə (constellation) çevrilir */
        const fxCv = document.createElement('canvas');
        fxCv.className = 'fm-fx';
        list.appendChild(fxCv);
        const fxCx = fxCv.getContext('2d');
        const DPR = Math.min(2, window.devicePixelRatio || 1);
        let fxW = 0, fxH = 0, fxRaf = 0, fxLast = 0, fxT = 0;
        let bursts = [], hoverIdx = -1, entTimers = [], leaving = false, leaveTimer = 0;
        const ease3 = u => 1 - Math.pow(1 - u, 3);
        const sst = v => v * v * (3 - 2 * v);

        function fxResize() {
            fxW = list.clientWidth; fxH = list.clientHeight;
            fxCv.width = Math.round(fxW * DPR); fxCv.height = Math.round(fxH * DPR);
            fxCv.style.width = fxW + 'px'; fxCv.style.height = fxH + 'px';
        }

        function textMetrics(i) {
            const txt = items[i] && items[i].querySelector('.fm-text');
            if (!txt) return null;
            const rg = document.createRange(); rg.selectNodeContents(txt);
            return { w: Math.min(fxW - 10, rg.getBoundingClientRect().width || 200), fs: parseFloat(getComputedStyle(txt).fontSize) || 60 };
        }

        function mkBurst(kind, i) {
            const m = textMetrics(i);
            if (!m) return null;
            const { w, fs } = m;
            const n = Math.max(22, Math.min(70, Math.round(w / 5.5)));
            const at = Array.from({ length: n }, () => {
                const ox = (Math.random() - 0.5) * w, oy = (Math.random() - 0.5) * fs * 0.5;
                const a = Math.random() * 6.283;
                if (kind === 'in') {
                    const d = 50 + Math.random() * 140;
                    return { ox, oy, sx: ox + Math.cos(a) * d, sy: oy + Math.sin(a) * d * 0.7, delay: Math.random() * 0.35, dur: 0.55 + Math.random() * 0.4, r: Math.random() < 0.2 ? 1.8 : 1.1 };
                }
                const d = fs * (kind === 'out' ? 0.6 + Math.random() * 1.0 : 0.3 + Math.random() * 0.6);
                return { ox, oy, hx: ox + Math.cos(a) * d * 1.5, hy: oy + Math.sin(a) * d * 0.9, delay: Math.random() * (kind === 'out' ? 0.08 : 0.25), dur: kind === 'out' ? 0.4 + Math.random() * 0.2 : 0.6 + Math.random() * 0.4, r: Math.random() < 0.18 ? 1.8 : 1.05, ph: Math.random() * 6.283 };
            }).sort((p, q) => p.ox - q.ox);
            return { kind, idx: i, t0: performance.now(), at, fs, w, endT: 0 };
        }

        function endHover() { bursts.forEach(b => { if (b.kind === 'hover' && !b.endT) b.endT = performance.now(); }); }

        list.addEventListener('mouseover', (e) => {
            const a = e.target.closest && e.target.closest('.fm-link');
            const i = a ? items.indexOf(a) : -1;
            if (i === hoverIdx) return;
            hoverIdx = i; endHover();
            if (i >= 0 && isOpen() && !REDUCE_MOTION && Math.abs(pos - Math.round(pos)) < 0.15 && items[i].classList.contains('is-shown')) {
                const b = mkBurst('hover', i); if (b) bursts.push(b);
            }
        });
        list.addEventListener('mouseleave', () => { hoverIdx = -1; endHover(); });

        function runEntrance() {
            leaving = false; clearTimeout(leaveTimer);
            entTimers.forEach(clearTimeout); entTimers = [];
            items.forEach(a => a.classList.remove('is-shown'));
            bursts = [];
            if (REDUCE_MOTION) { items.forEach(a => a.classList.add('is-shown')); return; }
            const c = Math.round(target);
            items.forEach((a, i) => {
                const d = Math.abs(wrapD(i - c));
                entTimers.push(setTimeout(() => {
                    if (!isOpen()) return;
                    if (d <= 3.2) { const b = mkBurst('in', i); if (b) bursts.push(b); }
                    entTimers.push(setTimeout(() => { if (isOpen()) a.classList.add('is-shown'); }, 260));
                }, 420 + d * 100));
            });
        }
        // bağlananda: sözlər atomlara dağılıb yumşaq itir, sonra panel örtülür
        function stopEntrance() {
            entTimers.forEach(clearTimeout); entTimers = [];
            const c = Math.round(pos);
            bursts = []; hoverIdx = -1;
            if (!REDUCE_MOTION) {
                items.forEach((a, i) => {
                    if (a.classList.contains('is-shown') && Math.abs(wrapD(i - c)) <= 3.2) { const b = mkBurst('out', i); if (b) bursts.push(b); }
                });
                leaving = true; clearTimeout(leaveTimer);
                leaveTimer = setTimeout(() => { leaving = false; bursts = []; }, 750);
                if (!fxRaf) { fxLast = performance.now(); fxRaf = requestAnimationFrame(fxFrame); }
            }
            items.forEach(a => a.classList.remove('is-shown'));
        }

        function fxFrame(now) {
            fxRaf = 0;
            if (!isOpen() && !leaving) { fxCx.clearRect(0, 0, fxCv.width, fxCv.height); return; }
            const dt = Math.min(0.05, (now - fxLast) / 1000 || 0.016); fxLast = now; fxT += dt;
            fxCx.setTransform(DPR, 0, 0, DPR, 0, 0); fxCx.clearRect(0, 0, fxW, fxH);
            const lr = list.getBoundingClientRect();
            bursts = bursts.filter(b => {
                const it = items[b.idx];
                const r = it.getBoundingClientRect();
                const cx = lr.width / 2, cy = r.top - lr.top + r.height / 2;
                const io = parseFloat(it.style.getPropertyValue('--o')); const ia = isNaN(io) ? 1 : io;
                const el = (now - b.t0) / 1000;
                let fade = 1;
                if (b.kind === 'in') { fade = 1 - sst(clamp((el - 1.15) / 1.4, 0, 1)); if (fade <= 0) return false; }
                else if (b.kind === 'out') { fade = 1 - sst(clamp(el / 0.6, 0, 1)); if (fade <= 0) return false; }
                else if (b.endT) { fade = 1 - clamp((now - b.endT) / 450, 0, 1); if (fade <= 0) return false; }
                const pts = b.at.map(a => {
                    const u = clamp((el - a.delay) / a.dur, 0, 1), k = ease3(u);
                    let x, y;
                    if (b.kind === 'in') { x = a.sx + (a.ox - a.sx) * k; y = a.sy + (a.oy - a.sy) * k; }
                    else { x = a.ox + (a.hx - a.ox) * k + Math.sin(fxT * 0.8 + a.ph) * 3 * u; y = a.oy + (a.hy - a.oy) * k + Math.cos(fxT * 0.7 + a.ph) * 3 * u; }
                    let al = (b.kind === 'out' ? 1 : u) * fade * ia;
                if (b.kind === 'hover' && Math.abs(y) < b.fs * 0.4 && Math.abs(x) < b.w / 2 + 6) al *= 0.35;   // yazının üstündəkilər solğun: yazı önə çıxsın
                return { x: cx + x, y: cy + y, al, r: a.r };
                });
                const maxD = b.kind === 'in' ? 1e9 : b.fs * 1.1;
                fxCx.lineWidth = 0.6;
                for (let i = 0; i < pts.length - 1; i++) {
                    const p = pts[i], q = pts[i + 1];
                    if (Math.hypot(p.x - q.x, p.y - q.y) > maxD) continue;
                    fxCx.strokeStyle = 'rgba(255,255,255,' + (0.42 * Math.min(p.al, q.al)).toFixed(3) + ')';
                    fxCx.beginPath(); fxCx.moveTo(p.x, p.y); fxCx.lineTo(q.x, q.y); fxCx.stroke();
                }
                pts.forEach(p => { fxCx.fillStyle = 'rgba(255,255,255,' + (0.92 * p.al).toFixed(3) + ')'; fxCx.beginPath(); fxCx.arc(p.x, p.y, p.r, 0, 6.283); fxCx.fill(); });
                return true;
            });
            fxRaf = requestAnimationFrame(fxFrame);
        }
        function fxStart() { fxResize(); if (!fxRaf) { fxLast = performance.now(); fxRaf = requestAnimationFrame(fxFrame); } }
        window.addEventListener('resize', () => { if (isOpen()) fxResize(); });

        /* ---------- menyu açılış / bağlanış vəziyyəti ---------- */
        function onMenuState(open) {
            if (open) {
                measure();
                fxStart();

                // cari səhifəni tap; tapılmasa HOME
                const curIdx = items.findIndex(a => a.classList.contains('is-current'));
                const c = curIdx >= 0 ? curIdx : 0;

                target = c;
                // açılışda süzülüb oturur; sona yaxın bəndlərdə istiqamət tərsinə
                pos = REDUCE_MOTION ? c : c + 1.8;   // açılışda çarx fırlanıb cari bəndə oturur
                render();
                clearTimeout(snapTimer);
                setTimeout(run, 280);
                runEntrance();

                tickClock();
                clearInterval(clockTimer);
                clockTimer = setInterval(tickClock, 1000);
                setTimeout(() => {
                    const f = items[c];
                    if (f) f.focus({ preventScroll: true });
                }, 80);
            } else {
                stopEntrance();
                clearInterval(clockTimer);
                clockTimer = null;
                clearTimeout(snapTimer);
            }
        }

        window.CineChordMenu = {
            open: () => setOpen(true),
            close: () => setOpen(false),
            toggle: () => setOpen(!isOpen())
        };
    }

    // LOQO: video iPhone-da şəffaflığı göstərmir (qara kvadrat qalır). Kadrlar canvas-a çəkilir,
    // piksellərin parlaqlığı şəffaflığa çevrilir: qara = görünmür, ağ = loqo.
    function initLogoCanvas() {
        document.querySelectorAll('.center-logo video.logo-video').forEach(v => {
            if (v.dataset.ccCv) return;
            v.dataset.ccCv = '1';
            const host = v.parentElement;
            const cv = document.createElement('canvas');
            cv.className = 'logo-video-cv';
            cv.setAttribute('aria-hidden', 'true');
            cv.style.cssText = 'position:absolute;pointer-events:none;display:block;';
            host.appendChild(cv);
            const cx = cv.getContext('2d', { willReadFrequently: true });
            cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
            const dpr = Math.min(3, window.devicePixelRatio || 1);
            let shown = false, lastT = -1, raf = 0;

            const place = () => {
                const w = v.offsetWidth, h = v.offsetHeight;
                if (!w || !h) return false;
                cv.style.left = v.offsetLeft + 'px'; cv.style.top = v.offsetTop + 'px';
                cv.style.width = w + 'px'; cv.style.height = h + 'px';
                const pw = Math.min(Math.round(w * dpr), v.videoWidth || 1e4), ph = Math.min(Math.round(h * dpr), v.videoHeight || 1e4);
                if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; lastT = -1; }
                return true;
            };
            const draw = () => {
                if (v.readyState < 2 || !place()) return;
                if (v.currentTime === lastT) return;
                lastT = v.currentTime;
                try {
                    cx.clearRect(0, 0, cv.width, cv.height);
                    cx.drawImage(v, 0, 0, cv.width, cv.height);
                    const img = cx.getImageData(0, 0, cv.width, cv.height), d = img.data;
                    // qara fonda çəkilmiş piksel = alfa * rəng: alfa = ən parlaq kanal, rəng tam parlaqlığa qaytarılır
                    // (solğun/nazik kənarlar olmasın); video özü şəffaflıq daşıyırsa o da nəzərə alınır
                    for (let i = 0; i < d.length; i += 4) {
                        const r = d[i], g = d[i + 1], b = d[i + 2], m = r > g ? (r > b ? r : b) : (g > b ? g : b);
                        if (m < 6) { d[i + 3] = 0; continue; }
                        const k = 255 / m, a = Math.min(255, m * 1.35) * (d[i + 3] / 255);
                        d[i] = r * k; d[i + 1] = g * k; d[i + 2] = b * k; d[i + 3] = a;
                    }
                    cx.putImageData(img, 0, 0);
                    if (!shown) { shown = true; v.style.setProperty('clip-path', 'inset(100%)', 'important'); }   // video yalnız ilk kadr çəkiləndən sonra gizlənir (opacity-ə səhifə skriptləri toxunur)
                } catch (err) { cv.remove(); cancelAnimationFrame(raf); raf = 0; }  // canvas olmasa: video olduğu kimi qalır
            };
            let lastOp = '';
            const loop = () => {
                draw();
                const op = getComputedStyle(v).opacity;      // səhifə skripti (gsap) videonun opacity-sini dəyişirsə, canvas da ona uyğun olur
                if (op !== lastOp) { cv.style.opacity = op; lastOp = op; }
                raf = requestAnimationFrame(loop);
            };
            loop();
            window.addEventListener('resize', () => { lastT = -1; });
        });
    }

    function boot() { initLogoCanvas(); init(); }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();