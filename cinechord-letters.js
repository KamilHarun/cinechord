// /* ============================================================
//    CineChord Index - Hero hərfləri (Liquid Water Drop)
//    Version: 2.0
//    ------------------------------------------------------------
//    HTML <head> içinə əlavə edin:
//    <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&display=swap" rel="stylesheet">
//    ============================================================ */

// (function () {
//     'use strict';

//     const OPT = {
//         text: 'CineChord',

//         fontFamily: "'Fredoka','Nunito','Gabarito','Montserrat',sans-serif",
//         fontWeight: 700,

//         // 'screen' qara sahələri yox edir, yalnız ağ parıltı qalır
//         blend: 'screen',

//         // Damla formasının yumruluğu
//         round: 0.022,
//         opacity: 1,

//         // Fizika
//         gravity: 0.0014,
//         bounce: 0.32,
//         push: 0.004,
//         lift: 0.012,
//         mouseRadius: 0.8,
//         homePull: 0.0008,
//         maxRise: 0.040,
//         maxSpeed: 0.022,
//         letterBounce: 0.25,
//         letterOverlap: 0.02,
//         floorCut: 0,

//         // Poster dəyişəndə reaksiya
//         slidePush: 0.0005,
//         slideLift: 0.0016,
//         slideFrames: 100,
//         slideStagger: 4,

//         zIndex: 5,
//         fallbackStart: 9000
//     };

//     const STEP_MS = 1000 / 60;
//     const REDUCE_MOTION =
//         window.matchMedia('(prefers-reduced-motion: reduce)').matches;

//     let host, layer, bodies = [];
//     let W = 0, H = 0, fs = 0, tick = 0;

//     let started = false;
//     let running = false;

//     let hostRect = { left: 0, top: 0 };
//     let kick = null;

//     /* ---------- Stil ---------- */

//     function injectStyle() {
//         const old = document.getElementById('cc-letters-style');
//         if (old) old.remove();

//         const s = document.createElement('style');
//         s.id = 'cc-letters-style';

//         s.textContent = `
//             .cc-letters {
//                 position: absolute;
//                 top: 0;
//                 left: 0;
//                 width: 100%;
//                 height: 100%;
//                 z-index: ${OPT.zIndex};
//                 overflow: hidden;
//                 pointer-events: none;
//                 mix-blend-mode: ${OPT.blend};
//             }

//             .cc-letters .cc-l {
//                 position: absolute;
//                 left: 0;
//                 top: 0;

//                 font-family: ${OPT.fontFamily} !important;
//                 font-weight: ${OPT.fontWeight} !important;

//                 text-transform: none;
//                 line-height: 1;
//                 white-space: nowrap;
//                 letter-spacing: 0;

//                 color: #ffffff;
//                 opacity: ${OPT.opacity};

//                 transform-origin: 50% 50%;
//                 will-change: transform;

//                 user-select: none;
//                 -webkit-user-select: none;
//                 pointer-events: none;

//                 filter: url(#cc-liquid);
//             }
//         `;

//         document.head.appendChild(s);
//     }

//     /* ---------- SVG Su Damlası Filtri ---------- */

//     let fRoundBlur = null;
//     let fGlassBlur = null;

//     function buildFilter() {
//         const oldSvg = document.getElementById('cc-liquid-svg');
//         if (oldSvg) oldSvg.remove();

//         const svg = document.createElementNS(
//             'http://www.w3.org/2000/svg',
//             'svg'
//         );

//         svg.id = 'cc-liquid-svg';
//         svg.setAttribute('width', '0');
//         svg.setAttribute('height', '0');
//         svg.setAttribute('aria-hidden', 'true');
//         svg.style.cssText =
//             'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;';

//         svg.innerHTML = `
//             <defs>
//                 <filter id="cc-liquid" x="-25%" y="-25%" width="150%" height="150%"
//                         color-interpolation-filters="sRGB">

