/* ===============================================
   CINECHORD: PLAYER ATOM EFFEKTLƏRİ
   -----------------------------------------------
   Video modalının idarəetmə panelini saytın atom üslubuna salır.
   Səhifələrin öz kodunu dəyişmək lazım deyil: .custom-controls
   tapılanda avtomatik qoşulur (Works, Archive, Backstage, Ana səhifə).

   - Progress xətti: nöqtələrdən ibarət zəncir. Oynanmış hissə narıncı,
     yüklənmiş hissə solğun ağ. Kursor yaxınlaşanda atomlar qalxır,
     kursora xətlərlə bağlanır və vaxt yazısı çıxır.
   - Səs slayderi: nöqtə zənciri; yalnız burada hover-də atomlar qalxır.
   Modalın açılıb-bağlanması da yüngül atom effekti ilə olur (kart klikindən mərkəzə süzülüb əriyir).
   İdarəetmə paneli TƏK canvasda çəkilir. Panel gizli olanda və ya heç nə
   hərəkət etmirsə, çəkmə tam dayanır. Təhlükəsizlik: nəsə alınmasa,
   köhnə sadə dizayn olduğu kimi qalır.
   =============================================== */
(function () {
    'use strict';

    var TAU = Math.PI * 2;
    var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var FINE = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var LOW = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ||
        Math.min(window.innerWidth, window.innerHeight) < 600;

    var UP = 40;                  // canvas panelin üstünə nə qədər uzanır (vaxt yazısı üçün ehtiyat)
    var OR = '255,165,0';
    var AMP = 7;                  // progress atomlarının qalxma həddi (zərif)

    var video, controls, bar, vol, pc, cv, cx;
    var W = 0, H = 0, dpr = 1, cr = null;
    var running = false, last = 0, t = 0, busy = false;
    var mouse = { cx: -9999, cy: -9999 };
    var INTRO = { t0: -1e9 };       // modal açılanda panelin elementləri gec gəlir
    var PB = { w: 0, atoms: [], hover: 0 };
    var VB = { atoms: [], hover: 0 };

    function introProg() { return clamp((performance.now() - INTRO.t0) / 1100, 0, 1); }
    function damp(k, dt) { return 1 - Math.exp(-k * dt); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function rnd() { return Math.random(); }
    function fmt(s) {
        if (!isFinite(s) || s < 0) s = 0;
        var m = Math.floor(s / 60), x = Math.floor(s % 60);
        return m + ':' + (x < 10 ? '0' : '') + x;
    }

    /* ---------- CSS ---------- */
    function injectCss() {
        if (document.getElementById('cc-fx-css')) return;
        var st = document.createElement('style');
        st.id = 'cc-fx-css';
        st.textContent =
            '.custom-controls .fx-canvas{position:absolute;left:0;top:-' + UP + 'px;width:100%;height:calc(100% + ' + UP + 'px);pointer-events:none;display:block;z-index:1}' +
            // progress: hit sahəsi böyüyür, amma layout dəyişmir; köhnə xətt gizlənir (atomlar çəkir)
            '.custom-controls.fx-on .progress-bar-container{height:20px;margin:-8px 0;background:transparent}' +
            '.custom-controls.fx-on .progress-bar-container:hover{height:20px}' +
            '.custom-controls.fx-on .progress-played{opacity:0}' +
            '.custom-controls.fx-on .volume-slider{opacity:0;height:20px;margin:0}' +
            // videonun ortasındakı böyük play/pause ikonu kiçildi (200px -> 140px), hover böyüməsi də yumşaldı
            '.modal-play-btn-wrapper{width:210px;height:210px}' +
            '.modal-play-btn-inner{width:140px;height:140px}' +
            '.modal-play-btn-wrapper:hover .modal-play-icon,.modal-play-btn-wrapper:hover .pause-icon{transform:scale(1.05)}' +
            '@media(max-width:768px){.modal-play-btn-wrapper{width:150px;height:150px}.modal-play-btn-inner{width:96px;height:96px}}';
        document.head.appendChild(st);
    }

    /* ---------- canvas ölçüsü / koordinatlar ---------- */
    function fit() {
        var w = controls.clientWidth, h = controls.clientHeight;
        if (!w) return;
        dpr = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
        W = w; H = h + UP;
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        PB.w = 0;
    }

    function rel(el) {
        var r = el.getBoundingClientRect();
        return { x: r.left - cr.left, y: r.top - cr.top, w: r.width, h: r.height, l: r.left, t: r.top, r: r.right, b: r.bottom };
    }

    function near(g, padX, padY) {
        return mouse.cx >= g.l - padX && mouse.cx <= g.r + padX && mouse.cy >= g.t - padY && mouse.cy <= g.b + padY;
    }

    /* ---------- progress xətti ---------- */
    function buildBar(w) {
        var step = LOW ? 12 : 9;
        var n = Math.max(12, Math.round(w / step)) + 1;
        PB.atoms = [];
        for (var i = 0; i < n; i++) {
            PB.atoms.push({ x: i * w / (n - 1), ix: (rnd() - 0.5) * 30, iy: (rnd() - 0.5) * 46, o: 0, s: (rnd() < 0.5 ? -1 : 1) * (0.45 + rnd() * 0.55), ph: rnd() * TAU, px: 0, py: 0 });
        }
        PB.w = w;
    }

    function drawBar(dt) {
        var g = rel(bar);
        if (g.w < 2) return;
        if (Math.abs(PB.w - g.w) > 1) buildBar(g.w);

        var d = video.duration, ok = d > 0 && isFinite(d);
        var prog = ok ? clamp(video.currentTime / d, 0, 1) : 0;
        var bufEnd = 0;
        try {
            var b = video.buffered;
            for (var k = 0; k < b.length; k++) {
                if (b.start(k) <= video.currentTime + 0.5 && b.end(k) >= video.currentTime - 0.5) bufEnd = b.end(k);
            }
        } catch (e) {}
        var bufX = ok ? clamp(bufEnd / d, 0, 1) * g.w : 0;

        var gi = introProg();
        if (gi < 1) busy = true;
        cx.globalAlpha = gi < 1 ? sst(gi * 1.6) : 1;
        var over = FINE && !RM && near(g, 8, 16);
        PB.hover += ((over ? 1 : 0) - PB.hover) * damp(9, dt);
        if (over || PB.hover > 0.005) busy = true;

        var yc = g.y + g.h / 2, px = g.x + prog * g.w;
        var mxc = mouse.cx - cr.left, playing = !video.paused;
        var R = 80, A = PB.atoms, i, a, dd, w;

        for (i = 0; i < A.length; i++) {
            a = A[i];
            dd = Math.abs(g.x + a.x - mxc);
            w = dd < R ? (1 - dd / R) * (1 - dd / R) : 0;
            var tg = RM ? 0 : a.s * AMP * w * PB.hover;
            a.o += (tg - a.o) * damp(12, dt);
            var sh = RM ? 0 : Math.sin(t * 1.4 + a.ph) * (playing ? 0.5 : 0.25);
            var ik = clamp(gi * 1.5 - (a.x / g.w) * 0.5, 0, 1), ie = 1 - Math.pow(1 - ik, 3);
            a.px = g.x + a.x + a.ix * (1 - ie);
            a.py = yc + a.o + sh + a.iy * (1 - ie);
            a.w = w;
        }

        // oynanma nöqtəsinin y-i (qonşu atomlar arasında interpolyasiya)
        var yAt = yc, j = -1;
        for (i = 0; i < A.length; i++) { if (A[i].px <= px) j = i; else break; }
        if (j >= 0 && j < A.length - 1) {
            var u = (px - A[j].px) / Math.max(1, A[j + 1].px - A[j].px);
            yAt = A[j].py + (A[j + 1].py - A[j].py) * u;
        } else if (j === A.length - 1) yAt = A[j].py;
        else if (A.length) yAt = A[0].py;

        // xətlər
        cx.lineJoin = 'round'; cx.lineCap = 'round';
        cx.beginPath();
        cx.moveTo(px, yAt);
        for (i = j + 1; i < A.length; i++) cx.lineTo(A[i].px, A[i].py);
        cx.lineWidth = 1; cx.strokeStyle = 'rgba(255,255,255,0.38)'; cx.stroke();

        if (j >= 0) {
            cx.beginPath();
            cx.moveTo(A[0].px, A[0].py);
            for (i = 1; i <= j; i++) cx.lineTo(A[i].px, A[i].py);
            cx.lineTo(px, yAt);
            cx.lineWidth = 1.8; cx.strokeStyle = 'rgba(' + OR + ',1)'; cx.stroke();
        }

        // nöqtələr: oynanmış / yüklənmiş / qalan
        var pl = [], bf = [], rs = [];
        for (i = 0; i < A.length; i++) {
            if (A[i].px <= px) pl.push(A[i]);
            else if (A[i].px - g.x <= bufX) bf.push(A[i]);
            else rs.push(A[i]);
        }
        function dots(list, r, style) {
            if (!list.length) return;
            cx.fillStyle = style; cx.beginPath();
            for (var q = 0; q < list.length; q++) {
                var rr = r + list[q].w * 0.9 * PB.hover;
                cx.moveTo(list[q].px + rr, list[q].py);
                cx.arc(list[q].px, list[q].py, rr, 0, TAU);
            }
            cx.fill();
        }
        dots(rs, 1.2, 'rgba(255,255,255,0.55)');
        dots(bf, 1.3, 'rgba(255,255,255,0.8)');
        dots(pl, 1.7, 'rgba(' + OR + ',1)');

        // kursor: xətlər + atom + vaxt
        if (PB.hover > 0.02) {
            cx.lineWidth = 0.7;
            for (i = 0; i < A.length; i++) {
                if (A[i].w > 0.3) {
                    cx.strokeStyle = 'rgba(255,255,255,' + (0.4 * A[i].w * PB.hover) + ')';
                    cx.beginPath(); cx.moveTo(mxc, yc); cx.lineTo(A[i].px, A[i].py); cx.stroke();
                }
            }
            var mc = clamp(mxc, g.x, g.x + g.w);
            cx.fillStyle = 'rgba(255,255,255,' + (0.95 * PB.hover) + ')';
            cx.beginPath(); cx.arc(mc, yc, 2.2, 0, TAU); cx.fill();
            if (ok) {
                cx.font = '600 11px Gabarito, Montserrat, sans-serif';
                cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
                cx.fillStyle = 'rgba(255,255,255,' + (0.9 * PB.hover) + ')';
                cx.fillText(fmt((mc - g.x) / g.w * d), mc, yc - 18 - 3 * (1 - PB.hover));
            }
        }

        // oynanma atomu
        var pr = 3.6 + 1.2 * PB.hover;
        cx.fillStyle = 'rgba(' + OR + ',1)';
        cx.beginPath(); cx.arc(px, yAt, pr, 0, TAU); cx.fill();
        cx.strokeStyle = 'rgba(' + OR + ',' + (0.3 + (RM ? 0 : 0.12 * Math.sin(t * 2.2))) + ')';
        cx.lineWidth = 1;
        cx.beginPath(); cx.arc(px, yAt, pr + 4 + (RM ? 0 : 1.2 * Math.sin(t * 2.2)), 0, TAU); cx.stroke();
        cx.globalAlpha = 1;
    }

    /* ---------- səs slayderi ---------- */
    function drawVol(dt) {
        if (!vol) return;
        var g = rel(vol);
        if (g.w < 2) return;
        var n = 9, i, a;
        var gv = introProg();
        if (gv < 1) busy = true;
        cx.globalAlpha = gv < 1 ? sst(gv * 1.6) : 1;
        if (VB.atoms.length !== n) {
            VB.atoms = [];
            for (i = 0; i < n; i++) VB.atoms.push({ o: 0, s: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5), px: 0, py: 0 });
        }
        var over = FINE && !RM && near(g, 10, 14);
        VB.hover += ((over ? 1 : 0) - VB.hover) * damp(9, dt);
        if (over || VB.hover > 0.005) busy = true;

        var v = video.muted ? 0 : clamp(video.volume, 0, 1);
        var yc = g.y + g.h / 2, x0 = g.x + 4, span = g.w - 8, mxc = mouse.cx - cr.left;
        for (i = 0; i < n; i++) {
            a = VB.atoms[i];
            var ax = x0 + i * span / (n - 1), dd = Math.abs(ax - mxc);
            var w = dd < 36 ? (1 - dd / 36) * (1 - dd / 36) : 0;
            a.o += ((RM ? 0 : -a.s * 4 * w * VB.hover) - a.o) * damp(12, dt);
            a.px = ax; a.py = yc + a.o; a.f = i / (n - 1) <= v + 0.001;
        }
        cx.lineWidth = 0.8; cx.lineJoin = 'round';
        cx.beginPath();
        for (i = 0; i < n; i++) { if (i) cx.lineTo(VB.atoms[i].px, VB.atoms[i].py); else cx.moveTo(VB.atoms[i].px, VB.atoms[i].py); }
        cx.strokeStyle = 'rgba(255,255,255,0.38)'; cx.stroke();
        var fl = VB.atoms.filter(function (q) { return q.f; });
        if (fl.length > 1) {
            cx.beginPath();
            fl.forEach(function (q, k) { if (k) cx.lineTo(q.px, q.py); else cx.moveTo(q.px, q.py); });
            cx.lineWidth = 1.6; cx.strokeStyle = 'rgba(' + OR + ',1)'; cx.stroke();
        }
        VB.atoms.forEach(function (q) {
            cx.fillStyle = q.f ? 'rgba(' + OR + ',1)' : 'rgba(255,255,255,0.6)';
            cx.beginPath(); cx.arc(q.px, q.py, q.f ? 1.8 : 1.3, 0, TAU); cx.fill();
        });
        var hx = x0 + v * span;
        cx.fillStyle = 'rgba(' + OR + ',1)';
        cx.beginPath(); cx.arc(hx, yc, 3.6 + VB.hover * 0.8, 0, TAU); cx.fill();
        cx.globalAlpha = 1;
    }

    /* ---------- əsas dövr ---------- */
    function hidden() {
        if (!controls.offsetWidth || !controls.offsetHeight) return true;
        if (pc && pc.classList && pc.classList.contains('user-inactive') && !pc.classList.contains('is-paused')) return true;
        return false;
    }

    function frame(now) {
        var dt = clamp((now - last) / 1000, 0.001, 0.05);
        last = now; t += dt;
        if (hidden()) { cx.clearRect(0, 0, W, H); running = false; return; }
        if (Math.abs(controls.clientWidth - W) > 1 || Math.abs(controls.clientHeight + UP - H) > 1) fit();
        cr = cv.getBoundingClientRect();
        cx.clearRect(0, 0, W, H);
        busy = !video.paused;
        try {
            drawBar(dt);
            drawVol(dt);
        } catch (err) {
            // nəsə alınmasa effekt dayanır, player işləməyə davam edir
            console.warn('player-fx', err);
            cx.clearRect(0, 0, W, H);
            controls.classList.remove('fx-on');
            running = false;
            return;
        }
        if (busy) requestAnimationFrame(frame); else running = false;
    }

    function kick() {
        if (running) return;
        running = true;
        last = performance.now() - 16;
        requestAnimationFrame(frame);
    }

    /* ---------- MODALIN AÇILMASI / BAĞLANMASI: atomlar ---------- */
    // Açılış: az sayda atom klik nöqtəsindən mərkəzə süzülüb əriyir, video görünür.
    // Bağlanış: mərkəzdən qısa yüngül səpələnmə.
    var MF = { cv: null, cx: null, run: false, mode: '', t0: 0, atoms: [], W: 0, H: 0, rc: null, click: { x: 0, y: 0, t: 0 }, tot: 0 };

    function sst(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }

    function injectModalCss() {
        if (document.getElementById('cc-fx-modal-css')) return;
        var st = document.createElement('style');
        st.id = 'cc-fx-modal-css';
        st.textContent =
            // video qutusu: atomlar çərçivəni hazırlayandan sonra yumşaq gəlir
            '.preview-container.fx-modal .video-wrapper{transform:scale(.96);opacity:0;transition:transform .5s cubic-bezier(.22,1,.36,1),opacity .35s ease}' +
            '.preview-container.fx-modal.active .video-wrapper{transform:none;opacity:1;transition:transform .9s cubic-bezier(.16,1,.3,1) .25s,opacity .6s ease .25s}' +
            // başlıq: öz hərəkət effekti yoxdur, atomlar qurandan sonra yerində yumşaq görünür (JS hərfləri .fx-ch edir)
            '.preview-container.fx-modal .preview-title{transform:none}' +
            '.preview-container.fx-modal .preview-title::before,.preview-container.fx-modal .preview-title::after{content:none!important;display:none!important}' +
            '.preview-container.fx-modal.user-inactive .preview-title{transform:translateY(105%)}' +
            '.fx-ch{display:inline-block;opacity:0;transition:opacity .3s ease}' +
            '.preview-container.fx-modal.active .fx-ch.in{opacity:1;transition:opacity .7s ease 1.2s}' +
            // bağlama düyməsi: fırlanaraq açılır; idarəetmə düymələri ardıcıl qalxır
            '@keyframes fxPop{from{opacity:0;transform:scale(.4) rotate(-120deg)}to{opacity:1;transform:none}}' +
            '@keyframes fxFade{from{opacity:0}to{opacity:1}}' +
            '.preview-container.fx-modal.active .close-preview{animation:fxPop .9s cubic-bezier(.16,1,.3,1) 1.25s backwards}' +
            '.preview-container.fx-modal.active .controls-buttons>*{animation:fxFade .7s ease 1.2s backwards}';
        document.head.appendChild(st);
    }

    function splitTitle(box) {
        var el = box.querySelector('.preview-title');
        if (!el) return;
        var txt = el.textContent;
        if (!txt) return;
        el.setAttribute('aria-label', txt);
        el.textContent = '';
        Array.from(txt).forEach(function (ch, i) {
            var sp = document.createElement('span');
            sp.className = 'fx-ch';
            sp.style.setProperty('--i', i);
            sp.textContent = ch === ' ' ? ' ' : ch;
            el.appendChild(sp);
        });
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                Array.prototype.forEach.call(el.querySelectorAll('.fx-ch'), function (sp) { sp.classList.add('in'); });
            });
        });
    }

    /* ---------- yazı / ikon pikselləri: atomlar bunları "qurur" ---------- */
    var MCTX = null;
    function mctx() { if (!MCTX) MCTX = document.createElement('canvas').getContext('2d'); return MCTX; }

    // elementin layout mövqeyi (transform nəzərə alınmır, açılış animasiyası ilə pozulmasın)
    function layoutXY(el, root) {
        var x = 0, y = 0, e = el;
        while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
        return { x: x, y: y, ok: e === root };
    }

    function textGlyphs(el, root, base) {
        var out = [], er = el.getBoundingClientRect();
        var sc = el.offsetWidth > 0 ? er.width / el.offsetWidth : 1;
        if (!isFinite(sc) || sc <= 0) sc = 1;
        var L = layoutXY(el, root);
        if (!L.ok) return out;
        var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node, rg = document.createRange(), m = mctx();
        while ((node = walker.nextNode())) {
            var par = node.parentElement;
            if (!par) continue;
            var cs = getComputedStyle(par), fs = parseFloat(cs.fontSize) || 14;
            var font = (cs.fontStyle || 'normal') + ' ' + (cs.fontWeight || 400) + ' ' + fs + 'px ' + cs.fontFamily;
            m.font = font;
            var mm = m.measureText('H');
            var asc = mm.fontBoundingBoxAscent || fs * 0.8, dsc = mm.fontBoundingBoxDescent || fs * 0.2;
            var up = cs.textTransform === 'uppercase', txt = node.nodeValue;
            for (var i = 0; i < txt.length; i++) {
                var ch = txt.charAt(i);
                if (/\s/.test(ch)) continue;
                rg.setStart(node, i); rg.setEnd(node, i + 1);
                var r = rg.getBoundingClientRect();
                if (!r.width) continue;
                out.push({
                    ch: up ? ch.toUpperCase() : ch, font: font, fs: fs,
                    x: base.x + L.x + (r.left - er.left) / sc,
                    y: base.y + L.y + (r.top - er.top) / sc + ((r.height / sc) - (asc + dsc)) / 2 + asc
                });
            }
        }
        return out;
    }

    function iconGlyph(i, root, base) {
        if (i.offsetWidth < 2) return null;
        var cs = getComputedStyle(i, '::before'), c = cs.content;
        if (!c || c === 'none' || c === 'normal') return null;
        c = c.replace(/^["']|["']$/g, '');
        if (!c) return null;
        var fs = parseFloat(cs.fontSize) || 18, L = layoutXY(i, root);
        if (!L.ok) return null;
        return { ch: c, icon: true, fs: fs, font: (cs.fontWeight || 900) + ' ' + fs + 'px ' + cs.fontFamily,
                 x: base.x + L.x + i.offsetWidth / 2, y: base.y + L.y + i.offsetHeight / 2 };
    }

    // glyph siyahısını pikselə çevirib nöqtələr qaytarır
    function sampleGlyphs(gl, step) {
        if (!gl.length) return [];
        var m = mctx(), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i, g;
        for (i = 0; i < gl.length; i++) {
            g = gl[i]; m.font = g.font;
            var w = m.measureText(g.ch).width;
            if (g.icon) { x0 = Math.min(x0, g.x - g.fs); x1 = Math.max(x1, g.x + g.fs); y0 = Math.min(y0, g.y - g.fs); y1 = Math.max(y1, g.y + g.fs); }
            else { x0 = Math.min(x0, g.x - 2); x1 = Math.max(x1, g.x + w + 2); y0 = Math.min(y0, g.y - g.fs); y1 = Math.max(y1, g.y + g.fs * 0.4); }
        }
        x0 = Math.floor(x0); y0 = Math.floor(y0);
        var bw = Math.ceil(x1 - x0), bh = Math.ceil(y1 - y0);
        if (bw < 2 || bh < 2 || bw > 2400 || bh > 600) return [];
        var oc = document.createElement('canvas'); oc.width = bw; oc.height = bh;
        var o = oc.getContext('2d', { willReadFrequently: true });
        o.fillStyle = '#fff';
        gl.forEach(function (q) {
            o.font = q.font;
            if (q.icon) { o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(q.ch, q.x - x0, q.y - y0); }
            else { o.textAlign = 'left'; o.textBaseline = 'alphabetic'; o.fillText(q.ch, q.x - x0, q.y - y0); }
        });
        var d = o.getImageData(0, 0, bw, bh).data, pts = [];
        for (var yy = 0; yy < bh; yy += step) for (var xx = 0; xx < bw; xx += step) {
            if (d[(yy * bw + xx) * 4 + 3] > 128) pts.push({ x: x0 + xx, y: y0 + yy });
        }
        return pts;
    }

    // modaldakı bütün "qurulacaq" elementlər: başlıq, ikonlar, vaxt yazısı, keyfiyyət yazısı, progress xətti
    function buildPools(box, wrapEl, rc) {
        var pools = [], outline = [];
        var rootBox = { x: 0, y: 0 }, rootWrap = { x: rc.x, y: rc.y };
        var ti = box.querySelector('.preview-title');
        if (ti) {
            var tg = textGlyphs(ti, box, rootBox);
            if (tg.length) {
                var st = Math.max(3, Math.round(tg[0].fs / 17));
                var tp = sampleGlyphs(tg, st);
                if (tp.length) { pools.push({ pts: tp, n: LOW ? 200 : 380, glyph: true }); outline = tg; }
            }
        }
        Array.prototype.forEach.call(wrapEl.querySelectorAll('.controls-buttons .ctrl-btn i'), function (ic) {
            var g = iconGlyph(ic, wrapEl, rootWrap);
            if (!g) return;
            var pp = sampleGlyphs([g], 2);
            if (pp.length) pools.push({ pts: pp, n: LOW ? 12 : 22, glyph: true });
        });
        var tm = wrapEl.querySelector('.time-display');
        if (tm) {
            var mg = textGlyphs(tm, wrapEl, rootWrap), mp = sampleGlyphs(mg, 2);
            if (mp.length) pools.push({ pts: mp, n: LOW ? 30 : 60, glyph: true });
        }
        var ql = wrapEl.querySelector('.quality-btn .q-label');
        if (ql && ql.offsetWidth > 2 && !(ql.closest('[hidden]'))) {
            var qg = textGlyphs(ql, wrapEl, rootWrap), qp = sampleGlyphs(qg, 2);
            if (qp.length) pools.push({ pts: qp, n: LOW ? 14 : 28, glyph: true });
        }
        var pb = box.querySelector('.progress-bar-container');
        if (pb) {
            var r = pb.getBoundingClientRect();
            if (r.width > 4) {
                var line = []; for (var i = 0; i < 40; i++) line.push({ x: r.left + (i / 39) * r.width, y: r.top + r.height / 2 });
                pools.push({ pts: line, n: LOW ? 22 : 40, glyph: false });
            }
        }
        return { pools: pools, outline: outline };
    }

    // atomların uçacağı / çıxacağı yerlər: başlıq, progress xətti, mərkəz buludu
    function modalZones(box) {
        var z = { title: null, bar: null }, r;
        var ti = box.querySelector('.preview-title'), pb = box.querySelector('.progress-bar-container');
        if (ti) { r = ti.getBoundingClientRect(); if (r.width > 4 && r.height > 4) z.title = { x: r.left, y: r.top, w: r.width, h: r.height }; }
        if (pb) { r = pb.getBoundingClientRect(); if (r.width > 4) z.bar = { x: r.left, y: r.top + r.height / 2, w: r.width }; }
        return z;
    }

    function zonePoint(z, rc, cxm, cym) {
        // çəkilər: progress xətti 50, başlıq 35, mərkəz 15 (mövcud olmayan zona düşür)
        var wb = z.bar ? 50 : 0, wt = z.title ? 35 : 0, wc = 15;
        var r = rnd() * (wb + wt + wc);
        if (r < wb) return { x: z.bar.x + rnd() * z.bar.w, y: z.bar.y + (rnd() - 0.5) * 6, zone: 2 };
        if (r < wb + wt) return { x: z.title.x + rnd() * z.title.w, y: z.title.y + rnd() * z.title.h, zone: 1 };
        var ang = rnd() * TAU, rad = Math.sqrt(rnd()) * Math.min(rc.w, rc.h) * 0.3;
        return { x: cxm + Math.cos(ang) * rad * 1.6, y: cym + Math.sin(ang) * rad, zone: 0 };
    }

    function modalRect(box, wrapEl) {
        var vw = window.innerWidth, vh = window.innerHeight;
        var w = wrapEl.offsetWidth, h = wrapEl.offsetHeight;
        if (!w || !h) { w = vw * 0.98; h = vh * 0.95; }
        return { x: (vw - w) / 2, y: (vh - h) / 2, w: w, h: h };
    }

    function mfStart(mode, rc, zones, built) {
        if (!MF.cv) {
            MF.cv = document.createElement('canvas');
            MF.cv.setAttribute('aria-hidden', 'true');
            MF.cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;display:block;z-index:100001;';
            document.body.appendChild(MF.cv);
            MF.cx = MF.cv.getContext('2d');
        }
        var d = Math.min(LOW ? 1.25 : 2, window.devicePixelRatio || 1);
        MF.W = window.innerWidth; MF.H = window.innerHeight;
        // telefonda 100vh (böyük ekran) innerHeight-dan hündürdür: canvas uzanıb atomları aşağı sürüşdürürdü → piksel ölçüsü verilir
        MF.cv.style.width = MF.W + 'px'; MF.cv.style.height = MF.H + 'px';
        MF.cv.width = Math.round(MF.W * d); MF.cv.height = Math.round(MF.H * d);
        MF.cx.setTransform(d, 0, 0, d, 0, 0);
        MF.mode = mode; MF.rc = rc; MF.t0 = performance.now();
        MF.outline = (built && built.outline) || [];

        var cxm = rc.x + rc.w / 2, cym = rc.y + rc.h / 2, i, k, tp;
        var ok = performance.now() - MF.click.t < 2500 && MF.click.x > 0;
        var ox = ok ? MF.click.x : cxm, oy = ok ? MF.click.y : cym;
        var pools = (built && built.pools) || [];
        var scale = mode === 'open' ? 1 : 0.3;
        MF.atoms = [];

        // hədəf nöqtələri: pool-lardan; boşdursa köhnə zonalardan
        var targets = [];
        pools.forEach(function (pl) {
            var n = Math.max(3, Math.round(pl.n * scale));
            for (k = 0; k < n; k++) {
                var q = pl.pts[(rnd() * pl.pts.length) | 0];
                targets.push({ x: q.x + (rnd() - 0.5) * 1.6, y: q.y + (rnd() - 0.5) * 1.6, glyph: pl.glyph });
            }
        });
        if (!targets.length) {
            for (k = 0; k < (LOW ? 60 : 110) * scale; k++) { tp = zonePoint(zones, rc, cxm, cym); targets.push({ x: tp.x, y: tp.y, glyph: false }); }
        }
        // azca mərkəz atomu
        for (k = 0; k < 6 * scale + 2; k++) { tp = zonePoint({ bar: null, title: null }, rc, cxm, cym); targets.push({ x: tp.x, y: tp.y, glyph: false, center: true }); }

        if (mode === 'open') {
            // atomlar klik nöqtəsindən çıxıb başlığı, düymələri, vaxt yazısını və progress xəttini "qurur",
            // sonra əriyib həqiqi elementlərə yer verir
            MF.tot = 2.4;
            for (i = 0; i < targets.length; i++) {
                var t = targets[i];
                var sx = ox + (rnd() - 0.5) * 26, sy = oy + (rnd() - 0.5) * 26;
                var dx = t.x - sx, dy = t.y - sy, len = Math.hypot(dx, dy) || 1, bend = (rnd() - 0.5) * 0.9 * len;
                var node = !t.glyph && !t.center ? rnd() < 0.5 : rnd() < 0.025;
                MF.atoms.push({
                    sx: sx, sy: sy, tx: t.x, ty: t.y,
                    cx: (sx + t.x) / 2 - dy / len * bend, cy: (sy + t.y) / 2 + dx / len * bend,
                    delay: rnd() * 0.35, dur: 0.7 + rnd() * 0.45,
                    fs: t.center ? 0.7 + rnd() * 0.2 : 1.55 + rnd() * 0.35,
                    node: node, r: node ? 1.4 + rnd() * 0.9 : (t.glyph ? 0.75 + rnd() * 0.5 : 0.8 + rnd() * 0.6),
                    ph: rnd() * TAU, fq: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.9), wb: t.glyph ? 1 + rnd() * 2.5 : 2 + rnd() * 6
                });
            }
        } else {
            // bağlanış: eyni yerlərdən atomlar qopub spiral səpələnir
            MF.tot = 0.8;
            for (i = 0; i < targets.length; i++) {
                var t2 = targets[i];
                var vx = t2.x - cxm, vy = t2.y - cym, vl = Math.hypot(vx, vy) || 1;
                if (vl < 30) { var an = rnd() * TAU; vx = Math.cos(an); vy = Math.sin(an); vl = 1; }
                MF.atoms.push({ x: t2.x, y: t2.y, ux: vx / vl, uy: vy / vl, sw: (rnd() < 0.5 ? -1 : 1) * (0.4 + rnd() * 0.8),
                    dist: 50 + rnd() * 150, delay: rnd() * 0.12, dur: 0.45 + rnd() * 0.25,
                    node: rnd() < 0.05, r: 0.8 + rnd() * 0.7, ph: rnd() * TAU });
            }
        }
        if (!MF.run) { MF.run = true; requestAnimationFrame(mfFrame); }
    }

    function mfStop() {
        MF.run = false; MF.mode = ''; MF.atoms = [];
        if (MF.cv) { MF.cv.remove(); MF.cv = null; MF.cx = null; }
    }

    function mfLinks(c, pts, maxD2, amp) {
        c.lineWidth = 0.7;
        for (var i = 0; i < pts.length; i++) {
            if (!pts[i].node) continue;
            var b1 = -1, d1 = 1e9;
            for (var j = 0; j < pts.length; j++) {
                if (j === i || !pts[j].node) continue;
                var ddx = pts[i].x - pts[j].x, ddy = pts[i].y - pts[j].y, dd = ddx * ddx + ddy * ddy;
                if (dd < d1) { d1 = dd; b1 = j; }
            }
            if (b1 >= 0 && d1 < maxD2) {
                c.strokeStyle = 'rgba(255,255,255,' + (amp * Math.min(pts[i].al, pts[b1].al) * (1 - d1 / maxD2 * 0.6)) + ')';
                c.beginPath(); c.moveTo(pts[i].x, pts[i].y); c.lineTo(pts[b1].x, pts[b1].y); c.stroke();
            }
        }
    }

    // başlıq hərflərinin nöqtəli konturu (hero girişindəki kimi): atomlar yığılanda çəkilir, sonra solur
    function mfOutline(c, el) {
        var O = MF.outline;
        if (!O || !O.length) return;
        var gr = sst((el - 0.55) / 0.9), la = sst((el - 0.55) / 0.5) * (1 - sst((el - 1.6) / 0.5));
        if (la < 0.01) return;
        c.save();
        c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineCap = 'round';
        c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,255,255,' + (0.9 * la) + ')';
        [[[56 * gr + 1, 105], -el * 24], [[18 * gr + 1, 70], el * 24 * 0.7 + 60]].forEach(function (cfg) {
            c.setLineDash(cfg[0]); c.lineDashOffset = cfg[1];
            O.forEach(function (g) { c.font = g.font; c.strokeText(g.ch, g.x, g.y); });
        });
        c.setLineDash([]);
        c.restore();
    }

    function mfFrame(now) {
        if (!MF.run || !MF.cx) return;
        var el = (now - MF.t0) / 1000, c = MF.cx, A = MF.atoms, i, pts = [];
        c.clearRect(0, 0, MF.W, MF.H);
        if (el > MF.tot) { mfStop(); return; }

        if (MF.mode === 'open') {
            for (i = 0; i < A.length; i++) {
                var p = A[i], u = (el - p.delay) / p.dur;
                if (u <= 0) continue;
                var k = u >= 1 ? 1 : 1 - Math.pow(1 - u, 3), q = 1 - k;
                var x = q * q * p.sx + 2 * q * k * p.cx + k * k * p.tx;
                var y = q * q * p.sy + 2 * q * k * p.cy + k * k * p.ty;
                var ang = el * p.fq + p.ph, oo = k * k;
                x += Math.cos(ang) * p.wb * oo; y += Math.sin(ang * 1.13) * p.wb * 0.8 * oo;
                var al = Math.min(1, u * 3) * (1 - sst((el - p.fs) / 0.5)) * 0.85;
                if (al > 0.01) pts.push({ x: x, y: y, r: p.r, al: al, node: p.node });
            }
            mfLinks(c, pts, 52000, 0.55);
            mfOutline(c, el);
        } else {
            for (i = 0; i < A.length; i++) {
                var a2 = A[i], u2 = clamp((el - a2.delay) / a2.dur, 0, 1), k2 = 1 - Math.pow(1 - u2, 3);
                var al2 = (1 - Math.pow(u2, 1.4)) * 0.85;
                if (al2 <= 0.01) continue;
                var sw = a2.sw * k2 * 28;
                pts.push({ x: a2.x + a2.ux * a2.dist * k2 - a2.uy * sw, y: a2.y + a2.uy * a2.dist * k2 + a2.ux * sw, r: a2.r, al: al2, node: a2.node });
            }
            mfLinks(c, pts, 30000, 0.5);
        }
        pts.forEach(function (q2) {
            c.fillStyle = 'rgba(255,255,255,' + q2.al + ')';
            c.beginPath(); c.arc(q2.x, q2.y, q2.r, 0, TAU); c.fill();
        });
        requestAnimationFrame(mfFrame);
    }

    function initModalFx() {
        if (RM) return;
        var box = document.getElementById('previewContainer') || document.querySelector('.preview-container');
        var wrapEl = box && box.querySelector('.video-wrapper');
        if (!box || !wrapEl || box.__mfx) return;
        box.__mfx = true;
        injectModalCss();
        box.classList.add('fx-modal');
        document.addEventListener('pointerdown', function (e) { MF.click = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
        var was = box.classList.contains('active');
        new MutationObserver(function () {
            var now = box.classList.contains('active');
            if (now === was) return;
            was = now;
            if (document.fullscreenElement) return;
            if (now) INTRO.t0 = performance.now() + 1050;
            var rc = modalRect(box, wrapEl), built = null;
            try { built = buildPools(box, wrapEl, rc); } catch (err) { console.warn('player-fx glyphs', err); }
            if (now) splitTitle(box);
            mfStart(now ? 'open' : 'close', rc, modalZones(box), built);
        }).observe(box, { attributes: true, attributeFilter: ['class'] });
    }

    /* ---------- başlanğıc ---------- */
    function init() {
        try { initModalFx(); } catch (e) { console.warn('player-fx modal', e); }
        controls = document.querySelector('.custom-controls');
        video = document.getElementById('previewVideo');
        if (!controls || !video || controls.__fx) return;
        bar = controls.querySelector('.progress-bar-container');
        if (!bar) return;
        controls.__fx = true;
        vol = controls.querySelector('.volume-slider');
        pc = controls.closest('.preview-container') || document.body;

        injectCss();
        cv = document.createElement('canvas');
        cv.className = 'fx-canvas';
        cv.setAttribute('aria-hidden', 'true');
        controls.appendChild(cv);
        cx = cv.getContext('2d');
        controls.classList.add('fx-on');

        pc.addEventListener('mousemove', function (e) { mouse.cx = e.clientX; mouse.cy = e.clientY; kick(); }, { passive: true });
        pc.addEventListener('mouseleave', function () { mouse.cx = mouse.cy = -9999; kick(); });
        controls.addEventListener('click', function () { kick(); });

        ['play', 'pause', 'seeked', 'timeupdate', 'loadedmetadata', 'volumechange', 'progress'].forEach(function (ev) {
            video.addEventListener(ev, function () { if (!running && controls.offsetWidth) kick(); });
        });

        try {
            new MutationObserver(kick).observe(pc, { attributes: true, attributeFilter: ['class', 'style'] });
        } catch (e) {}
        if (window.ResizeObserver) {
            new ResizeObserver(function () { fit(); kick(); }).observe(controls);
        } else {
            window.addEventListener('resize', function () { fit(); kick(); });
        }
        document.addEventListener('fullscreenchange', function () { setTimeout(function () { fit(); kick(); }, 150); });

        fit();
        kick();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();