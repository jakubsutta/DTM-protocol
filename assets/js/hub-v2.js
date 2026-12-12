/* ==========================================================================
   J.E.N.D.A. – NOVÝ VZHLED (zkušební verze, „v2“)
   --------------------------------------------------------------------------
   Volba se ukládá do localStorage 'jenda_ui' ('v2' = nový vzhled, jinak původní).
   Skript v <head> podle ní nastaví <html data-ui="v2">; styly jsou v hub-v2.css.

   Původní vzhled: do hlavičky přidá jen tlačítko „Nový vzhled“.
   Nový vzhled: přestaví hlavičku a pravý panel ze stávajících prvků stránky
   (posílá je jinam, nic nekopíruje), takže veškerá logika rozcestníku
   (hledání, oblíbené, motiv, prohlídka, maskot) funguje beze změny.

   Další klíče v localStorage:
     jenda_v2_panel  'open' | 'closed'      – panel vpravo zobrazený / schovaný
     jenda_v2_tab    'tools' | 'fav' | 'look' – naposledy otevřená záložka panelu
     jenda_v2_accent barva zvýraznění (viz ACCENTS), bez klíče = terakota;
                     <html data-accent> nastavuje už skript v <head>

   Načítat až po jenda.js (maskot) a tour.js (prohlídka).
   ========================================================================== */