//                     <!-- 1. Yumru, damla formalı kontur -->
//                     <feGaussianBlur in="SourceAlpha" stdDeviation="4" result="roundBlur"/>
//                     <feColorMatrix in="roundBlur" type="matrix"
//                         values="1 0 0 0 0
//                                 0 1 0 0 0
//                                 0 0 1 0 0
//                                 0 0 0 28 -12"
//                         result="ovalShape"/>

//                     <!-- 2. Şüşə gövdəsi: içəridə çox yüngül ağ dolğunluq -->
//                     <feFlood flood-color="#ffffff" flood-opacity="0.07" result="bodyColor"/>
//                     <feComposite in="bodyColor" in2="ovalShape" operator="in" result="glassBody"/>

//                     <!-- 3. Yumşaq kənar xətti -->
//                     <feMorphology in="ovalShape" operator="erode" radius="2" result="innerCut"/>
//                     <feComposite in="ovalShape" in2="innerCut" operator="out" result="thinRim"/>
//                     <feFlood flood-color="#ffffff" flood-opacity="0.38" result="rimColor"/>
//                     <feComposite in="rimColor" in2="thinRim" operator="in" result="glassRim"/>

//                     <!-- 4. Yuxarı kənarda işıq zolağı -->
//                     <feOffset in="ovalShape" dy="6" result="shiftDown"/>
//                     <feComposite in="ovalShape" in2="shiftDown" operator="out" result="topBand"/>
//                     <feGaussianBlur in="topBand" stdDeviation="1.8" result="topBandSoft"/>
//                     <feColorMatrix in="topBandSoft" type="matrix"
//                         values="1 0 0 0 0
//                                 0 1 0 0 0
//                                 0 0 1 0 0
//                                 0 0 0 0.85 0"
//                         result="topLight"/>

//                     <!-- 5. Aşağı kənarda əks olunan işıq (damlanın dibi) -->
//                     <feOffset in="ovalShape" dy="-5" result="shiftUp"/>
//                     <feComposite in="ovalShape" in2="shiftUp" operator="out" result="bottomBand"/>
//                     <feGaussianBlur in="bottomBand" stdDeviation="2.2" result="bottomBandSoft"/>
//                     <feColorMatrix in="bottomBandSoft" type="matrix"
//                         values="1 0 0 0 0
//                                 0 1 0 0 0
//                                 0 0 1 0 0
//                                 0 0 0 0.45 0"
//                         result="bottomLight"/>

//                     <!-- 6. Qabarıq səth: specular parıltı -->
//                     <feGaussianBlur in="ovalShape" stdDeviation="4" result="edgeSlope"/>

//                     <feSpecularLighting in="edgeSlope" surfaceScale="6"
//                         specularConstant="1.7" specularExponent="38"
//                         lighting-color="#ffffff" result="specLight">
//                         <feDistantLight azimuth="225" elevation="50"/>
//                     </feSpecularLighting>
//                     <feComposite in="specLight" in2="ovalShape" operator="in" result="topHighlight"/>

//                     <feSpecularLighting in="edgeSlope" surfaceScale="4"
//                         specularConstant="0.8" specularExponent="30"
//                         lighting-color="#ffffff" result="specLight2">
//                         <feDistantLight azimuth="45" elevation="35"/>
//                     </feSpecularLighting>
//                     <feComposite in="specLight2" in2="ovalShape" operator="in" result="bottomHighlight"/>

//                     <feMerge>
//                         <feMergeNode in="glassBody"/>
//                         <feMergeNode in="glassRim"/>
//                         <feMergeNode in="bottomLight"/>
//                         <feMergeNode in="bottomHighlight"/>
//                         <feMergeNode in="topLight"/>
//                         <feMergeNode in="topHighlight"/>
//                     </feMerge>

//                 </filter>
//             </defs>
//         `;

//         document.body.appendChild(svg);

