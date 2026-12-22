/* ==========================================================================
   Prohlídka rozcestníku J.E.N.D.A. – interaktivní návod krok za krokem
   --------------------------------------------------------------------------
   Spouští se tlačítkem #tour-start v hlavičce. Každý krok zvýrazní prvek
   stránky („reflektor“ = rámeček s ztmaveným okolím) a ukáže bublinu
   s popisem a tlačítky Zpět / Další / Přeskočit.
   Ovládání klávesnicí: ← → (Enter = další), Esc = ukončit.
   Kroky, jejichž prvek není vidět (např. skrytý vyhledáváním), se přeskočí.
   ========================================================================== */
(function () {
    'use strict';

    var SEEN_KEY = 'jenda-tour-seen';

    // target: CSS selektor (bere se první viditelný) nebo null = bublina uprostřed
    // tools: [název, popis] – vypíše se jako seznam pod textem
    var STEPS = [
        {
            target: null,
            title: 'Ahoj, já jsem J.E.N.D.A.',
            text: 'Provedu tě rozcestníkem nástrojů – co je kde a k čemu to slouží. ' +
                  'Prohlídku můžeš kdykoli přeskočit a pustit si ji znovu tlačítkem <b>Prohlídka</b> v hlavičce.'
        },
        {
            target: '.header-notice, .v2-notice-btn',
            title: 'Upozornění',
            text: 'Hotové PDF vždy předej ke kontrole – komu, najdeš tady. Po najetí na jméno se ukáže e‑mail, kliknutím rovnou napíšeš zprávu.'
        },
        {
            target: '#columns-wrapper',
            title: 'Nástroje v sekcích',
            text: 'Nástroje jsou rozdělené do 8 sekcí. Kliknutím na kartu se nástroj otevře v nové záložce.',
            pad: 4
        },
        {
            target: '.column:nth-child(1)',
            title: '1) Protokoly, validace, JVF',
            tools: [
                ['Protokol o vložení DTM', 'generátor protokolu o vložení dat do DTM'],
                ['Protokol o validaci JVF', 'generátor protokolu o validaci JVF dat'],
                ['Předávací protokol', 'generátor protokolu při odeslání produktu obci'],
                ['Předávací protokol pro tisk', 'v případě odeslání tištěného protokolu'],
                ['JVF Validátor', 'kompletní validace JVF, generuje CSV do Protokolu o validaci'],
                ['JVF DUI', 'doplňuje Doprovodný uzel informací do JVF']
            ]
        },
        {
            target: '.column:nth-child(2)',
            title: '2) Tabulky, Karty, Kalendář',
            tools: [
                ['Technické karty', 'generátor tech. karet, pro atypické případy'],
                ['Export tabulek', 'generátor tabulek, pro atypické případy'],
                ['Generátor kalendáře', 'kalendář na nástěnku (měsíční nebo čtvrtletní)']
            ]
        },
        {
            target: '.column:nth-child(3)',
            title: '3) Textové části pasportů',
            text: 'Generátory textových částí pasportu pro jednotlivé sítě (KOM, DZ, NDZ, KAN, VOD, VO, OR, HŘB, ZEL).',
            tools: [
                ['Aktualizace – univerzální', 'pro aktualizaci pasportu nebo univerzální pasport']
            ]
        },
        {
            target: '.column:nth-child(4)',
            title: '4) Data, Analytické nástroje',
            tools: [
                ['Dotčené parcely', 'nahraj SHP, dopočítá se pro něj seznam dotčených parcel do pasportu'],
                ['Obecní parcely', 'vlož výpis parcel z KN, vyexportuje se GeoJSON obecních parcel v obci'],
                ['Svažitost plochy', 'vytvoř plochu v mapě a dopočítej její svažitost z DMR'],
                ['Export vrstev SHP', 'šablona pro předání SHP dat obci, nahraj ZIP přímo z GISAdmin']
            ]
        },
        {
            target: '.column:nth-child(5)',
            title: '5) Propagace, tisk',
            tools: [
                ['Generátor letáku', 'zatím v plenkách; A5 lze poslat jako poděkování / nabídku s pasportem'],
                ['Adresa na obálku', 'generátor štítku na obálku'],
                ['Snímek webu/mockup', 'mockup pro vložený screen (Safari / Chrome / Android), např. do prezentace'],
                ['Newsletter IMG', 'spojí 2–4 snímky do jednoho obrázku se šikmými předěly, např. do newsletteru']
            ]
        },
        {
            target: '.column:nth-child(6)',
            title: '6) Databáze, Pomůcky',
            tools: [
                ['Seznam DZ', 'kompletní databáze všech DZ v ČR, včetně obrázků'],
                ['Info o obci', 'napiš obec a z registrů se vypíšou všechny dostupné informace a kontakty'],
                ['Metodika DTM', 'vylepšená Metodika DTM Wiki, i v „lidsky“ srozumitelné podobě s ukázkami'],
                ['GISAdmin Manuál IMG', 'generátor obrázků do Manuálu GISAdmin']
            ]
        },
        {
            target: '.column:nth-child(7)',
            title: '7) Ostatní, přání, obrázky',
            text: 'Přání, obrázky a další drobnosti mimo běžnou agendu.',
            tools: [
                ['Vánoční logo', 'logo GISAdmin / Atomicon s čepicí, vánočními motivy a přáním, export do PNG/PDF']
            ]
        },
        {
            target: '.column:nth-child(8)',
            title: '8) Experimentální nástroje',
            text: 'Nástroje ve vývoji (proto šedé ikony).',
            tools: [
                ['Generátor map', 'může nahradit QGIS pro generování map, včetně nahrání dat'],
                ['Prohlížeč 3D dat', 'prohlížeč 3D objektů ve stylu GISAdmin'],
                ['Generátor rychlé nápovědy', 'nahraj screenshot a rychle přidej šipku s popisem, např. do mailu'],
                ['Generátor banneru', 'banner s odkazem na GISAdmin obce pro umístění na web obce']
            ]
        },
        {
            target: '.column .column-header',
            title: 'Sbalení sekce',
            text: 'Kliknutím na záhlaví sekci sbalíš nebo rozbalíš. Rozložení zůstane uložené.'
        },
        {
            target: '.column .card',
            title: 'Karta nástroje',
            text: 'Po najetí myší se v rohu karty objeví hvězdička – přidá nástroj do <b>Oblíbených</b> v panelu.'
        },
        {
            target: '.panel-search-box, .v2-search-btn',
            title: 'Hledání',
            text: 'Filtruje karty podle názvu a popisu. Zkratka <b>Ctrl+F</b>.'
        },
        {
            target: '.panel-header-controls, .v2-look-pane',
            title: 'Zobrazení a vzhled',
            text: '<b>Seznam / Karty</b> přepíná kompaktní a dlaždicové zobrazení, <b>Vzhled</b> světlý / tmavý režim a pozadí.',
            textV2: 'Světlý / tmavý režim, pozadí a zobrazení <b>Karty / Seznam</b>. Tady se dá vrátit i původní vzhled rozcestníku.'
        },
        {
            target: '.panel-favorites-section',
            title: 'Oblíbené',
            text: 'Nástroje označené hvězdičkou – nejpoužívanější máš vždy po ruce.'
        },
        {
            target: '.panel-changelog-section',
            title: 'Novinky',
            text: 'Poslední změny v nástrojích. Kliknutím na záhlaví otevřeš celou historii.'
        },
        {
            target: '.panel-feedback-section',
            title: 'Dashboard',
            text: 'Našel jsi chybu nebo máš nápad na vylepšení? Zapiš ho do sdílené tabulky.'
        },
        {
            target: '.panel-tools-section',
            title: 'Další nástroje',
            text: 'Samostatné nástroje mimo rozcestník – pluginy do QGIS (JVF Import / Export, Azimut), CAD Viewer a výpočet výšky dle sklonu.'
        },
        {
            target: '.panel-dtm-section',
            title: 'Modul DTM',
            text: 'Mapový prohlížeč DTM s ortofotem a službami WMTS (DI, TI, ZPS).'
        },
        {
            target: '.panel-katastr-section',
            title: 'Modul Katastr',
            text: 'Mapa katastru nemovitostí: parcely, budovy, katastrální území, adresy a RÚIAN.'
        },
        {
            target: '.jenda-teaser, .jenda-figure, .v2-jenda-btn',
            title: 'Tady bydlím',
            text: 'Vlevo dole mě najdeš i mimo prohlídku. Klikni na mě a občas něco prozradím.',
            textV2: 'V hlavičce vedle hledání mě najdeš i mimo prohlídku. Klikni na mě a občas něco prozradím.'
        },
        {
            target: '#tour-start',
            title: 'To je vše',
            text: 'Prohlídku si můžeš kdykoli pustit znovu tímhle tlačítkem.'
        }
    ];

    var startBtn = document.getElementById('tour-start');
    if (!startBtn) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var overlay, spot, pop, titleEl, textEl, countEl, prevBtn, nextBtn, skipBtn;
    var steps = [], cur = 0, active = false, currentEl = null, rafId = 0, lastFocus = null;

    // Je prvek opravdu vidět (ne display:none, nenulová velikost)?
    function isVisible(el) {
        if (!el) return false;
        var r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return false;
        var cs = window.getComputedStyle(el);
        return cs.visibility !== 'hidden' && cs.display !== 'none';
    }

    function findTarget(sel) {
        if (!sel) return null;
        // nový vzhled (hub-v2.js): prvek může být ve schované záložce / zavřeném panelu
        if (window.jendaTourReveal) {
            try { window.jendaTourReveal(sel); } catch (e) { /* nevadí */ }
        }
        var list = document.querySelectorAll(sel);
        for (var i = 0; i < list.length; i++) {
            if (isVisible(list[i])) return list[i];
        }
        return null;
    }

    function build() {
        overlay = document.createElement('div');
        overlay.className = 'tour-overlay';
        overlay.innerHTML =
            '<div class="tour-spot" aria-hidden="true"></div>' +
            '<div class="tour-pop" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">' +
                '<div class="tour-pop-head">' +
                    '<span class="tour-mascot">' + (window.JENDA_MASCOT_SVG || '') + '</span>' +
                    '<span class="tour-heading">' +
                        '<span class="tour-count"></span>' +
                        '<span class="tour-title" id="tour-title"></span>' +
                    '</span>' +
                    '<button type="button" class="tour-close" aria-label="Ukončit prohlídku" title="Ukončit (Esc)">' +
                        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">' +
                            '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
                    '</button>' +
                '</div>' +
                '<div class="tour-body" id="tour-text"></div>' +
                '<div class="tour-foot">' +
                    '<button type="button" class="tour-skip">Přeskočit</button>' +
                    '<span class="tour-foot-right">' +
                        '<button type="button" class="tour-btn tour-prev">Zpět</button>' +
                        '<button type="button" class="tour-btn tour-next">Další</button>' +
                    '</span>' +
                '</div>' +
            '</div>';
        document.body.appendChild(overlay);

        spot = overlay.querySelector('.tour-spot');
        pop = overlay.querySelector('.tour-pop');
        titleEl = overlay.querySelector('.tour-title');
        textEl = overlay.querySelector('.tour-body');
        countEl = overlay.querySelector('.tour-count');
        prevBtn = overlay.querySelector('.tour-prev');
        nextBtn = overlay.querySelector('.tour-next');
        skipBtn = overlay.querySelector('.tour-skip');

        prevBtn.addEventListener('click', function () { go(cur - 1); });
        nextBtn.addEventListener('click', function () { go(cur + 1); });
        skipBtn.addEventListener('click', end);
        overlay.querySelector('.tour-close').addEventListener('click', end);
    }

    function start() {
        if (active) return;
        if (!overlay) build();
        // jen kroky, jejichž prvek je teď na stránce vidět
        steps = STEPS.filter(function (s) { return !s.target || findTarget(s.target); });
        if (!steps.length) return;

        active = true;
        lastFocus = document.activeElement;
        overlay.classList.add('is-open');
        document.documentElement.classList.add('tour-active');
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('resize', schedule);
        window.addEventListener('scroll', schedule, true);

        try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* nevadí */ }
        startBtn.classList.remove('tour-start-new');

        go(0);
    }

    function end() {
        if (!active) return;
        active = false;
        overlay.classList.remove('is-open');
        document.documentElement.classList.remove('tour-active');
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', schedule);
        window.removeEventListener('scroll', schedule, true);
        cancelAnimationFrame(rafId);
        clearMargins();
        currentEl = null;
        if (lastFocus && lastFocus.focus) {
            try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); }
        }
    }

    function go(i) {
        if (i < 0) return;
        if (i >= steps.length) { end(); return; }
        cur = i;
        var s = steps[i];
        clearMargins();

        currentEl = findTarget(s.target);
        if (s.target && !currentEl) { go(i + 1); return; } // prvek mezitím zmizel

        titleEl.textContent = s.title;
        // texty jsou pevně v kódu (STEPS), ne z uživatelského vstupu
        var text = (document.documentElement.getAttribute('data-ui') === 'v2' && s.textV2) || s.text;
        var html = text ? '<p>' + text + '</p>' : '';
        if (s.tools) {
            html += '<ul class="tour-tools">' + s.tools.map(function (t) {
                return '<li><span class="tour-tool-name">' + t[0] + '</span><span class="tour-tool-desc">' + t[1] + '</span></li>';
            }).join('') + '</ul>';
        }
        textEl.innerHTML = html;
        textEl.scrollTop = 0;
        countEl.textContent = 'Prohlídka · ' + (i + 1) + ' / ' + steps.length;
        prevBtn.disabled = i === 0;
        var last = i === steps.length - 1;
        nextBtn.textContent = last ? 'Dokončit' : 'Další';
        skipBtn.style.visibility = last ? 'hidden' : '';

        overlay.classList.toggle('is-centered', !currentEl);

        if (currentEl) {
            // přilepená hlavička nesmí zakrýt horní okraj prvku
            var header = document.querySelector('.main-header');
            var inHeader = header && header.contains(currentEl);
            var offset = (!inHeader && header) ? header.getBoundingClientRect().height + 12 : 12;
            currentEl.style.scrollMarginTop = offset + 'px';
            currentEl.style.scrollMarginBottom = '12px';
            currentEl.scrollIntoView({
                block: currentEl.offsetHeight > window.innerHeight * 0.6 ? 'start' : 'center',
                inline: 'nearest',
                behavior: reduceMotion ? 'auto' : 'smooth'
            });
        }
        // znovu přepočítat i po doběhnutí plynulého posunu
        position();
        setTimeout(position, 120);
        setTimeout(position, 420);

        try { nextBtn.focus({ preventScroll: true }); } catch (e) { nextBtn.focus(); }
    }

    function clearMargins() {
        if (currentEl) {
            currentEl.style.scrollMarginTop = '';
            currentEl.style.scrollMarginBottom = '';
        }
    }

    function schedule() {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(position);
    }

    function position() {
        if (!active) return;
        var vw = window.innerWidth, vh = window.innerHeight;
        var pw = pop.offsetWidth, ph = pop.offsetHeight;
        var gap = 14, margin = 12;

        if (!currentEl) {
            spot.style.cssText = 'top:' + (vh / 2) + 'px;left:' + (vw / 2) + 'px;width:0;height:0;';
            pop.style.left = Math.max(margin, (vw - pw) / 2) + 'px';
            pop.style.top = Math.max(margin, (vh - ph) / 2) + 'px';
            pop.removeAttribute('data-side');
            return;
        }

        var pad = steps[cur].pad != null ? steps[cur].pad : 6;
        var r = currentEl.getBoundingClientRect();
        // reflektor ořízneme na viewport (vysoké sekce přesahují obrazovku)
        var top = Math.max(r.top - pad, 4);
        var left = Math.max(r.left - pad, 4);
        var bottom = Math.min(r.bottom + pad, vh - 4);
        var right = Math.min(r.right + pad, vw - 4);
        var w = Math.max(right - left, 0), h = Math.max(bottom - top, 0);
        spot.style.cssText = 'top:' + top + 'px;left:' + left + 'px;width:' + w + 'px;height:' + h + 'px;';

        // bublina: preferovaně vpravo/vlevo vedle prvku, jinak pod/nad, jinak dovnitř dole
        var side, x, y;
        if (vw - right - gap >= pw + margin) {
            side = 'right'; x = right + gap; y = top;
        } else if (left - gap >= pw + margin) {
            side = 'left'; x = left - gap - pw; y = top;
        } else if (vh - bottom - gap >= ph + margin) {
            side = 'bottom'; x = left + w / 2 - pw / 2; y = bottom + gap;
        } else if (top - gap >= ph + margin) {
            side = 'top'; x = left + w / 2 - pw / 2; y = top - gap - ph;
        } else {
            side = 'inside'; x = left + w / 2 - pw / 2; y = bottom - ph - margin;
        }
        x = Math.min(Math.max(x, margin), vw - pw - margin);
        y = Math.min(Math.max(y, margin), vh - ph - margin);
        pop.style.left = x + 'px';
        pop.style.top = y + 'px';
        pop.setAttribute('data-side', side);
    }

    function onKey(e) {
        if (!active) return;
        if (e.key === 'Escape') { e.preventDefault(); end(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
        else if (e.key === 'Enter' && e.target === document.body) { e.preventDefault(); go(cur + 1); }
        else if (e.key === 'Tab') {
            // fokus držet uvnitř bubliny
            var f = Array.prototype.filter.call(pop.querySelectorAll('button'), function (b) {
                return !b.disabled && b.style.visibility !== 'hidden';
            });
            if (!f.length) return;
            var idx = f.indexOf(document.activeElement);
            e.preventDefault();
            var n = e.shiftKey ? (idx <= 0 ? f.length - 1 : idx - 1) : (idx + 1) % f.length;
            f[n].focus();
        }
    }

    startBtn.addEventListener('click', start);

    // nový uživatel: tlačítko jemně upozorní, že prohlídka existuje (nespouští se samo)
    try {
        if (!localStorage.getItem(SEEN_KEY)) startBtn.classList.add('tour-start-new');
    } catch (e) { /* localStorage nedostupný */ }

    // spuštění odkazem …/index.html#prohlidka
    if (location.hash === '#prohlidka') {
        window.addEventListener('load', function () { setTimeout(start, 300); });
    }
})();