(function () {
    'use strict';

    var root = document.documentElement;
    var UI_KEY = 'jenda_ui';
    var PANEL_KEY = 'jenda_v2_panel';
    var TAB_KEY = 'jenda_v2_tab';
    var NARROW_MQ = window.matchMedia('(max-width: 1100px)');

    function read(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }
    function store(key, value) {
        try {
            if (value === null) localStorage.removeItem(key);
            else localStorage.setItem(key, value);
        } catch (e) { /* bez úložiště */ }
    }
    function switchUi(useV2) {
        store(UI_KEY, useV2 ? 'v2' : null);
        location.reload();
    }
    function el(tag, attrs, html) {
        var node = document.createElement(tag);
        if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
        if (html) node.innerHTML = html;
        return node;
    }

    var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    var ICON = {
        layout: '<svg ' + SVG + '><rect x="3" y="3" width="18" height="18" rx="3"></rect><path d="M3 9h18"></path><path d="M15 9v12"></path></svg>',
        search: '<svg ' + SVG + '><circle cx="11" cy="11" r="7.5"></circle><line x1="21" y1="21" x2="16.5" y2="16.5"></line></svg>',
        alert: '<svg ' + SVG + '><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
        panel: '<svg ' + SVG + '><rect x="3" y="3" width="18" height="18" rx="3"></rect><path d="M15 3v18"></path></svg>',
        collapse: '<svg ' + SVG + '><polyline points="13 17 18 12 13 7"></polyline><polyline points="6 17 11 12 6 7"></polyline></svg>',
        grid: '<svg ' + SVG + '><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect></svg>',
        list: '<svg ' + SVG + '><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>'
    };

    // Barvy zvýraznění: id → název a barva vzorku (světlá / tmavá verze); odstíny v hub-v2.css
    var ACCENTS = [
        { id: 'terracotta', name: 'Terakota', light: '#c96442', dark: '#d97757' },
        { id: 'orange', name: 'Oranžová', light: '#e0531f', dark: '#f2733f' },
        { id: 'red', name: 'Červená', light: '#c93b3b', dark: '#e06666' },
        { id: 'pink', name: 'Malinová', light: '#c2477a', dark: '#e07aa5' },
        { id: 'purple', name: 'Fialová', light: '#7c5cc4', dark: '#9b82e0' },
        { id: 'indigo', name: 'Indigo', light: '#4f5bd5', dark: '#8b93f0' },
        { id: 'blue', name: 'Modrá', light: '#2f6fd6', dark: '#5b93ea' },
        { id: 'sky', name: 'Azurová', light: '#0277b5', dark: '#38bdf8', darkOn: '#1f1e1d' },
        { id: 'teal', name: 'Tyrkysová', light: '#0f8a84', dark: '#3fb8b0', darkOn: '#1f1e1d' },
        { id: 'green', name: 'Zelená', light: '#2f8a57', dark: '#4fae7a' },
        { id: 'amber', name: 'Jantarová', light: '#b26b00', dark: '#e0a43a', darkOn: '#1f1e1d' },
        { id: 'graphite', name: 'Grafit', light: '#3d3d3a', dark: '#d6d5d0', darkOn: '#1f1e1d' }
    ];
    var ACCENT_KEY = 'jenda_v2_accent';

    var headerInner = document.querySelector('.main-header .header-inner');
    var tourBtn = document.getElementById('tour-start');

    // =========================================================================
    // Původní vzhled: jen tlačítko pro přepnutí
    // =========================================================================
    if (root.getAttribute('data-ui') !== 'v2') {
        if (!headerInner) return;
        var switchBtn = el('button', {
            type: 'button',
            'class': 'ui-switch-btn',
            title: 'Vyzkoušet nový vzhled rozcestníku (volba se uloží v prohlížeči, kdykoli jde vrátit)',
            'aria-label': 'Vyzkoušet nový vzhled rozcestníku'
        }, ICON.layout + '<span class="ui-switch-label">Nový vzhled</span>');
        switchBtn.addEventListener('click', function () { switchUi(true); });
        if (tourBtn && tourBtn.parentNode === headerInner) headerInner.insertBefore(switchBtn, tourBtn);
        else headerInner.appendChild(switchBtn);
        return;
    }

    // =========================================================================
    // Nový vzhled
    // =========================================================================
    try {
        buildV2();
    } finally {
        root.classList.add('v2-ready');
    }

    function buildV2() {
        var sidePanel = document.getElementById('side-panel');
        var panelHeader = sidePanel && sidePanel.querySelector('.panel-header');
        var panelBody = sidePanel && sidePanel.querySelector('.panel-body');
        if (!headerInner || !sidePanel || !panelHeader || !panelBody) return;

        var isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');

        // ---------------------------------------------------------------------
        // Hlavička: Hledat | Kontrola PDF | J.E.N.D.A. | Prohlídka | Panel
        // ---------------------------------------------------------------------
        var actions = el('div', { 'class': 'v2-actions' });

        // Hledání – tlačítko, po kliknutí se změní na pole (původní pole z panelu)
        var search = el('div', { 'class': 'v2-search' });
        var searchBtn = el('button', {
            type: 'button',
            'class': 'v2-hbtn v2-search-btn',
            title: 'Hledat nástroj (' + (isMac ? '⌘F' : 'Ctrl+F') + ')',
            'aria-label': 'Hledat nástroj'
        }, ICON.search + '<span class="v2-search-label">Hledat</span><kbd>' + (isMac ? '⌘F' : 'Ctrl F') + '</kbd>');
        var searchBox = el('div', { 'class': 'v2-search-box' });
        var panelSearch = panelHeader.querySelector('.panel-search-box');
        var searchCount = document.getElementById('search-count');
        var searchInput = document.getElementById('generator-search');
        if (panelSearch) searchBox.appendChild(panelSearch);
        if (searchCount) searchBox.appendChild(searchCount);
        if (searchInput) searchInput.placeholder = 'Hledat nástroj…';
        search.appendChild(searchBtn);
        search.appendChild(searchBox);
        actions.appendChild(search);

        function openSearch(focus) {
            search.classList.add('is-open');
            if (focus && searchInput) searchInput.focus();
        }
        function closeSearch(focusBtn) {
            search.classList.remove('is-open');
            if (focusBtn) searchBtn.focus();
        }
        searchBtn.addEventListener('click', function () { openSearch(true); });
        // Zavřít, když pole opustí fokus a je prázdné (s textem zůstane vidět, že se filtruje)
        search.addEventListener('focusout', function () {
            setTimeout(function () {
                if (!search.contains(document.activeElement) && searchInput && !searchInput.value) closeSearch(false);
            }, 0);
        });
        if (searchInput) {
            // Esc v prázdném poli → zavřít (s textem ho nejdřív vymaže původní obsluha)
            searchInput.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && !searchInput.value) {
                    e.preventDefault();
                    closeSearch(true);
                }
            });
        }
        // Ctrl/⌘+F: nejdřív pole ukázat, zaostří ho pak původní obsluha
        document.addEventListener('keydown', function (e) {
            if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === 'f') openSearch(false);
        }, true);

        // Upozornění (kontrola PDF, el. podpis) – místo pruhu v hlavičce tlačítko s rozbalovacím
        // oknem; text se přesune z původního .header-notice (ten zůstane skrytý)
        var noticeText = document.getElementById('notice-text');
        if (noticeText) {
            var notice = el('div', { 'class': 'v2-notice' });
            var noticeBtn = el('button', {
                type: 'button',
                'class': 'v2-hbtn v2-notice-btn',
                title: 'Kontrola PDF a elektronický podpis – komu předat',
                'aria-label': 'Kontrola PDF a elektronický podpis',
                'aria-expanded': 'false',
                'aria-controls': 'v2-notice-pop'
            }, ICON.alert + '<span class="v2-notice-label">Kontrola PDF</span>');
            var noticePop = el('div', { 'class': 'v2-notice-pop', id: 'v2-notice-pop', role: 'region', 'aria-label': 'Kontrola PDF a elektronický podpis' },
                '<div class="v2-notice-title">Kontrola PDF a el. podpis</div>');
            noticePop.appendChild(noticeText);
            notice.appendChild(noticeBtn);
            notice.appendChild(noticePop);
            actions.appendChild(notice);

            var setNotice = function (open, focusBtn) {
                notice.classList.toggle('is-open', open);
                noticeBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
                if (!open && focusBtn) noticeBtn.focus();
            };
            noticeBtn.addEventListener('click', function () {
                setNotice(!notice.classList.contains('is-open'), false);
            });
            document.addEventListener('click', function (e) {
                if (notice.classList.contains('is-open') && !notice.contains(e.target)) setNotice(false, false);
            });
            notice.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && notice.classList.contains('is-open')) {
                    e.preventDefault();
                    setNotice(false, true);
                }
            });
        }

        // J.E.N.D.A. – maskot z jenda.js; jeho záložka vlevo dole je v novém vzhledu skrytá
        var jRoot = document.querySelector('.jenda-root');
        var jTeaser = jRoot && jRoot.querySelector('.jenda-teaser');
        var jendaBtn = null;
        if (jRoot && jTeaser) {
            var face = jTeaser.querySelector('.jenda-teaser-face');
            jendaBtn = el('button', {
                type: 'button',
                'class': 'v2-hbtn v2-jenda-btn',
                title: 'J.E.N.D.A. – klikni a něco ti prozradím',
                'aria-label': 'Maskot J.E.N.D.A.',
                'aria-expanded': 'false'
            }, '<span class="v2-jenda-face">' + (face ? face.innerHTML : '') + '</span><span class="v2-jenda-label">J.E.N.D.A.</span>');
            actions.appendChild(jendaBtn);

            var placeJenda = function () {
                var r = jendaBtn.getBoundingClientRect();
                jRoot.style.top = Math.round(r.bottom + 8) + 'px';
                jRoot.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + 'px';
            };
            jendaBtn.addEventListener('click', function () {
                if (jRoot.classList.contains('is-open')) {
                    var x = jRoot.querySelector('.jenda-close');
                    if (x) x.click();
                } else {
                    placeJenda();
                    jTeaser.click();
                }
            });
            window.addEventListener('resize', function () {
                if (jRoot.classList.contains('is-open')) placeJenda();
            });
            new MutationObserver(function () {
                jendaBtn.setAttribute('aria-expanded', jRoot.classList.contains('is-open') ? 'true' : 'false');
            }).observe(jRoot, { attributes: true, attributeFilter: ['class'] });
        }

        if (tourBtn) actions.appendChild(tourBtn);

        var panelBtn = el('button', {
            type: 'button',
            'class': 'v2-hbtn v2-panel-btn',
            'aria-controls': 'side-panel'
        }, ICON.panel);
        actions.appendChild(panelBtn);
        headerInner.appendChild(actions);

        // ---------------------------------------------------------------------
        // Panel vpravo: záložky Nástroje / Oblíbené / Vzhled, schovatelný
        // ---------------------------------------------------------------------
        function isPanelOpen() { return !root.classList.contains('v2-panel-closed'); }
        function setPanel(open, persist) {
            root.classList.toggle('v2-panel-closed', !open);
            panelBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            var label = open ? 'Schovat panel' : 'Zobrazit panel';
            panelBtn.title = label;
            panelBtn.setAttribute('aria-label', label);
            // na úzkém okně je panel přes obsah – stav se neukládá (příště zase zavřený)
            if (persist && !NARROW_MQ.matches) store(PANEL_KEY, open ? 'open' : 'closed');
        }
        setPanel(isPanelOpen(), false);
        panelBtn.addEventListener('click', function () { setPanel(!isPanelOpen(), true); });

        var TABS = [
            { id: 'tools', label: 'Nástroje' },
            { id: 'fav', label: 'Oblíbené' },
            { id: 'look', label: 'Vzhled' }
        ];
        var tabList = el('div', { 'class': 'v2-tabs', role: 'tablist', 'aria-label': 'Panel' });
        var panes = {};
        var tabBtns = {};
        TABS.forEach(function (t) {
            var b = el('button', {
                type: 'button',
                'class': 'v2-tab',
                role: 'tab',
                id: 'v2-tab-' + t.id,
                'aria-controls': 'v2-pane-' + t.id,
                'aria-selected': 'false',
                tabindex: '-1'
            });
            b.textContent = t.label;
            b.addEventListener('click', function () { activateTab(t.id, true); });
            tabBtns[t.id] = b;
            tabList.appendChild(b);
            panes[t.id] = el('div', {
                'class': 'v2-pane' + (t.id === 'look' ? ' v2-look-pane' : ''),
                role: 'tabpanel',
                id: 'v2-pane-' + t.id,
                'aria-labelledby': 'v2-tab-' + t.id
            });
        });
        // šipky ←/→ mezi záložkami
        tabList.addEventListener('keydown', function (e) {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            var ids = TABS.map(function (t) { return t.id; });
            var i = ids.indexOf(currentTab) + (e.key === 'ArrowRight' ? 1 : -1);
            var next = ids[(i + ids.length) % ids.length];
            activateTab(next, true);
            tabBtns[next].focus();
        });

        var closeBtn = el('button', {
            type: 'button',
            'class': 'v2-panel-close',
            title: 'Schovat panel',
            'aria-label': 'Schovat panel'
        }, ICON.collapse);
        closeBtn.addEventListener('click', function () {
            setPanel(false, true);
            panelBtn.focus();
        });
        panelHeader.insertBefore(closeBtn, panelHeader.firstChild);
        panelHeader.insertBefore(tabList, closeBtn);

        // Nástroje: moduly, další nástroje, dashboard, novinky
        ['.panel-dtm-section', '.panel-katastr-section', '.panel-tools-section',
            '.panel-feedback-section', '.panel-changelog-section'].forEach(function (sel) {
            var s = panelBody.querySelector(sel);
            if (s) panes.tools.appendChild(s);
        });

        // Oblíbené
        var favSection = panelBody.querySelector('.panel-favorites-section');
        if (favSection) panes.fav.appendChild(favSection);

        // Vzhled: motiv + pozadí (původní nabídka, trvale rozbalená), zobrazení, verze
        var themePicker = document.getElementById('theme-picker');
        if (themePicker) {
            var themeSection = el('section', { 'class': 'panel-section' });
            themeSection.appendChild(themePicker);
            panes.look.appendChild(themeSection);
        }

        // Barva zvýraznění: tlačítka, ikony a akcenty rozhraní (karty nástrojů zůstávají)
        var accentSection = el('section', { 'class': 'panel-section' },
            '<div class="v2-section-title" id="v2-accent-title">Barva zvýraznění</div>' +
            '<div class="v2-accent-grid" role="radiogroup" aria-labelledby="v2-accent-title"></div>' +
            '<p class="v2-accent-name"></p>');
        var accentGrid = accentSection.querySelector('.v2-accent-grid');
        var accentName = accentSection.querySelector('.v2-accent-name');
        var accentBtns = ACCENTS.map(function (a) {
            var b = el('button', {
                type: 'button',
                'class': 'v2-accent-opt',
                role: 'radio',
                'data-accent': a.id,
                title: a.name,
                'aria-label': a.name
            });
            b.addEventListener('click', function () { setAccent(a.id, true); });
            accentGrid.appendChild(b);
            return b;
        });
        function currentAccent() { return root.getAttribute('data-accent') || 'terracotta'; }
        function paintSwatches() {
            var dark = root.getAttribute('data-mode') === 'dark';
            ACCENTS.forEach(function (a, i) {
                accentBtns[i].style.setProperty('--swatch', dark ? a.dark : a.light);
                accentBtns[i].style.setProperty('--swatch-on', dark && a.darkOn ? a.darkOn : '#ffffff');
            });
        }
        function setAccent(id, persist) {
            if (id === 'terracotta') root.removeAttribute('data-accent');
            else root.setAttribute('data-accent', id);
            ACCENTS.forEach(function (a, i) {
                var on = a.id === id;
                accentBtns[i].setAttribute('aria-checked', on ? 'true' : 'false');
                accentBtns[i].setAttribute('tabindex', on ? '0' : '-1');
                if (on) accentName.textContent = a.name;
            });
            if (persist) store(ACCENT_KEY, id === 'terracotta' ? null : id);
        }
        // šipky mezi barvami
        accentGrid.addEventListener('keydown', function (e) {
            var step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            var ids = ACCENTS.map(function (a) { return a.id; });
            var i = (ids.indexOf(currentAccent()) + step + ids.length) % ids.length;
            setAccent(ids[i], true);
            accentBtns[i].focus();
        });
        paintSwatches();
        setAccent(currentAccent(), false);
        new MutationObserver(paintSwatches).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
        panes.look.appendChild(accentSection);

        var viewToggle = document.getElementById('view-mode-toggle');
        var layout = document.getElementById('dashboard-layout');
        if (viewToggle && layout) {
            var viewSection = el('section', { 'class': 'panel-section' },
                '<div class="v2-section-title">Zobrazení nástrojů</div>' +
                '<div class="v2-segment" role="radiogroup" aria-label="Zobrazení nástrojů">' +
                    '<button type="button" role="radio" data-view="grid">' + ICON.grid + 'Karty</button>' +
                    '<button type="button" role="radio" data-view="list">' + ICON.list + 'Seznam</button>' +
                '</div>');
            var viewBtns = viewSection.querySelectorAll('[data-view]');
            var syncView = function () {
                var mode = layout.classList.contains('view-compact-list') ? 'list' : 'grid';
                Array.prototype.forEach.call(viewBtns, function (b) {
                    b.setAttribute('aria-checked', b.getAttribute('data-view') === mode ? 'true' : 'false');
                });
            };
            Array.prototype.forEach.call(viewBtns, function (b) {
                b.addEventListener('click', function () {
                    // původní přepínač střídá režimy a ukládá volbu
                    if (b.getAttribute('aria-checked') !== 'true') viewToggle.click();
                });
            });
            new MutationObserver(syncView).observe(layout, { attributes: true, attributeFilter: ['class'] });
            syncView();
            panes.look.appendChild(viewSection);
        }

        var versionSection = el('section', { 'class': 'panel-section' },
            '<div class="v2-section-title">Verze vzhledu</div>' +
            '<p class="v2-version-text">Používáš nový vzhled (zkušební verze). Volba je uložená jen v tomto prohlížeči.</p>' +
            '<button type="button" class="v2-revert-btn">Vrátit původní vzhled</button>');
        versionSection.querySelector('.v2-revert-btn').addEventListener('click', function () { switchUi(false); });
        panes.look.appendChild(versionSection);

        TABS.forEach(function (t) { panelBody.appendChild(panes[t.id]); });

        // Náhledy pozadí se stáhnou až při prvním otevření záložky Vzhled
        var thumbsLoaded = false;
        function loadThumbs() {
            if (thumbsLoaded) return;
            thumbsLoaded = true;
            document.querySelectorAll('#theme-menu img[data-src]').forEach(function (img) {
                img.src = img.getAttribute('data-src');
                img.removeAttribute('data-src');
            });
        }

        var currentTab = null;
        function activateTab(id, persist) {
            if (!panes[id]) id = 'tools';
            currentTab = id;
            TABS.forEach(function (t) {
                var on = t.id === id;
                panes[t.id].classList.toggle('is-active', on);
                tabBtns[t.id].setAttribute('aria-selected', on ? 'true' : 'false');
                tabBtns[t.id].setAttribute('tabindex', on ? '0' : '-1');
            });
            if (id === 'look') loadThumbs();
            panelBody.scrollTop = 0;
            if (persist) store(TAB_KEY, id);
        }
        activateTab(read(TAB_KEY) || 'tools', false);

        // Úzké okno: panel je přes obsah → klik vedle nebo Esc ho zavře
        document.addEventListener('click', function (e) {
            if (!NARROW_MQ.matches || !isPanelOpen() || root.classList.contains('tour-active')) return;
            if (sidePanel.contains(e.target) || panelBtn.contains(e.target)) return;
            if (!document.body.contains(e.target)) return; // prvek mezitím zmizel (přestavba seznamu)
            setPanel(false, false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && NARROW_MQ.matches && isPanelOpen() && sidePanel.contains(document.activeElement)) {
                setPanel(false, false);
                panelBtn.focus();
            }
        });

        // ---------------------------------------------------------------------
        // Oblíbené: k ikonám doplnit název a barvu karty
        // ---------------------------------------------------------------------
        var favGrid = document.getElementById('panel-favorites-grid');
        function decorateFavorites() {
            if (!favGrid) return;
            favGrid.querySelectorAll('.panel-fav-item').forEach(function (item) {
                if (!item.querySelector('.v2-fav-name')) {
                    var name = el('span', { 'class': 'v2-fav-name' });
                    name.textContent = item.getAttribute('title') || '';
                    item.appendChild(name);
                }
                var card = null;
                var href = item.getAttribute('href');
                document.querySelectorAll('.card[href]').forEach(function (c) {
                    if (!card && c.getAttribute('href') === href) card = c;
                });
                if (card) {
                    var cs = getComputedStyle(card);
                    item.style.setProperty('--c', cs.getPropertyValue('--c').trim());
                    item.style.setProperty('--bg', cs.getPropertyValue('--bg').trim());
                }
            });
        }
        if (favGrid) {
            new MutationObserver(decorateFavorites).observe(favGrid, { childList: true });
            decorateFavorites();
        }
        // barvy karet se v tmavém režimu mírně liší
        new MutationObserver(decorateFavorites).observe(root, { attributes: true, attributeFilter: ['data-mode'] });

        // ---------------------------------------------------------------------
        // Prohlídka (tour.js): před krokem ukázat správnou záložku / panel,
        // po skončení vrátit panel do původního stavu
        // ---------------------------------------------------------------------
        var tourSnapshot = null;
        window.jendaTourReveal = function (sel) {
            if (!sel) return;
            var list = document.querySelectorAll(sel);
            var inPanel = false, paneId = null;
            for (var i = 0; i < list.length; i++) {
                if (!sidePanel.contains(list[i])) continue;
                inPanel = true;
                // přednost má prvek v záložce (např. '.panel-header-controls, .v2-look-pane')
                var pane = list[i].closest('.v2-pane');
                if (pane) { paneId = pane.id.replace('v2-pane-', ''); break; }
            }
            if (!inPanel) return;
            if (!tourSnapshot) tourSnapshot = { open: isPanelOpen(), tab: currentTab };
            if (!isPanelOpen()) setPanel(true, false);
            if (paneId && paneId !== currentTab) activateTab(paneId, false);
        };
        new MutationObserver(function () {
            if (!root.classList.contains('tour-active') && tourSnapshot) {
                setPanel(tourSnapshot.open, false);
                activateTab(tourSnapshot.tab, false);
                tourSnapshot = null;
            }
        }).observe(root, { attributes: true, attributeFilter: ['class'] });
    }
})();