//         fRoundBlur = svg.querySelector('feGaussianBlur[result="roundBlur"]');
//         fGlassBlur = svg.querySelector('feGaussianBlur[result="edgeSlope"]');
//     }

//     function updateFilter() {
//         if (!fRoundBlur || !fGlassBlur) return;

//         const roundStd = Math.max(2.0, Math.min(5.5, fs * OPT.round));
//         const glassStd = Math.max(2.5, Math.min(5.0, fs * 0.014));

//         fRoundBlur.setAttribute('stdDeviation', roundStd.toFixed(2));
//         fGlassBlur.setAttribute('stdDeviation', glassStd.toFixed(2));
//     }

//     /* ---------- Qurulum ---------- */

//     function build() {
//         host = document.querySelector('.hero-section') || document.body;

//         buildFilter();

//         layer = document.createElement('div');
//         layer.className = 'cc-letters';
//         layer.setAttribute('aria-hidden', 'true');

//         host.appendChild(layer);

//         bodies = [...OPT.text].map(ch => {
//             const el = document.createElement('span');

//             el.className = 'cc-l';
//             el.textContent = ch.toLocaleUpperCase('en-US');

//             layer.appendChild(el);

//             return {
//                 el,
//                 x: 0, y: -9999, r: 0,
//                 vx: 0, vy: 0, vr: 0,
//                 w: 0, h: 0, R: 0,
//                 gb: 0, iw: 0, ih: 0,
//                 oy: 0, ox: 0, hx: 0,
//                 spawn: 0,
//                 active: false,
//                 entered: false
//             };
//         });
//     }

//     /* ---------- Ölçüləndirmə ---------- */

//     function layout() {
//         const rect = host.getBoundingClientRect();

//         hostRect = { left: rect.left, top: rect.top };

//         W = host.clientWidth || innerWidth;
//         H = host.clientHeight || innerHeight;

//         fs = Math.max(56, Math.min(W * 0.16, H * 0.45, 340));

//         setSize(fs);

//         const total = bodies.reduce((s, b) => s + b.w, 0);

//         if (total > W * 0.98) {
//             fs *= (W * 0.98) / total;
//             setSize(fs);
//         }

//         updateFilter();

//         const mctx = document.createElement('canvas').getContext('2d');

//         bodies.forEach(b => {
//             b.R = Math.max(fs * 0.2, Math.min(b.w * 0.42, fs * 0.34));

//             const k = measureInk(b, mctx);

//             b.gb = k.gb;
//             b.iw = k.iw;
//             b.ih = k.ih;
//             b.ox = k.ox;
//             b.oy = b.gb - b.ih / 2;
//         });

//         const ov = fs * OPT.letterOverlap;

//         const inkTotal =
//             bodies.reduce((sum, b) => sum + b.iw, 0) -
//             ov * (bodies.length - 1);

//         let ix = (W - inkTotal) / 2;

//         bodies.forEach(b => {
//             b.hx = ix + b.iw / 2 - b.ox;
//             ix += b.iw - ov;
//         });
//     }

//     function measureInk(b, mctx) {
//         const res = {
//             gb: fs * 0.36,
//             iw: b.w * 0.9,
//             ih: fs * 0.72,
//             ox: 0
//         };

//         try {
//             const cs = getComputedStyle(b.el);
//             mctx.font = cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
//             const t = mctx.measureText(b.el.textContent);

//             const fa = t.fontBoundingBoxAscent;
//             const fd = t.fontBoundingBoxDescent;
//             const ad = t.actualBoundingBoxDescent;

//             if ([fa, fd, ad].every(Number.isFinite)) {
//                 const baseline = (b.h - (fa + fd)) / 2 + fa;
//                 const bottom = baseline + ad - b.h / 2 + fs * 0.01;

//                 if (bottom > fs * 0.1 && bottom < fs * 0.8) {
//                     res.gb = bottom;
//                 }
//             }

