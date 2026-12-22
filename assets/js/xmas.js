/**
 * J.E.N.D.A. – vánoční motiv rozcestníku (22. 12. 2026 – 2. 1. 2027).
 *
 * Běží jen když skript v <head> nastaví <html data-season="xmas"> (podle data;
 * pro vyzkoušení mimo termín ?vanoce=1, vypnutí ?vanoce=0). Styly: assets/css/xmas.css.
 *
 *  - světelný řetěz s houpajícími se ozdobami pod hlavičkou,
 *  - padající vločky a třpytivé hvězdičky za obsahem (canvas, max. ~30 fps,
 *    jen když je stránka vidět; při prefers-reduced-motion jen statický obrázek),
 *  - sněhová závěj u spodní hrany, čepice na logu,
 *  - modál s přáním (sám vyskočí jednou za den, znovu ho otevře odkaz v hláškách maskota),
 *  - vánoční hlášky maskota (přes window.JENDA_EXTRA_MESSAGES v jenda.js).
 *
 * Funkčnost rozcestníku se nemění – vše je jen dekorace s pointer-events: none.
 * Načítat po jenda.js (bere si z něj kresbu maskota se santovskou čepicí).
 */
(function () {
    'use strict';

    var html = document.documentElement;
    if (html.getAttribute('data-season') !== 'xmas') return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var SEEN_KEY = 'jenda_xmas_2026_seen';   // datum, kdy se modál naposledy sám ukázal

    function isDark() { return html.getAttribute('data-mode') === 'dark'; }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function pick(arr, i) { return arr[i % arr.length]; }

    var STAR_PATH = 'M12 1.5l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 8.8l7.1-.7z';
    var SPARKLE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0c.8 6.2 2.8 9.2 12 12-9.2 2.8-11.2 5.8-12 12-.8-6.2-2.8-9.2-12-12C9.2 9.2 11.2 6.2 12 0z"/></svg>';

    // ---------- Ozdoby (SVG) ----------
    var BALL_COLORS = [
        ['#ef4444', '#991b1b'], ['#eab308', '#a16207'], ['#22c55e', '#166534'],
        ['#3b82f6', '#1e3a8a'], ['#e2e8f0', '#64748b'], ['#a855f7', '#6b21a8']
    ];
    var ornId = 0;
    function ball(c) {
        var id = 'xmas-b' + (ornId++);
        return '<svg viewBox="0 0 24 28" aria-hidden="true"><defs><radialGradient id="' + id + '" cx="35%" cy="38%" r="70%">' +
            '<stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".18" stop-color="' + c[0] + '"/>' +
            '<stop offset="1" stop-color="' + c[1] + '"/></radialGradient></defs>' +
            '<rect x="9" y="0" width="6" height="5" rx="1" fill="#cbd5e1" stroke="#94a3b8" stroke-width=".6"/>' +
            '<circle cx="12" cy="16" r="11" fill="url(#' + id + ')"/>' +
            '<path d="M3.5 13.5c5.5 2.4 11.5 2.4 17 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="1.5 2"/></svg>';
    }
    function star() {
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR_PATH + '" fill="#facc15" stroke="#ca8a04" stroke-width="1" stroke-linejoin="round"/>' +
            '<path d="M12 5.5l1.5 3.6 3.9.3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1" stroke-linecap="round"/></svg>';
    }
    function bell() {
        return '<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M12 2c4.5 0 7 3.5 7 8.5 0 3.5 1.2 5.5 3 7H2c1.8-1.5 3-3.5 3-7C5 5.5 7.5 2 12 2z" fill="#eab308" stroke="#a16207" stroke-width="1"/>' +
            '<circle cx="12" cy="20.5" r="2.6" fill="#a16207"/><path d="M8 7.5c.8-1.8 2.2-2.8 4-3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/>' +
            '<path d="M7 17.5c2-1.6 3.6-3 5-3s3 1.4 5 3" fill="#dc2626"/></svg>';
    }
    function cane() {
        return '<svg viewBox="0 0 16 30" aria-hidden="true"><defs><pattern id="xmas-stripe" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
            '<rect width="5" height="5" fill="#fff"/><rect width="2.5" height="5" fill="#dc2626"/></pattern></defs>' +
            '<path d="M11 29V8.5a4.5 4.5 0 0 0-9 0" fill="none" stroke="#b91c1c" stroke-width="5.4" stroke-linecap="round"/>' +
            '<path d="M11 29V8.5a4.5 4.5 0 0 0-9 0" fill="none" stroke="url(#xmas-stripe)" stroke-width="4" stroke-linecap="round"/></svg>';
    }

    // ---------- Světelný řetěz a ozdoby pod hlavičkou ----------
    var header = document.querySelector('.main-header');
    var garland = null;
    var BULB_COLORS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#f97316', '#e879f9'];

    function buildGarland() {
        if (!header) return;
        if (!garland) {
            garland = document.createElement('div');
            garland.className = 'xmas-garland';
            garland.setAttribute('aria-hidden', 'true');
            header.appendChild(garland);
        }
        var W = header.clientWidth;
        if (!W) return;
        var n = Math.max(3, Math.round(W / 118));     // počet oblouků
        var step = W / n;
        var sag = 9;
        var d = 'M0 0';
        var parts = [];
        var bulbs = '';
        var b = 0;
        for (var i = 0; i < n; i++) {
            var x0 = i * step, x1 = x0 + step;
            d += ' Q' + (x0 + step / 2).toFixed(1) + ' ' + (2 * sag) + ' ' + x1.toFixed(1) + ' 0';
            // tři žárovky na oblouk (na křivce y = 4·sag·t·(1 − t))
            [0.22, 0.5, 0.78].forEach(function (t) {
                var x = x0 + step * t;
                var y = 4 * sag * t * (1 - t) - 3;
                var tilt = (0.5 - t) * -40;          // žárovky visí kolmo k provázku
                bulbs += '<span class="xmas-bulb" style="left:' + x.toFixed(1) + 'px;top:' + (y + 2).toFixed(1) + 'px;' +
                    '--bulb:' + pick(BULB_COLORS, b) + ';--tilt:' + tilt.toFixed(0) + 'deg;--delay:' + (-(b % 5) * 0.48).toFixed(2) + 's"></span>';
                b++;
            });
        }
        parts.push('<svg class="xmas-rope" viewBox="0 -3 ' + W.toFixed(0) + ' 24" preserveAspectRatio="none"><path d="' + d + '"/></svg>');
        parts.push(bulbs);

        // ozdoby visí v místech uchycení oblouků (bez krajních)
        var LENS = [16, 30, 10, 24, 36, 14, 26];
        var kinds = ['ball', 'star', 'ball', 'bell', 'ball', 'cane', 'ball'];
        for (var k = 1; k < n; k++) {
            var kind = pick(kinds, k - 1);
            var inner = kind === 'star' ? star() : kind === 'bell' ? bell() : kind === 'cane' ? cane() : ball(pick(BALL_COLORS, k));
            var size = kind === 'cane' ? 13 : kind === 'star' ? 22 : rand(19, 24);
            parts.push('<div class="xmas-ornament" style="left:' + (k * step).toFixed(1) + 'px;--len:' + pick(LENS, k) + 'px;--size:' + size.toFixed(0) + 'px;' +
                '--dur:' + rand(2.8, 4.4).toFixed(2) + 's;--delay:' + (-rand(0, 4)).toFixed(2) + 's;--amp:' + rand(4, 8).toFixed(1) + 'deg">' +
                '<span class="xmas-string"></span>' + inner + '</div>');
        }
        garland.innerHTML = parts.join('');
    }

    // ---------- Logo: čepice + hvězdičky v hlavičce ----------
    var HAT_SVG = '<svg class="xmas-tile-hat" viewBox="0 0 32 26" aria-hidden="true">' +
        '<path d="M4 19C6 9 12 2 21 3c4 .5 6 4 7 9-2-2.5-4-3.5-6-3-1 4-1 7 0 10z" fill="#dc2626"/>' +
        '<path d="M21 3c4 .5 6 4 7 9-2-2.5-4-3.5-6-3" fill="#991b1b"/>' +
        '<path d="M9 8c2-3 5-4.5 8-4.5" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/>' +
        '<rect x="1.5" y="17" width="24" height="7" rx="3.5" fill="#fff" stroke="#e2e8f0" stroke-width=".8"/>' +
        '<circle cx="27.5" cy="13" r="3.8" fill="#fff" stroke="#e2e8f0" stroke-width=".8"/></svg>';

    function decorateHeader() {
        var tile = document.querySelector('.header-icon-tile');
        if (tile && !tile.querySelector('.xmas-tile-hat')) tile.insertAdjacentHTML('beforeend', HAT_SVG);
        if (!header || header.querySelector('.xmas-header-star')) return;
        var inner = header.querySelector('.header-inner') || header;
        if (getComputedStyle(inner).position === 'static') inner.style.position = 'relative';
        var spots = [[6, 22, 9], [18, 64, 7], [31, 30, 11], [46, 70, 6], [58, 18, 8], [72, 58, 10], [86, 26, 7]];
        spots.forEach(function (s, i) {
            var el = document.createElement('span');
            el.className = 'xmas-header-star';
            el.setAttribute('aria-hidden', 'true');
            el.style.cssText = 'left:' + s[0] + '%;top:' + s[1] + '%;--s:' + s[2] + 'px;--dur:' + (2.2 + (i % 3) * 0.7) + 's;--delay:' + (-i * 0.55) + 's';
            el.innerHTML = SPARKLE_SVG;
            inner.appendChild(el);
        });
    }

    // ---------- Sněhová závěj ----------
    function buildDrift() {
        var drift = document.createElement('div');
        drift.className = 'xmas-drift';
        drift.setAttribute('aria-hidden', 'true');
        // dvě vrstvy kopečků, roztažené na celou šířku
        drift.innerHTML = '<svg viewBox="0 0 1200 30" preserveAspectRatio="none">' +
            '<path class="xmas-drift-back" d="M0 14C60 6 110 8 170 13s120 1 190-4 140 2 200 7 110 0 170-6 140-1 200 6 120 2 170-3 70-3 100 0V30H0z"/>' +
            '<path class="xmas-drift-front" d="M0 20c80-7 150-6 230 0s140 4 210-3 150-4 230 3 140 5 210-1 150-6 220 0 80 4 100 3V30H0z"/>' +
            '</svg>';
        document.body.appendChild(drift);
    }

    // ---------- Vločky a hvězdičky (canvas) ----------
    function startSnow() {
        var canvas = document.createElement('canvas');
        canvas.className = 'xmas-snow';
        canvas.setAttribute('aria-hidden', 'true');
        var anchor = document.getElementById('bg-spotlight');
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(canvas, anchor.nextSibling);
        else document.body.insertBefore(canvas, document.body.firstChild);
        var ctx = canvas.getContext('2d');
        if (!ctx) return;

        var W = 0, H = 0, flakes = [], stars = [], t = 0;
        function makeFlake(top) {
            var r = Math.pow(Math.random(), 1.8) * 2.6 + 0.8;
            return {
                x: Math.random() * W,
                y: top ? -10 : Math.random() * H,
                r: r,
                vy: 0.35 + r * 0.33,
                phase: Math.random() * Math.PI * 2,
                amp: rand(0.3, 1.1),
                a: rand(0.55, 0.95),
                crystal: r > 2.4 && Math.random() < 0.6,
                rot: Math.random() * Math.PI
            };
        }
        function resize() {
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = window.innerWidth;
            H = window.innerHeight;
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            var count = Math.min(150, Math.round(W * H / 13000));
            flakes = [];
            for (var i = 0; i < count; i++) flakes.push(makeFlake(false));
            var sc = Math.min(28, Math.round(W * H / 60000));
            stars = [];
            for (var j = 0; j < sc; j++) {
                stars.push({ x: Math.random() * W, y: Math.random() * H * 0.85, s: rand(3, 7), sp: rand(0.6, 1.6), ph: Math.random() * 6.3 });
            }
        }
        function drawCrystal(f, fill, stroke) {
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.rotate(f.rot);
            ctx.strokeStyle = fill;
            ctx.lineWidth = 1;
            ctx.beginPath();
            var R = f.r * 2.2;
            for (var k = 0; k < 6; k++) {
                var ang = k * Math.PI / 3;
                var cx = Math.cos(ang), sy = Math.sin(ang);
                ctx.moveTo(0, 0);
                ctx.lineTo(cx * R, sy * R);
                // malé větvičky
                var bx = cx * R * 0.55, by = sy * R * 0.55;
                ctx.moveTo(bx, by);
                ctx.lineTo(bx + Math.cos(ang + 0.7) * R * 0.32, by + Math.sin(ang + 0.7) * R * 0.32);
                ctx.moveTo(bx, by);
                ctx.lineTo(bx + Math.cos(ang - 0.7) * R * 0.32, by + Math.sin(ang - 0.7) * R * 0.32);
            }
            if (stroke) {
                ctx.strokeStyle = stroke;
                ctx.lineWidth = 2.2;
                ctx.stroke();
                ctx.strokeStyle = fill;
                ctx.lineWidth = 1;
            }
            ctx.stroke();
            ctx.restore();
        }
        function sparkle(x, y, s) {
            ctx.beginPath();
            ctx.moveTo(x, y - s);
            ctx.quadraticCurveTo(x + s * 0.12, y - s * 0.12, x + s, y);
            ctx.quadraticCurveTo(x + s * 0.12, y + s * 0.12, x, y + s);
            ctx.quadraticCurveTo(x - s * 0.12, y + s * 0.12, x - s, y);
            ctx.quadraticCurveTo(x - s * 0.12, y - s * 0.12, x, y - s);
            ctx.fill();
        }
        function draw(move) {
            var dark = isDark();
            ctx.clearRect(0, 0, W, H);
            // hvězdičky
            ctx.fillStyle = dark ? 'rgb(254, 243, 199)' : 'rgb(234, 179, 8)';
            for (var j = 0; j < stars.length; j++) {
                var st = stars[j];
                var tw = 0.5 + 0.5 * Math.sin(t * st.sp * 0.09 + st.ph);
                ctx.globalAlpha = (dark ? 0.15 : 0.1) + tw * (dark ? 0.75 : 0.6);
                sparkle(st.x, st.y, st.s * (0.6 + tw * 0.4));
            }
            // vločky – na světlém pozadí bílé s jemným modrým obrysem, aby byly vidět i na bílé
            var fill = 'rgb(255, 255, 255)';
            var stroke = dark ? null : 'rgba(110, 150, 200, 0.45)';
            for (var i = 0; i < flakes.length; i++) {
                var f = flakes[i];
                if (move) {
                    f.y += f.vy;
                    f.x += Math.sin(t * 0.03 + f.phase) * f.amp * 0.6;
                    f.rot += 0.01;
                    if (f.y > H + 8) { flakes[i] = makeFlake(true); continue; }
                    if (f.x > W + 8) f.x = -8;
                    else if (f.x < -8) f.x = W + 8;
                }
                ctx.globalAlpha = f.a;
                if (f.crystal) {
                    drawCrystal(f, fill, stroke);
                } else {
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                    ctx.fillStyle = fill;
                    ctx.fill();
                    if (stroke) {
                        ctx.strokeStyle = stroke;
                        ctx.lineWidth = 0.8;
                        ctx.stroke();
                    }
                }
            }
            ctx.globalAlpha = 1;
        }

        resize();
        var resizeTimer = null;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () { resize(); if (reduceMotion) draw(false); }, 150);
        });

        if (reduceMotion) {
            draw(false);
            // přepnutí světlý/tmavý režim změní barvy hvězdiček
            new MutationObserver(function () { draw(false); }).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
            return;
        }

        // smyčka max. ~30 fps, jen když je stránka vidět
        var last = 0, raf = null;
        function frame(now) {
            raf = requestAnimationFrame(frame);
            if (now - last < 33) return;
            last = now;
            t++;
            draw(true);
        }
        function run() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
        function stop() { if (raf) cancelAnimationFrame(raf); raf = null; }
        document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else run(); });
        run();
    }

    // ---------- Modál s přáním ----------
    var TREE = [
        '......Y......',
        '.....YYY.....',
        '......G......',
        '.....GGg.....',
        '....GrGGg....',
        '...GGGGGbg...',
        '.....GGg.....',
        '....GGGyg....',
        '...GbGGGGg...',
        '..GGGGGrGGg..',
        '....GGGGg....',
        '...GyGGGGg...',
        '..GGGGbGGGg..',
        '.GrGGGGGGyGg.',
        'GGGGGGGGGGGGg',
        '.....TTt.....',
        '.....TTt.....'
    ];
    var TREE_COLORS = { G: '#16a34a', g: '#166534', Y: '#facc15', r: '#ef4444', b: '#60a5fa', y: '#fde047', T: '#92400e', t: '#78350f' };

    function treeSvg() {
        var out = [];
        TREE.forEach(function (row, y) {
            row.split('').forEach(function (ch, x) {
                if (ch === '.') return;
                var cls = (ch === 'r' || ch === 'b' || ch === 'y') ? ' class="xl"' : (ch === 'Y' ? ' class="xstar"' : '');
                out.push('<rect' + cls + ' x="' + x + '" y="' + y + '" width="1" height="1" fill="' + TREE_COLORS[ch] + '"/>');
            });
        });
        return '<svg class="xmas-tree" viewBox="0 0 13 17" shape-rendering="crispEdges" aria-hidden="true">' + out.join('') + '</svg>';
    }

    function sceneHtml() {
        var s = '<div class="xmas-scene" aria-hidden="true"><div class="xmas-moon"></div>';
        var i;
        for (i = 0; i < 26; i++) {
            s += '<span class="xmas-sky-star" style="left:' + rand(2, 98).toFixed(1) + '%;top:' + rand(4, 55).toFixed(1) + '%;' +
                '--dur:' + rand(2, 4.5).toFixed(2) + 's;--delay:' + (-rand(0, 4)).toFixed(2) + 's;' +
                (Math.random() < 0.3 ? 'width:2px;height:2px;' : '') + '"></span>';
        }
        for (i = 0; i < 42; i++) {
            var size = rand(2, 5.5);
            s += '<span class="xmas-flake" style="left:' + rand(0, 100).toFixed(1) + '%;--s:' + size.toFixed(1) + 'px;' +
                '--o:' + rand(0.5, 0.95).toFixed(2) + ';--dur:' + rand(5, 10).toFixed(2) + 's;--delay:' + (-rand(0, 10)).toFixed(2) + 's;' +
                '--sway:' + rand(6, 16).toFixed(0) + 'px"></span>';
        }
        s += '<svg class="xmas-hills" viewBox="0 0 540 64" preserveAspectRatio="none">' +
            '<path d="M0 30C70 14 140 12 220 24s150 16 220 2 80-8 100-6V64H0z" fill="#dbe7f5"/>' +
            '<path d="M0 44c90-14 170-14 260-2s170 10 280-4V64H0z" fill="#ffffff"/></svg>';
        s += treeSvg();
        var art = window.JENDA_MASCOT_ART;
        if (art) s += '<div class="xmas-mascot"><svg viewBox="0 0 20 28" shape-rendering="crispEdges">' + art + '</svg></div>';
        s += '<div class="xmas-gifts"><span class="xmas-gift" style="--w:30px;--h:26px;--c:#dc2626;--r:#fde047"></span>' +
            '<span class="xmas-gift" style="--w:22px;--h:18px;--c:#16a34a;--r:#fecaca"></span>' +
            '<span class="xmas-gift" style="--w:26px;--h:32px;--c:#2563eb;--r:#f8fafc"></span></div>';
        s += '<div class="xmas-hoho">Ho ho ho!</div>';
        return s + '</div>';
    }

    function isNewYear() {
        var d = new Date();
        return d.getFullYear() >= 2027;
    }

    var modal = null, lastFocus = null;
    function openModal() {
        if (modal) return;
        lastFocus = document.activeElement;
        modal = document.createElement('div');
        modal.className = 'xmas-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'xmas-title');
        var title = isNewYear()
            ? 'Šťastný nový rok 2027!<span class="xmas-title-sub">a ještě doznívající Vánoce</span>'
            : 'Veselé Vánoce!<span class="xmas-title-sub">a šťastný nový rok 2027</span>';
        modal.innerHTML =
            '<div class="xmas-card">' +
                '<button type="button" class="xmas-x" aria-label="Zavřít přání">&times;</button>' +
                sceneHtml() +
                '<div class="xmas-body">' +
                    '<div class="xmas-kicker">' + SPARKLE_SVG.replace('<svg ', '<svg width="11" height="11" ') + 'J.E.N.D.A. přeje' + SPARKLE_SVG.replace('<svg ', '<svg width="11" height="11" ') + '</div>' +
                    '<h2 class="xmas-title" id="xmas-title">' + title + '</h2>' +
                    '<p class="xmas-text">Díky za celý rok – za každý vyplněný protokol, zvalidovaný JVF i nahlášený nápad. ' +
                        'Ať jsou svátky klidné, plné pohody a bez chybových hlášek.</p>' +
                    '<p class="xmas-text">A v novém roce ať vám všechno sedí na centimetr, body se uloží napoprvé ' +
                        'a protokoly projdou kontrolou bez jediné připomínky.</p>' +
                    '<p class="xmas-sign">J.E.N.D.A. a GIS středisko Atomicon</p>' +
                    '<button type="button" class="xmas-ok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR_PATH + '" fill="currentColor"/></svg>' +
                        'Děkuju, krásné svátky!</button>' +
                '</div>' +
            '</div>';
        modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
        modal.querySelector('.xmas-x').addEventListener('click', closeModal);
        modal.querySelector('.xmas-ok').addEventListener('click', closeModal);
        document.body.appendChild(modal);
        document.documentElement.style.overflow = 'hidden';
        modal.querySelector('.xmas-ok').focus({ preventScroll: true });
    }
    function closeModal() {
        if (!modal || modal.classList.contains('is-closing')) return;
        var m = modal;
        m.classList.add('is-closing');
        setTimeout(function () {
            m.remove();
            if (modal === m) modal = null;
            document.documentElement.style.overflow = '';
            if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        }, reduceMotion ? 0 : 240);
    }
    document.addEventListener('keydown', function (e) {
        if (!modal) return;
        if (e.key === 'Escape') { e.stopPropagation(); closeModal(); }
        else if (e.key === 'Tab') {
            // fokus zůstává uvnitř modálu (dvě tlačítka)
            var f = modal.querySelectorAll('button');
            var first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    }, true);

    // odkaz „přání“ v hláškách maskota
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a.jenda-xmas-link');
        if (!a) return;
        e.preventDefault();
        openModal();
    });

    function todayKey() {
        var d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }
    function maybeAutoOpen() {
        if (location.hash === '#prohlidka') return;           // spouští se prohlídka
        var seen = null;
        try { seen = localStorage.getItem(SEEN_KEY); } catch (e) { /* bez úložiště */ }
        if (seen === todayKey()) return;
        try { localStorage.setItem(SEEN_KEY, todayKey()); } catch (e) { /* bez úložiště */ }
        setTimeout(openModal, 700);
    }

    // ---------- Vánoční hlášky maskota ----------
    function daysTo(month, day) {
        var now = new Date();
        var target = new Date(now.getFullYear(), month, day);
        var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        return Math.round((target - start) / 86400000);
    }
    // „zbývá 1 den“, „zbývají 2 dny“, „zbývá 5 dní“
    function zbyva(n) { return n === 1 ? 'zbývá 1 den' : (n >= 2 && n <= 4 ? 'zbývají ' + n + ' dny' : 'zbývá ' + n + ' dní'); }
    window.JENDA_EXTRA_MESSAGES = [
        function () {
            var d = new Date();
            if (d.getFullYear() >= 2027) return 'Šťastný nový rok 2027! Ať ti všechno sedí na centimetr.';
            var m = d.getMonth(), day = d.getDate();
            if (m === 11 && day < 24) return 'Ho ho ho! Do Štědrého dne ' + zbyva(daysTo(11, 24)) + '.';
            if (m === 11 && day === 24) return 'Dnes je Štědrý den! Ať ti Ježíšek nadělí, co sis přál.';
            if (m === 11 && day < 31) return 'Krásné svátky! Do Silvestra ' + zbyva(daysTo(11, 31)) + '.';
            return 'Dnes je Silvestr – ať se ti nový rok vydaří!';
        },
        function () { return 'Mám pro tebe vánoční <a href="#" class="jenda-xmas-link">přání</a>, chceš si ho přečíst?'; },
        function () { return 'Jak mi sluší čepice? Santa mi ji půjčil jen do 2. ledna.'; }
    ];

    // ---------- Start ----------
    function init() {
        decorateHeader();
        buildGarland();
        buildDrift();
        startSnow();
        var gTimer = null;
        window.addEventListener('resize', function () {
            clearTimeout(gTimer);
            gTimer = setTimeout(buildGarland, 150);
        });
        // šířka hlavičky se mění i při zavření / otevření panelu vpravo
        if (header && window.ResizeObserver) {
            var lastW = header.clientWidth;
            new ResizeObserver(function () {
                if (header.clientWidth !== lastW) { lastW = header.clientWidth; clearTimeout(gTimer); gTimer = setTimeout(buildGarland, 120); }
            }).observe(header);
        }
        maybeAutoOpen();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    // ruční otevření (např. z konzole)
    window.JENDA_XMAS_OPEN = openModal;
})();
