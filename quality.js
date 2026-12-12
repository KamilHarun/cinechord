/* ===============================================
   CINECHORD: VİDEO KEYFİYYƏT SEÇİMİ (YouTube kimi)
   -----------------------------------------------
   Bütün video modallarında (#previewVideo) işləyir: Works, Archive,
   Backstage, Ana səhifə. Səhifələrin öz kodunu dəyişmək lazım deyil:
   modal video.src təyin edəndə bu fayl avtomatik qoşulur.

   - "Avto": ekran ölçüsünə və internet sürətinə görə keyfiyyəti seçir,
     video donarsa aşağı salır, internet yaxşıdırsa yenidən qaldırır.
   - Əl ilə seçim: 1080p / 720p / 480p / 360p / Orijinal (yadda qalır).
   - Cloudinary videoları: keyfiyyətlər avtomatik yaranır.
   - R2 və digər videolar: eyni qovluqda  ad_1080p.mp4, ad_720p.mp4,
     ad_480p.mp4, ad_360p.mp4  faylları varsa tapılır (yoxdursa menyu
     çıxmır, video orijinal kimi oynayır).
   - .m3u8 (HLS) linki olsa, hls.js ilə həqiqi adaptiv rejim işləyir.
   =============================================== */
(function () {
    'use strict';

    var STORE = 'cc-video-quality';
    var HEIGHTS = [1080, 720, 480, 360];
    var BITRATE_NEED = { 1080: 4, 720: 2.2, 480: 1.1, 360: 0.7 };   // Mbps (təxmini)
    var HLS_SRC = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';

    var TXT = {
        az: { auto: 'Avto', orig: 'Orijinal', title: 'Keyfiyyət' },
        en: { auto: 'Auto', orig: 'Original', title: 'Quality' },
        ru: { auto: 'Авто', orig: 'Оригинал', title: 'Качество' }
    };
    function L() {
        var l = (window.currentLang || '').toLowerCase();
        if (!TXT[l]) { try { l = localStorage.getItem('selectedLang') || ''; } catch (e) {} }
        return TXT[l] || TXT.en;
    }

    var video, wrap, btn, menu, labelEl;
    var S = null;              // cari sessiya
    var sid = 0, ownSrc = null, lastPlay = 0, netHandler = null, tickTimer = null;
    var probeCache = {};
    var _play;

    /* ---------- CSS ---------- */
    function injectCss() {
        if (document.getElementById('cc-quality-css')) return;
        var st = document.createElement('style');
        st.id = 'cc-quality-css';
        st.textContent =
            '.quality-wrap{position:relative;display:flex;align-items:center}' +
            '.quality-wrap[hidden]{display:none}' +
            '.quality-btn{gap:8px;font-family:"Gabarito","Montserrat",sans-serif;font-size:12px;font-weight:600;letter-spacing:1.5px;color:rgba(255,255,255,.75);transition:color .4s ease}' +
            '.quality-btn i{font-size:18px!important;transition:transform .6s cubic-bezier(.16,1,.3,1)}' +
            '.quality-btn:hover,.quality-wrap.open .quality-btn{color:#FFA500}' +
            '.quality-wrap.open .quality-btn i{transform:rotate(60deg)}' +
            '.quality-btn .q-label{min-width:34px;text-align:left}' +
            '.quality-menu{position:absolute;right:-8px;bottom:calc(100% + 16px);min-width:156px;padding:6px;' +
            'background:rgba(0,0,0,.9);border:1px solid rgba(255,255,255,.08);border-radius:8px;' +
            '-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);' +
            'opacity:0;visibility:hidden;transform:translateY(10px);transform-origin:bottom right;pointer-events:none;' +
            'transition:opacity .4s cubic-bezier(.16,1,.3,1),transform .4s cubic-bezier(.16,1,.3,1),visibility .4s;z-index:20}' +
            '.quality-wrap.open .quality-menu{opacity:1;visibility:visible;transform:none;pointer-events:auto}' +
            '.q-item{display:flex;align-items:center;gap:14px;width:100%;padding:10px 12px;background:transparent;border:0;border-radius:6px;' +
            'font-family:"Gabarito","Montserrat",sans-serif;font-size:12px;font-weight:700;letter-spacing:1px;color:rgba(255,255,255,.55);' +
            'cursor:pointer;text-align:left;white-space:nowrap;-webkit-tap-highlight-color:transparent;' +
            'opacity:0;transform:translateY(6px);transition:background .3s ease,color .3s ease,opacity .4s ease,transform .5s cubic-bezier(.16,1,.3,1)}' +
            '.quality-wrap.open .q-item{opacity:1;transform:none}' +
            '.quality-wrap.open .q-item:nth-child(1){transition-delay:0s,0s,.04s,.04s}' +
            '.quality-wrap.open .q-item:nth-child(2){transition-delay:0s,0s,.08s,.08s}' +
            '.quality-wrap.open .q-item:nth-child(3){transition-delay:0s,0s,.12s,.12s}' +
            '.quality-wrap.open .q-item:nth-child(4){transition-delay:0s,0s,.16s,.16s}' +
            '.quality-wrap.open .q-item:nth-child(5){transition-delay:0s,0s,.2s,.2s}' +
            '.q-item:hover{background:rgba(255,255,255,.06);color:#fff}' +
            '.q-item.active{background:rgba(255,165,0,.1);color:#FFA500}' +
            '.q-name{flex:1}' +
            '.q-sub{font-size:11px;font-weight:600;letter-spacing:.5px;color:rgba(255,165,0,.6)}' +
            '.q-check{width:10px;font-size:10px;color:#FFA500;opacity:0;transform:scale(.5);transition:opacity .3s ease,transform .3s cubic-bezier(.16,1,.3,1)}' +
            '.q-item.active .q-check{opacity:1;transform:scale(1)}' +
            '@media(max-width:768px){.quality-btn .q-label{display:none}.quality-menu{right:-4px;min-width:140px}}';
        document.head.appendChild(st);
    }

    /* ---------- URL-dən keyfiyyətlərin çıxarılması ---------- */
    var TR_KEYS = /^(f|q|vc|c|h|w|ac|br|so|eo|du|sp|ar|g|fl|dpr|ki|e)_/;

    function cloudinaryLevels(url) {
        var m = url.match(/^(https?:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(.+)$/);
        if (!m) return null;
        var segs = m[2].split('/');
        while (segs.length > 1 && segs[0].split(',').every(function (p) { return TR_KEYS.test(p); })) segs.shift();
        var rest = segs.join('/');
        return HEIGHTS.map(function (h) {
            return { key: 'h' + h, h: h, label: h + 'p', url: m[1] + 'c_limit,h_' + h + ',q_auto,f_mp4,vc_h264/' + rest };
        });
    }

    function variantUrls(url) {
        var m = url.match(/^(.+?)(\.(?:mp4|mov|m4v|webm))(\?.*)?$/i);
        if (!m) return null;
        return HEIGHTS.map(function (h) {
            return { key: 'h' + h, h: h, label: h + 'p', url: m[1] + '_' + h + 'p.mp4' + (m[3] || '') };
        });
    }

    function probe(url, done) {
        var v = document.createElement('video'), fin = false;
        function end(ok) {
            if (fin) return; fin = true;
            clearTimeout(t); v.removeAttribute('src'); try { v.load(); } catch (e) {}
            done(ok);
        }
        var t = setTimeout(function () { end(false); }, 6000);
        v.preload = 'metadata'; v.muted = true;
        v.onloadedmetadata = function () { end(true); };
        v.onerror = function () { end(false); };
        v.src = url;
    }

    function probeVariants(orig, cb) {
        if (probeCache[orig]) return cb(probeCache[orig]);
        var cands = variantUrls(orig);
        if (!cands) return cb([]);
        var left = cands.length, found = [];
        cands.forEach(function (c) {
            probe(c.url, function (ok) {
                if (ok) found.push(c);
                if (--left === 0) { found.sort(function (a, b) { return b.h - a.h; }); probeCache[orig] = found; cb(found); }
            });
        });
    }

    /* ---------- Avto seçim məntiqi ---------- */
    function visualNeed() {
        var vh = Math.min(window.innerHeight, window.innerWidth * 9 / 16);
        return vh * Math.min(window.devicePixelRatio || 1, 2);
    }

    function netCapIndexHeight() {
        var c = navigator.connection || navigator.mozConnection;
        if (!c) return Infinity;
        if (c.saveData) return 480;
        var et = c.effectiveType;
        if (et === 'slow-2g' || et === '2g') return 360;
        if (et === '3g') return 480;
        var d = c.downlink;
        if (!d) return Infinity;
        var usable = d * 0.75;
        if (usable >= 4) return Infinity;
        if (usable >= 2.2) return 720;
        if (usable >= 1.1) return 480;
        return 360;
    }

    // Orijinalın real hündürlüyü məlumdursa və eyni hündürlükdə hazır variant varsa,
    // "Orijinal" təkrardır (məs. Orijinal 1080p = 1080p) və menyuda göstərilmir.
    function isDup(lv) {
        return !!(S && lv.key === 'orig' && lv.h < 99999 && S.levels.some(function (o) {
            return o !== lv && o.key !== 'orig' && !o.bad && o.h === lv.h;
        }));
    }

    function asc() {
        return S.levels.filter(function (l) { return !l.bad && (!isDup(l) || l === S.cur); }).sort(function (a, b) { return a.h - b.h; });
    }

    function ceilingLevel() {
        var list = asc(), need = visualNeed() * 0.92, cap = netCapIndexHeight();
        var pick = list[list.length - 1];
        for (var i = 0; i < list.length; i++) { if (list[i].h >= need) { pick = list[i]; break; } }
        var idx = list.indexOf(pick);
        while (idx > 0 && list[idx].h > cap) idx--;
        return list[idx];
    }

    function manualLevel(h) {
        var list = asc(), best = null;
        for (var i = 0; i < list.length; i++) { if (list[i].h <= h) best = list[i]; }
        return best || list[0];
    }

    /* ---------- keyfiyyət dəyişmə ---------- */
    function switchTo(lv) {
        if (!lv || lv === S.cur) return;
        if (S.hls) { S.cur = lv; S.hls.currentLevel = lv.hlsIndex; paint(); return; }
        var t = video.currentTime, wasPlaying = !video.paused && !video.ended;
        var mySid = S.id;
        S.cur = lv;
        S.noStallUntil = Date.now() + 4000;
        ownSrc = lv.url;
        video.src = lv.url;
        ownSrc = video.getAttribute('src');
        function onMeta() {
            video.removeEventListener('loadedmetadata', onMeta);
            if (!S || S.id !== mySid) return;
            if (t > 0.15) { try { video.currentTime = t; } catch (e) {} }
            if (wasPlaying || Date.now() - lastPlay < 2500) _play().catch(function () {});
            noteHeight(lv);
        }
        video.addEventListener('loadedmetadata', onMeta);
        paint();
    }

    function noteHeight(lv) {
        if (lv.key === 'orig' && video.videoHeight) {
            lv.h = video.videoHeight;
            lv.label = L().orig + ' (' + lv.h + 'p)';
            buildMenu();
        }
    }

    function applyMode() {
        if (!S || !S.levels.length) return;
        var lv = S.mode === 'auto' ? ceilingLevel() : manualLevel(S.mode);
        switchTo(lv);
    }

    /* ---------- video hadisələri: donma / yüksəltmə ---------- */
    var stallStart = 0;
    function onWaiting() {
        if (!S || S.mode !== 'auto' || S.hls || !video.currentTime) return;
        if (!stallStart) stallStart = Date.now();
    }
    function onPlaying() {
        if (!S || !stallStart) return;
        var dur = Date.now() - stallStart; stallStart = 0;
        if (S.mode !== 'auto' || S.hls || Date.now() < S.noStallUntil) return;
        var now = Date.now();
        S.stalls = (S.stalls || []).filter(function (x) { return now - x < 25000; });
        S.stalls.push(now);
        if (dur > 1200 || S.stalls.length >= 2) {
            var list = asc(), i = list.indexOf(S.cur);
            if (i > 0) { switchTo(list[i - 1]); S.noUpUntil = now + 60000; S.stalls = []; }
        }
    }
    function onError() {
        if (!S || S.hls || !video.getAttribute('src') || video.getAttribute('src') !== ownSrc) return;
        if (S.cur && S.cur.key !== 'orig') {
            S.cur.bad = true;
            var list = asc();
            var next = null;
            for (var i = list.length - 1; i >= 0; i--) { if (list[i].h < S.cur.h) { next = list[i]; break; } }
            S.levels = S.levels.filter(function (l) { return !l.bad; });
            if (!next) next = S.levels.filter(function (l) { return l.key === 'orig'; })[0];
            S.cur = null;
            buildMenu();
            if (next) switchTo(next);
        }
    }
    function tick() {
        if (!S || S.mode !== 'auto' || S.hls || video.paused || !S.cur) return;
        var now = Date.now();
        if (now < S.noUpUntil || now < S.noStallUntil) return;
        var ceil = ceilingLevel(), list = asc(), i = list.indexOf(S.cur);
        // internet zəifləyibsə aşağı sal
        if (S.cur.h > ceil.h && i > 0) { switchTo(list[list.indexOf(ceil)]); return; }
        if (i < 0 || i >= list.length - 1 || list[i + 1].h > ceil.h) return;
        var ahead = 0;
        try {
            var b = video.buffered;
            for (var k = 0; k < b.length; k++) { if (video.currentTime >= b.start(k) && video.currentTime <= b.end(k)) ahead = b.end(k) - video.currentTime; }
        } catch (e) {}
        var nextLv = list[i + 1];
        var enough = ahead >= 14 && (!S.stalls || !S.stalls.length);
        if (enough) { S.noUpUntil = now + 20000; switchTo(nextLv); }
    }

    /* ---------- menyu ---------- */
    function ensureUi() {
        if (wrap && wrap.isConnected) return true;
        var group = document.querySelector('.right-controls-group');
        if (!group) return false;
        injectCss();
        wrap = document.createElement('div');
        wrap.className = 'quality-wrap';
        wrap.hidden = true;
        wrap.innerHTML =
            '<button type="button" class="ctrl-btn quality-btn" aria-label="Quality" aria-haspopup="true">' +
            '<i class="fa-solid fa-gear"></i><span class="q-label">Auto</span></button><div class="quality-menu" role="menu"></div>';
        btn = wrap.querySelector('.quality-btn');
        menu = wrap.querySelector('.quality-menu');
        labelEl = wrap.querySelector('.q-label');
        var fs = group.querySelector('#fullscreenBtn');
        if (fs) group.insertBefore(wrap, fs); else group.appendChild(wrap);

        ['click', 'mousedown', 'touchstart'].forEach(function (ev) {
            wrap.addEventListener(ev, function (e) { e.stopPropagation(); });
        });
        btn.addEventListener('click', function () { wrap.classList.toggle('open'); });
        menu.addEventListener('click', function (e) {
            var it = e.target.closest('.q-item');
            if (!it || !S) return;
            var k = it.getAttribute('data-k');
            S.mode = k === 'auto' ? 'auto' : parseInt(k, 10) || 'auto';
            if (k === 'orig') { S.mode = 99999; }
            try { localStorage.setItem(STORE, S.mode === 'auto' ? 'auto' : String(S.mode)); } catch (e2) {}
            S.noUpUntil = 0;
            wrap.classList.remove('open');
            if (S.hls) { S.hls.currentLevel = S.mode === 'auto' ? -1 : (manualLevel(S.mode) || {}).hlsIndex; S.cur = S.mode === 'auto' ? S.cur : manualLevel(S.mode); paint(); }
            else applyMode();
            buildMenu();
        });
        document.addEventListener('click', function () { if (wrap) wrap.classList.remove('open'); });
        return true;
    }

    function buildMenu() {
        if (!ensureUi()) return;
        // variant yoxdursa (yalnız orijinal) seçim mənasızdır: düymə gizlənir
        if (!S || !S.levels.some(function (l) { return l.key !== 'orig'; })) { wrap.hidden = true; return; }
        wrap.hidden = false;
        var t = L(), html = '';
        var chk = '<span class="q-check"><i class="fa-solid fa-check"></i></span>';
        var autoActive = S.mode === 'auto';
        html += '<button type="button" class="q-item' + (autoActive ? ' active' : '') + '" data-k="auto" role="menuitem"><span class="q-name">' + t.auto +
            '</span><span class="q-sub">' + (S.cur && S.cur.h < 99999 ? S.cur.label.replace(t.orig + ' ', '').replace(/[()]/g, '') : '') + '</span>' + chk + '</button>';
        S.levels.slice().sort(function (a, b) { return b.h - a.h; }).forEach(function (lv) {
            if (lv.key === 'orig') return;   // "Orijinal" heç vaxt göstərilmir
            var on = !autoActive && S.cur === lv;
            html += '<button type="button" class="q-item' + (on ? ' active' : '') + '" data-k="' + lv.h + '" role="menuitem"><span class="q-name">' +
                lv.label + '</span>' + chk + '</button>';
        });
        menu.innerHTML = html;
        paint();
    }

    function paint() {
        if (!wrap || !S) return;
        if (labelEl) {
            var t = L();
            var unk = !S.cur || (S.cur.key === 'orig' && S.cur.h >= 99999);
            labelEl.textContent = unk ? t.auto : S.cur.label.replace(t.orig + ' ', '').replace(/[()]/g, '');
        }
        var items = menu ? menu.querySelectorAll('.q-item') : [];
        Array.prototype.forEach.call(items, function (el) {
            var k = el.getAttribute('data-k'), on;
            if (k === 'auto') on = S.mode === 'auto';
            else if (S.mode === 'auto') on = false;
            else on = S.cur && ((k === 'orig' && S.cur.key === 'orig') || String(S.cur.h) === k);
            el.classList.toggle('active', !!on);
            if (k === 'auto') {
                var sub = el.querySelector('.q-sub');
                if (sub) sub.textContent = S.cur ? S.cur.label.replace(L().orig + ' ', '').replace(/[()]/g, '') : '';
            }
        });
    }

    /* ---------- sessiya ---------- */
    function reset() {
        if (S && S.hls) { try { S.hls.destroy(); } catch (e) {} }
        S = null; stallStart = 0;
        if (wrap) { wrap.hidden = true; wrap.classList.remove('open'); }
    }

    function savedMode() {
        try {
            var v = localStorage.getItem(STORE);
            if (v && v !== 'auto' && !isNaN(parseInt(v, 10)) && parseInt(v, 10) < 99999) return parseInt(v, 10);
        } catch (e) {}
        return 'auto';
    }

    function start(orig) {
        reset();
        var mine = { id: ++sid, orig: orig, levels: [], cur: null, mode: savedMode(), noUpUntil: 0, noStallUntil: 0, stalls: [] };
        S = mine;
        var origLv = { key: 'orig', h: 99999, label: L().orig, url: orig };

        if (/\.m3u8(\?|$)/i.test(orig)) { return startHls(orig, mine); }

        var cl = cloudinaryLevels(orig);
        if (cl) {
            mine.levels = [origLv].concat(cl);
            mine.cur = origLv;
            buildMenu();
            applyMode();
            return;
        }
        mine.levels = [origLv];
        mine.cur = origLv;
        probeVariants(orig, function (found) {
            if (!S || S.id !== mine.id) return;
            if (!found.length) { buildMenu(); return; }
            mine.levels = [origLv].concat(found);
            buildMenu();
            applyMode();
        });
    }

    function startHls(url, mine) {
        function attach() {
            if (!S || S.id !== mine.id) return;
            var Hls = window.Hls;
            if (!Hls || !Hls.isSupported()) { return; }
            var hls = new Hls({ capLevelToPlayerSize: true, maxBufferLength: 30 });
            mine.hls = hls;
            ownSrc = null;
            hls.loadSource(url);
            hls.attachMedia(video);
            hls.on(Hls.Events.MANIFEST_PARSED, function () {
                mine.levels = hls.levels.map(function (lv, i) {
                    return { key: 'h' + lv.height, h: lv.height, label: lv.height + 'p', hlsIndex: i };
                });
                buildMenu();
                if (mine.mode !== 'auto') { mine.cur = manualLevel(mine.mode); hls.currentLevel = mine.cur.hlsIndex; }
                if (Date.now() - lastPlay < 4000) _play().catch(function () {});
            });
            hls.on(Hls.Events.LEVEL_SWITCHED, function (e, d) {
                var lv = mine.levels.filter(function (x) { return x.hlsIndex === d.level; })[0];
                if (lv) { mine.cur = lv; paint(); }
            });
        }
        if (video.canPlayType('application/vnd.apple.mpegurl')) return;   // Safari: öz adaptiv rejimi
        ownSrc = null;
        video.removeAttribute('src');
        if (window.Hls) attach();
        else {
            var s = document.createElement('script');
            s.src = HLS_SRC; s.onload = attach;
            document.head.appendChild(s);
        }
    }

    function onSrcChange() {
        var cur = video.getAttribute('src');
        if (cur && cur.indexOf('blob:') === 0) return;
        if (cur && ownSrc && cur === ownSrc) return;
        if (!cur) { reset(); return; }
        ownSrc = null;
        start(cur);
    }

    /* ---------- başlanğıc ---------- */
    function init() {
        video = document.getElementById('previewVideo');
        if (!video || video.__ccq) return;
        video.__ccq = true;

        _play = video.play.bind(video);
        video.play = function () { lastPlay = Date.now(); return _play.apply(null, arguments); };

        new MutationObserver(onSrcChange).observe(video, { attributes: true, attributeFilter: ['src'] });
        video.addEventListener('waiting', onWaiting);
        video.addEventListener('playing', onPlaying);
        video.addEventListener('error', onError);
        video.addEventListener('loadedmetadata', function () { if (S && S.cur) noteHeight(S.cur); });
        tickTimer = setInterval(tick, 5000);

        var c = navigator.connection;
        if (c && c.addEventListener) {
            netHandler = function () { if (S && S.mode === 'auto') tick(); };
            c.addEventListener('change', netHandler);
        }
        document.addEventListener('fullscreenchange', function () { if (S && S.mode === 'auto' && !S.hls) setTimeout(applyMode, 200); });

        ensureUi();
        if (video.getAttribute('src')) onSrcChange();
    }

    window.CCQuality = { _cloudinary: cloudinaryLevels, _variants: variantUrls };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();