//             const iw = t.actualBoundingBoxLeft + t.actualBoundingBoxRight;
//             const ih = t.actualBoundingBoxAscent + t.actualBoundingBoxDescent;

//             if (Number.isFinite(iw) && iw > 0) {
//                 res.iw = iw;
//                 res.ox =
//                     (t.actualBoundingBoxRight - t.actualBoundingBoxLeft) / 2 -
//                     b.w / 2;
//             }

//             if (Number.isFinite(ih) && ih > 0) {
//                 res.ih = ih;
//             }
//         } catch (e) {}

//         return res;
//     }

//     function setSize(size) {
//         bodies.forEach(b => {
//             b.el.style.fontSize = size + 'px';
//             b.w = b.el.offsetWidth;
//             b.h = b.el.offsetHeight;
//         });
//     }

//     /* ---------- Düşmə ---------- */

//     function drop() {
//         tick = 0;

//         bodies.forEach(b => {
//             b.x = b.hx + (Math.random() - 0.5) * fs * 0.15;
//             b.y = -fs;
//             b.vx = (Math.random() - 0.5) * 0.6;
//             b.vy = 0;
//             b.r = (Math.random() - 0.5) * 30;
//             b.vr = (Math.random() - 0.5) * 2;
//             b.spawn = Math.random() * 70;
//             b.active = false;
//             b.entered = false;
//         });
//     }

//     function placeStatic() {
//         const floorY = H + fs * OPT.floorCut;

//         bodies.forEach(b => {
//             b.x = b.hx;
//             b.y = floorY - b.gb;
//             b.r = 0;
//             b.vx = 0;
//             b.vy = 0;
//             b.vr = 0;
//             b.active = true;
//         });

//         render();
//     }

//     /* ---------- Mouse ---------- */

//     const m = { x: -9999, y: -9999, vx: 0, vy: 0, has: false };

//     function onMove(e) {
//         const x = e.clientX - hostRect.left;
//         const y = e.clientY - hostRect.top;

//         if (m.has) {
//             m.vx = x - m.x;
//             m.vy = y - m.y;
//         }

//         m.x = x;
//         m.y = y;
//         m.has = true;
//     }

//     function onLeave() {
//         m.x = m.y = -9999;
//         m.has = false;
//         m.vx = 0;
//         m.vy = 0;
//     }

//     /* ---------- Poster dəyişmə ---------- */

//     function onPosterChange(e) {
//         if (!started || REDUCE_MOTION || OPT.slidePush <= 0) return;

//         const dir = (e.detail && e.detail.dir) || 1;

//         kick = {
//             dir,
//             t: 0,
//             seed: bodies.map(() => 0.7 + Math.random() * 0.6)
//         };
//     }

//     /* ---------- Fizika ---------- */

//     function step() {
//         tick++;

//         const floorY = H + fs * OPT.floorCut;

//         m.vx *= 0.85;
//         m.vy *= 0.85;

//         const sp = Math.min(Math.hypot(m.vx, m.vy), 40);

//         if (kick) {
//             kick.t++;
//             if (kick.t > OPT.slideFrames + bodies.length * OPT.slideStagger + 5) {
//                 kick = null;
//             }
//         }

//         for (let bi = 0; bi < bodies.length; bi++) {
//             const b = bodies[bi];

//             if (!b.active) {
//                 if (tick >= b.spawn) {
//                     b.active = true;
//                 } else {
//                     continue;
//                 }
//             }

//             b.vy += OPT.gravity * fs;

//             if (kick) {
//                 const order = kick.dir > 0 ? bodies.length - 1 - bi : bi;
//                 const lt = kick.t - order * OPT.slideStagger;

//                 if (lt > 0 && lt < OPT.slideFrames) {
//                     const e = Math.sin(Math.PI * lt / OPT.slideFrames);
//                     const sway = Math.cos(2 * Math.PI * lt / OPT.slideFrames);
//                     const k = kick.seed[bi];

//                     b.vx += -kick.dir * OPT.slidePush * fs * sway * k;
//                     b.vy -= OPT.slideLift * fs * e * k;
//                     b.vr += -kick.dir * (Math.random() - 0.3) * 0.15 * e;
//                 }
//             }

//             if (sp > 0.6) {
//                 const dx = b.x - m.x;
//                 const dy = b.y - m.y;
//                 const d = Math.hypot(dx, dy) || 1;
//                 const rad = fs * OPT.mouseRadius;

//                 if (d < rad) {
//                     const f = Math.pow(1 - d / rad, 2) * (sp / 40);

//                     b.vx += (dx / d) * f * fs * OPT.push + m.vx * f * 0.05;
//                     b.vy +=
//                         (dy / d) * f * fs * OPT.push * 0.3 +
//                         m.vy * f * 0.03 -
//                         f * fs * OPT.lift;

//                     b.vr +=
//                         ((dx * m.vy - dy * m.vx) / (d * 40) +
//                             (Math.random() - 0.5)) *
//                         f *
//                         0.6;
//                 }
//             }

//             b.vx += (b.hx - b.x) * OPT.homePull;
//             b.vx *= 0.985;
//             b.vy *= 0.998;

//             const vmax = fs * OPT.maxSpeed;
//             b.vx = Math.max(-vmax, Math.min(vmax, b.vx));

//             const vrise = fs * OPT.maxRise;
//             if (b.vy < -vrise) b.vy = -vrise;

//             b.vr = Math.max(-4, Math.min(4, b.vr));

//             b.x += b.vx;
//             b.y += b.vy;
//             b.r += b.vr;
//             b.vr *= 0.985;

//             if (b.y + b.gb > floorY) {
//                 b.y = floorY - b.gb;
//                 if (b.vy > 0) b.vy = -b.vy * OPT.bounce;
//                 if (Math.abs(b.vy) < 0.6) b.vy = 0;

//                 b.vx *= 0.9;
//                 b.vr *= 0.9;
//                 b.vr += -b.r * 0.02;
//             }

//             const hw = b.w / 2;
//             if (b.x - hw < 0) {
//                 b.x = hw;
//                 b.vx = Math.abs(b.vx) * 0.4;
//             }
//             if (b.x + hw > W) {
//                 b.x = W - hw;
//                 b.vx = -Math.abs(b.vx) * 0.4;
//             }

//             if (b.y > b.R * 0.5) b.entered = true;
//             if (b.entered && b.y - b.R < -fs * 0.3) {
//                 b.y = -fs * 0.3 + b.R;
//                 b.vy = Math.abs(b.vy) * 0.3;
//             }
//         }

//         const E = OPT.letterBounce;
//         const ov = fs * OPT.letterOverlap;

//         for (let it = 0; it < 2; it++) {
//             for (let i = 0; i < bodies.length; i++) {
//                 const a = bodies[i];
//                 if (!a.active) continue;

//                 for (let j = i + 1; j < bodies.length; j++) {
//                     const c = bodies[j];
//                     if (!c.active) continue;

//                     const ra = a.r * Math.PI / 180;
//                     const rc = c.r * Math.PI / 180;

//                     const ca = Math.abs(Math.cos(ra));
//                     const sa = Math.abs(Math.sin(ra));
//                     const cc = Math.abs(Math.cos(rc));
//                     const sc = Math.abs(Math.sin(rc));

//                     const ahw = (a.iw * ca + a.ih * sa) / 2;
//                     const ahh = (a.iw * sa + a.ih * ca) / 2;
//                     const chw = (c.iw * cc + c.ih * sc) / 2;
//                     const chh = (c.iw * sc + c.ih * cc) / 2;

//                     const pa = inkCenter(a);
//                     const pc = inkCenter(c);

//                     const dx = pc.x - pa.x;
//                     const dy = pc.y - pa.y;

//                     const px = ahw + chw - Math.abs(dx) - ov;
//                     const py = ahh + chh - Math.abs(dy) - ov;

//                     if (px > 0 && py > 0) {
//                         if (px < py) {
//                             const s = dx < 0 ? -1 : 1;
//                             a.x -= s * px / 2;
//                             c.x += s * px / 2;

//                             const rel = (c.vx - a.vx) * s;
//                             if (rel < 0) {
//                                 const imp = -(1 + E) * rel / 2;
//                                 a.vx -= imp * s;
//                                 c.vx += imp * s;
//                             }
//                         } else {
//                             const s = dy < 0 ? -1 : 1;
//                             a.y -= s * py / 2;
//                             c.y += s * py / 2;

//                             const rel = (c.vy - a.vy) * s;
//                             if (rel < 0) {
//                                 const imp = -(1 + E) * rel / 2;
//                                 a.vy -= imp * s;
//                                 c.vy += imp * s;
//                             }
//                         }

//                         a.vr *= 0.95;
//                         c.vr *= 0.95;
//                     }
//                 }
//             }
//         }
//     }

//     function inkCenter(b) {
//         const a = b.r * Math.PI / 180;
//         const c = Math.cos(a);
//         const s = Math.sin(a);

//         return {
//             x: b.x + b.ox * c - b.oy * s,
//             y: b.y + b.ox * s + b.oy * c
//         };
//     }

//     /* ---------- Render ---------- */

//     function render() {
//         for (const b of bodies) {
//             b.el.style.transform =
//                 `translate3d(${(b.x - b.w / 2).toFixed(2)}px, ${(b.y - b.h / 2).toFixed(2)}px, 0) rotate(${b.r.toFixed(2)}deg)`;
//         }
//     }

//     function previewOpen() {
//         const p = document.getElementById('previewContainer');
//         return !!(p && p.classList.contains('active'));
//     }

//     let last = 0;
//     let acc = 0;

//     function loop(now) {
//         acc += Math.min(now - last, 50);
//         last = now;

//         if (!previewOpen()) {
//             while (acc >= STEP_MS) {
//                 step();
//                 acc -= STEP_MS;
//             }
//             render();
//         } else {
//             acc = 0;
//         }

//         requestAnimationFrame(loop);
//     }

//     /* ---------- Başlatma ---------- */

//     function start() {
//         if (started) return;
//         started = true;

//         layout();

//         if (REDUCE_MOTION) {
//             placeStatic();
//             return;
//         }

//         drop();

//         if (!running) {
//             running = true;
//             addEventListener('pointermove', onMove, { passive: true });
//             document.documentElement.addEventListener('pointerleave', onLeave);

//             requestAnimationFrame(t => {
//                 last = t;
//                 loop(t);
//             });
//         }
//     }

//     function init() {
//         injectStyle();
//         build();
//         layout();

//         addEventListener('cinechord:reveal', start);
//         addEventListener('cinechord:posterchange', onPosterChange);

//         setTimeout(start, OPT.fallbackStart);

//         let rz;
//         addEventListener('resize', () => {
//             clearTimeout(rz);
//             rz = setTimeout(() => {
//                 layout();
//                 bodies.forEach(b => {
//                     b.x = Math.max(b.w / 2, Math.min(W - b.w / 2, b.x));
//                 });
//                 if (REDUCE_MOTION && started) placeStatic();
//             }, 120);
//         });

//         if (document.fonts) {
//             document.fonts.ready.then(() => layout());
//             if (document.fonts.addEventListener) {
//                 document.fonts.addEventListener('loadingdone', layout);
//             }
//         }
//     }

//     window.CineChordLetters = {
//         drop() {
//             if (started && !REDUCE_MOTION) {
//                 layout();
//                 drop();
//             }
//         },
//         options: OPT
//     };

//     if (document.readyState === 'loading') {
//         document.addEventListener('DOMContentLoaded', init);
//     } else {
//         init();
//     }
// })();