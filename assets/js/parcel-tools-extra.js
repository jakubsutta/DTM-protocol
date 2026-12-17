/* ==========================================================================
   Lišta nástrojů parcely – nabídky Analýza a Export (rozšíření parcel-tools.js)
   Načítá se hned za parcel-tools.js, před app.js modulu. Pracuje s celým výběrem parcel.
   Analýza: co je na parcele (stavby a adresy z RÚIAN), sousední parcely, odstup od hranice
   Export:  CSV (seznam parcel), lomové body (TXT), odkaz na parcelu
   Odkaz:   index.html?parcela=ID[,ID…] (ID parcely z RÚIAN) po otevření parcely vybere
   Geometrické výpočty: knihovna JSTS, načte se z CDN až při prvním použití.
   ========================================================================== */
(function () {
  "use strict";

  var util = ParcelTools.util;
  var formatNumber = util.formatNumber;
  var proto = ParcelTools.prototype;
  var JSTS_URL = "https://cdn.jsdelivr.net/npm/jsts@2.11.2/dist/jsts.min.js";
  var MAX_OFFSET = 500;       // největší odstup od hranice v metrech
  var MIN_OVERLAP = 0.5;      // menší překryv stavby s parcelou (m²) je jen nepřesnost hranic
  var MIN_SHARED = 0.3;       // kratší společná hranice (m) znamená dotyk jen rohem

  var BUILDING_TYPES = { 1: "č. p.", 2: "č. ev.", 3: "bez č. p. / č. ev." };
  var BUILDING_USES = {
    1: "průmyslový objekt", 2: "zemědělská usedlost", 3: "objekt k bydlení", 4: "objekt lesního hospodářství",
    5: "objekt občanské vybavenosti", 6: "bytový dům", 7: "rodinný dům", 8: "stavba pro rodinnou rekreaci",
    9: "stavba pro shromažďování většího počtu osob", 10: "stavba pro obchod", 11: "stavba ubytovacího zařízení",
    12: "stavba pro výrobu a skladování", 13: "zemědělská stavba", 14: "stavba pro administrativu",
    15: "stavba občanského vybavení", 16: "stavba technického vybavení", 17: "stavba pro dopravu", 18: "garáž",
    19: "jiná stavba", 20: "víceúčelová stavba", 21: "skleník", 22: "přehrada",
    23: "hráz přehrazující vodní tok nebo údolí", 24: "hráz k ochraně nemovitostí před zaplavením",
    25: "hráz ohrazující umělou vodní nádrž", 26: "jez", 27: "stavba k plavebním účelům",
    28: "vodní elektrárna", 29: "stavba odkaliště", 30: "rozestavěné jednotky"
  };

  var MENUS = [
    {
      key: "analysis", ga: "search", label: "Analýza", title: "Stavby na parcele, sousední parcely a odstup od hranice",
      icon: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/><path d="M8 11h6"/><path d="M11 8v6"/>',
      items: [
        ["buildings", "Co je na parcele", "stavby, adresy, zastavěná plocha"],
        ["neighbors", "Sousední parcely", "seznam s přidáním do výběru"],
        ["offset", "Odstup od hranice", "linie v zadané vzdálenosti"]
      ]
    },
    {
      key: "export", ga: "square-download", label: "Export", title: "Stažení vybraných parcel a odkaz",
      icon: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
      items: [
        ["csv", "Seznam parcel (CSV)", "pro Excel"],
        ["points", "Lomové body (TXT)", "souřadnice Y, X v S-JTSK"],
        ["link", "Kopírovat odkaz", "otevře modul s tímto výběrem"]
      ]
    }
  ];

  function esc(value) {
    return String(value === null || value === undefined ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ------------------------------------------------------------ geometrie (S-JTSK, metry)
  var jstsPromise = null;
  function loadJsts() {
    if (window.jsts) return Promise.resolve(window.jsts);
    if (!jstsPromise) {
      jstsPromise = new Promise(function (resolve, reject) {
        var script = document.createElement("script");
        script.src = JSTS_URL;
        script.onload = function () { resolve(window.jsts); };
        script.onerror = function () {
          jstsPromise = null;
          script.remove();
          reject(new Error("Nepodařilo se načíst knihovnu pro výpočty"));
        };
        document.head.appendChild(script);
      });
    }
    return jstsPromise;
  }

  // Vrcholy prstence s oblouky (bulge) → lomená čára s dostatečně hustými body
  function flattenRing(vertices) {
    var out = [];
    vertices.forEach(function (v, i) {
      out.push(v.p);
      if (!v.bulge) return;
      var b = vertices[(i + 1) % vertices.length].p, a = v.p;
      var angle = 4 * Math.atan(v.bulge);
      var k = (1 - v.bulge * v.bulge) / (4 * v.bulge);
      var cx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * k;
      var cy = (a[1] + b[1]) / 2 + (b[0] - a[0]) * k;
      var r = Math.hypot(a[0] - cx, a[1] - cy), start = Math.atan2(a[1] - cy, a[0] - cx);
      // Odchylka tětivy od oblouku nejvýš 5 mm
      var step = r > 0.01 ? 2 * Math.acos(1 - 0.005 / r) : 1;
      var n = Math.min(400, Math.max(2, Math.ceil(Math.abs(angle) / step)));
      for (var j = 1; j < n; j++) {
        var t = start + angle * j / n;
        out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
      }
    });
    out.push(out[0]);
    return out;
  }

  function signedArea(ring) {
    var sum = 0;
    for (var i = 0; i < ring.length - 1; i++) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
    return sum / 2;
  }

  // Prstence ArcGIS (vnější po směru hodin, díry opačně) → geometrie JSTS
  function toJsts(J, factory, rings) {
    var shells = [], holes = [];
    function linear(ring) {
      return factory.createLinearRing(ring.map(function (c) { return new J.geom.Coordinate(c[0], c[1]); }));
    }
    rings.forEach(function (ring) {
      if (ring.length < 4) return;
      (signedArea(ring) < 0 ? shells : holes).push(factory.createPolygon(linear(ring)).buffer(0));
    });
    var result = shells.reduce(function (acc, g) { return acc ? acc.union(g) : g; }, null);
    holes.forEach(function (h) { if (result) result = result.difference(h); });
    return result || factory.createPolygon();
  }

  // Geometrie JSTS → prstence (plochy i linie)
  function fromJsts(geom) {
    var rings = [];
    function coords(line) { return line.getCoordinates().map(function (c) { return [c.x, c.y]; }); }
    for (var i = 0; i < geom.getNumGeometries(); i++) {
      var g = geom.getGeometryN(i);
      if (g.isEmpty() || !g.getExteriorRing) continue;
      rings.push(coords(g.getExteriorRing()));
      for (var h = 0; h < g.getNumInteriorRing(); h++) rings.push(coords(g.getInteriorRingN(h)));
    }
    return rings;
  }

  // Převod S-JTSK → mapa: proj4 doplněný o místní odchylku od geometrie z ČÚZK,
  // aby odvozené linie přesně seděly na zobrazenou hranici
  function makeToLatLng(shape) {
    var dx = 0, dy = 0, pts = shape.points;
    pts.forEach(function (pt) {
      var ll = L.latLng(pt.latlng), w = proj4("EPSG:5514", "EPSG:4326", [-pt.y, -pt.x]);
      dx += (ll.lng - w[0]) / pts.length;
      dy += (ll.lat - w[1]) / pts.length;
    });
    return function (c) {
      var w = proj4("EPSG:5514", "EPSG:4326", [c[0], c[1]]);
      return [w[1] + dy, w[0] + dx];
    };
  }

  function arcgisPolygon(rings) {
    // ArcGIS chce vnější prstence po směru hodin; JSTS je vrací různě podle operace
    return JSON.stringify({ rings: rings, spatialReference: { wkid: 5514 } });
  }

  function orientRings(geom) {
    var rings = [];
    for (var i = 0; i < geom.getNumGeometries(); i++) {
      fromJsts(geom.getGeometryN(i)).forEach(function (ring, j) {
        var clockwise = signedArea(ring) < 0;
        rings.push(clockwise === (j === 0) ? ring : ring.slice().reverse());
      });
    }
    return rings;
  }

  // -------------------------------------------------------------- lišta a panel
  proto._menuHtml = function () {
    return MENUS.map(function (m) {
      return '<span class="parcel-tools-menu-wrap">' +
        '<button type="button" class="parcel-tools-btn" data-menu="' + m.key + '" aria-haspopup="true" aria-expanded="false" aria-label="' + m.label + '" title="' + m.title + '">' +
          util.iconHtml(m.icon, m.ga) + '<span>' + m.label + '</span>' +
          (window.JENDA_GA_ICON
            ? '<i class="ga-icon ga-icon-chevron-down parcel-tools-caret" aria-hidden="true"></i>'
            : '<svg class="parcel-tools-caret" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>') +
        '</button>' +
        '<div class="parcel-tools-menu" role="menu" aria-label="' + m.label + '" hidden>' +
          m.items.map(function (it) {
            return '<button type="button" role="menuitem" data-run="' + it[0] + '"><b>' + it[1] + '</b><small>' + it[2] + '</small></button>';
          }).join("") +
        '</div></span>';
    }).join("");
  };

  proto._initExtra = function () {
    var self = this, map = this.map;
    this.resultLayer = L.layerGroup().addTo(map);  // výsledky analýzy v mapě
    this.hoverLayer = L.layerGroup().addTo(map);   // zvýraznění řádku seznamu
    this.panelKind = null;
    this.offset = { distance: 2, side: "in" };

    var panel = L.DomUtil.create("section", "parcel-tools-panel", map.getContainer());
    panel.hidden = true;
    panel.innerHTML =
      '<header><h3></h3><button type="button" class="parcel-tools-btn" aria-label="Zavřít panel" title="Zavřít">' +
        util.iconHtml('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', "close") + '</button></header>' +
      '<div class="parcel-tools-panel-body"></div>';
    L.DomEvent.disableClickPropagation(panel);
    L.DomEvent.disableScrollPropagation(panel);
    // Překreslený seznam odpojí tlačítko z DOM a Leaflet by klik bral jako klik do mapy
    panel.addEventListener("click", function (e) { e.stopPropagation(); });
    this.panel = panel;
    this.panelTitle = panel.querySelector("h3");
    this.panelBody = panel.querySelector(".parcel-tools-panel-body");
    panel.querySelector("header button").addEventListener("click", function () { self.closePanel(); });

    this.bar.querySelectorAll("[data-menu]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") === "true";
        self._closeMenus();
        if (!open) self._openMenu(btn);
      });
    });
    this.bar.querySelectorAll("[data-run]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        self._closeMenus();
        self._run(btn.getAttribute("data-run"));
      });
    });
    this.bar.addEventListener("keydown", function (e) {
      var menu = e.target.closest(".parcel-tools-menu-wrap");
      if (!menu) return;
      var items = Array.prototype.slice.call(menu.querySelectorAll("[data-run]"));
      if (e.key === "Escape") {
        self._closeMenus();
        menu.querySelector("[data-menu]").focus();
      } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !menu.querySelector(".parcel-tools-menu").hidden) {
        var step = e.key === "ArrowDown" ? 1 : -1;
        items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
      } else {
        return;
      }
      // Šipky by jinak posouvaly mapu
      e.preventDefault();
      e.stopPropagation();
    });
    document.addEventListener("pointerdown", function (e) {
      if (!e.target.closest || !e.target.closest(".parcel-tools-menu-wrap")) self._closeMenus();
    });

    this._openFromUrl();
  };

  proto._openMenu = function (btn) {
    var menu = btn.nextElementSibling;
    btn.setAttribute("aria-expanded", "true");
    menu.hidden = false;
    menu.style.left = "0px";
    // Nabídka nesmí přesáhnout pravý okraj viditelné mapy
    var limit = this.map.getContainer().getBoundingClientRect().right - (this._covered || 0) - 8;
    var over = menu.getBoundingClientRect().right - limit;
    if (over > 0) menu.style.left = -over + "px";
  };

  proto._closeMenus = function () {
    this.bar.querySelectorAll("[data-menu]").forEach(function (btn) {
      btn.setAttribute("aria-expanded", "false");
      btn.nextElementSibling.hidden = true;
    });
  };

  proto._layoutExtra = function (top, right) {
    if (!this.panel) return;
    // Pod lištou vpravo; výška podle místa v mapě
    this.panel.style.top = top + (this.noteEl.hidden ? 0 : this.noteEl.offsetHeight + 5) + "px";
    this.panel.style.right = right + "px";
    this.panel.style.maxHeight = Math.max(140, this.map.getContainer().clientHeight - top - 60) + "px";
  };

  proto._run = function (action) {
    if (!this.isSelected()) return;
    if (action === "buildings" || action === "neighbors" || action === "offset") this.openPanel(action);
    else if (action === "link") this._copyLink();
    else this._export(action);
  };

  // Otevřený panel = aktivní tlačítko Analýza
  proto._showPanel = function (visible) {
    this.panel.hidden = !visible;
    this.bar.querySelector('[data-menu="analysis"]').classList.toggle("is-active", visible);
  };

  proto.openPanel = function (kind) {
    this.panelKind = kind;
    this._showPanel(true);
    this.panelTitle.textContent = { buildings: "Co je na parcele", neighbors: "Sousední parcely", offset: "Odstup od hranice" }[kind];
    if (this.options.onToolEnabled) this.options.onToolEnabled();
    this._layout();
    this._updatePanel();
  };

  proto.closePanel = function () {
    this.panelKind = null;
    this._showPanel(false);
    this.resultLayer.clearLayers();
    this.hoverLayer.clearLayers();
    this._panelToken = null;
  };

  // Změna výběru: přepočítat otevřený panel
  proto._onSelection = function () {
    if (!this.panelKind) return;
    if (!this.isSelected()) {
      // Klik na jinou parcelu výběr nejdřív zruší a pak nastaví znovu – panel počká
      this.resultLayer.clearLayers();
      this.hoverLayer.clearLayers();
      this._panelToken = null;
      this._showPanel(false);
      return;
    }
    this._showPanel(true);
    // Přidání souseda ze seznamu nesmí seznam přeskládat pod rukou
    if (this.panelKind === "neighbors" && this.neighbors && this.neighbors.selection === this.selectionId) {
      this._renderNeighbors();
      return;
    }
    this._updatePanel();
  };

  proto._updatePanel = function () {
    var self = this, kind = this.panelKind, token = {};
    this._panelToken = token;
    this.resultLayer.clearLayers();
    this.hoverLayer.clearLayers();
    this.neighbors = null;
    if (kind === "offset") this._renderOffsetForm();
    else this.panelBody.innerHTML = '<p class="parcel-tools-muted">Načítám z RÚIAN…</p>';

    var job = { buildings: this._computeBuildings, neighbors: this._computeNeighbors, offset: this._computeOffset }[kind];
    this._getUnion().then(function (ctx) {
      // Mezitím se změnil výběr nebo panel
      if (self._panelToken !== token) return;
      return job.call(self, ctx, function () { return self._panelToken === token; });
    }).catch(function (err) {
      console.warn("Chyba analýzy parcely:", err);
      if (self._panelToken !== token) return;
      var target = kind === "offset" ? self.panelBody.querySelector("output") : self.panelBody;
      target.innerHTML = '<p class="parcel-tools-muted">Údaje se nepodařilo načíst. ' + esc(err.message || "") + '</p>' +
        '<button type="button" class="parcel-tools-link" data-retry>Zkusit znovu</button>';
      target.querySelector("[data-retry]").addEventListener("click", function () { self._updatePanel(); });
    });
  };

  // Sloučená plocha vybraných parcel v S-JTSK
  proto._getUnion = function () {
    var parcels = this.parcels.slice();
    return Promise.all([loadJsts(), this.loadShapes(parcels)]).then(function (r) {
      var J = r[0], factory = new J.geom.GeometryFactory();
      if (parcels.some(function (p) { return p.shape.failed; })) throw new Error("Chybí hranice parcely.");
      var union = null;
      parcels.forEach(function (p) {
        if (!p.geom) p.geom = toJsts(J, factory, p.shape.rings.map(flattenRing));
        union = union ? union.union(p.geom) : p.geom;
      });
      // Zacelit milimetrové mezery mezi sousedními parcelami
      if (parcels.length > 1) union = union.buffer(0.02).buffer(-0.02);
      return { J: J, factory: factory, union: union, parcels: parcels, toLatLng: makeToLatLng(parcels[0].shape) };
    });
  };

  // ------------------------------------------------------------- co je na parcele
  proto._computeBuildings = function (ctx, isCurrent) {
    var self = this;
    var ids = ctx.parcels.map(function (p) { return p.id; }).filter(util.isValidId);
    var byParcel = "identifikacniparcela in (" + (ids.join(",") || "0") + ")";
    return Promise.all([
      // Obrysy staveb, které do parcel zasahují (i když patří k jiné parcele)
      util.queryRuian(3, {
        geometry: arcgisPolygon(orientRings(ctx.union)), geometryType: "esriGeometryPolygon", inSR: 5514,
        spatialRel: "esriSpatialRelIntersects", outFields: "*", returnGeometry: "true", outSR: 5514, f: "json"
      }),
      // Stavby evidované na parcelách, i bez obrysu
      util.queryRuian(2, { where: byParcel, outFields: "*", returnGeometry: "false", f: "json" })
    ]).then(function (r) {
      var list = [], known = {};
      r[0].forEach(function (f) {
        var rings = (f.geometry && f.geometry.rings) || [];
        var geom = toJsts(ctx.J, ctx.factory, rings);
        var inside = geom.intersection(ctx.union).getArea();
        if (inside < MIN_OVERLAP) return;
        known[f.attributes.kod] = true;
        list.push({ a: f.attributes, rings: rings, inside: inside, total: geom.getArea(), addresses: [] });
      });
      r[1].forEach(function (f) {
        if (!known[f.attributes.kod]) list.push({ a: f.attributes, rings: [], inside: 0, total: 0, addresses: [] });
      });
      if (!list.length) return list;
      return util.queryRuian(1, {
        where: "stavebniobjekt in (" + list.map(function (b) { return Number(b.a.kod); }).join(",") + ")",
        outFields: "adresa,stavebniobjekt", returnGeometry: "false", f: "json"
      }).then(function (addresses) {
        list.forEach(function (b) {
          b.addresses = addresses.filter(function (x) { return x.attributes.stavebniobjekt === b.a.kod; })
            .map(function (x) { return x.attributes.adresa; });
        });
        return list;
      });
    }).then(function (list) {
      if (isCurrent()) self._renderBuildings(list, ctx);
    });
  };

  proto._renderBuildings = function (list, ctx) {
    var self = this;
    if (!list.length) {
      this.panelBody.innerHTML = '<p class="parcel-tools-muted">V RÚIAN tu není evidovaná žádná stavba.</p>';
      return;
    }
    list.sort(function (a, b) { return b.inside - a.inside; });
    var built = list.reduce(function (s, b) { return s + b.inside; }, 0);
    var total = ctx.union.getArea();
    var multi = ctx.parcels.length > 1;
    var ids = ctx.parcels.map(function (p) { return p.id; });

    this.panelBody.innerHTML =
      '<dl class="parcel-tools-sum">' +
        '<div><dt>Stavby</dt><dd>' + list.length + '</dd></div>' +
        '<div><dt>Zastavěno</dt><dd>' + formatNumber(built, 0) + ' m²</dd></div>' +
        '<div><dt>Podíl</dt><dd>' + formatNumber(Math.min(100, built / total * 100), 1) + ' %</dd></div>' +
      '</dl><ul class="parcel-tools-list">' +
      list.map(function (b, i) {
        var a = b.a, type = BUILDING_TYPES[a.typstavebnihoobjektukod] || "stavba";
        var title = a.cisladomovni && a.typstavebnihoobjektukod !== 3 ? type + " " + a.cisladomovni : "Stavba " + (a.typstavebnihoobjektukod === 3 ? type : "");
        var facts = [BUILDING_USES[a.zpusobvyuzitikod] || "způsob využití neuveden"];
        if (b.rings.length) {
          facts.push(b.total - b.inside > MIN_OVERLAP
            ? "na parcele " + formatNumber(b.inside, 0) + " z " + formatNumber(b.total, 0) + " m²"
            : formatNumber(b.total, 0) + " m²");
        } else {
          facts.push("obrys není v RÚIAN");
        }
        if (a.pocetpodlazi) facts.push("podlaží: " + a.pocetpodlazi);
        if (a.pocetbytu) facts.push("bytů: " + a.pocetbytu);
        var parcel = multi && ctx.parcels[ids.indexOf(a.identifikacniparcela)];
        if (parcel) facts.push("parc. " + parcel.number);
        else if (ids.indexOf(a.identifikacniparcela) === -1) facts.push("evidovaná na jiné parcele");
        return '<li data-i="' + i + '"><b>' + esc(title) + '</b><span>' + esc(facts.join(" · ")) + '</span>' +
          b.addresses.map(function (x) { return '<span class="parcel-tools-address">' + esc(x) + '</span>'; }).join("") +
          '<a href="https://vdp.cuzk.cz/vdp/ruian/stavebniobjekty/' + encodeURIComponent(a.kod) + '" target="_blank" rel="noopener noreferrer">Detail v RÚIAN</a></li>';
      }).join("") + '</ul>' +
      '<p class="parcel-tools-muted">Zastavěná plocha je spočítaná z obrysů budov v katastrální mapě.</p>';

    var lines = list.map(function (b) {
      return b.rings.map(function (ring) { return ring.map(ctx.toLatLng); });
    });
    lines.forEach(function (rings) {
      if (rings.length) L.polygon(rings, { interactive: false, color: "#0f172a", weight: 1.5, fillColor: "#f59e0b", fillOpacity: 0.45 }).addTo(self.resultLayer);
    });
    this._bindHover(this.panelBody, function (i) {
      return lines[i].length ? L.polygon(lines[i], { interactive: false, color: "#f59e0b", weight: 4, fillOpacity: 0.3 }) : null;
    });
  };

  // Najetí na řádek seznamu zvýrazní prvek v mapě
  proto._bindHover = function (root, makeLayer) {
    var self = this;
    root.querySelectorAll("[data-i]").forEach(function (row) {
      function show() {
        self.hoverLayer.clearLayers();
        var layer = makeLayer(Number(row.getAttribute("data-i")));
        if (layer) layer.addTo(self.hoverLayer);
      }
      function hide() { self.hoverLayer.clearLayers(); }
      row.addEventListener("mouseenter", show);
      row.addEventListener("mouseleave", hide);
      row.addEventListener("focusin", show);
      row.addEventListener("focusout", hide);
    });
  };

  // ------------------------------------------------------------ sousední parcely
  proto._computeNeighbors = function (ctx, isCurrent) {
    var self = this;
    // Zadaná plocha se o kousek zvětší, aby se našli i sousedé za drobnou mezerou v mapě
    var query = {
      geometry: arcgisPolygon(orientRings(ctx.union.buffer(0.05))), geometryType: "esriGeometryPolygon", inSR: 5514,
      spatialRel: "esriSpatialRelIntersects", returnGeometry: "true"
    };
    return Promise.all([
      util.queryRuian(5, L.extend({ outFields: "*", outSR: 4326, f: "geojson" }, query)),
      util.queryRuian(5, L.extend({ outFields: "id", outSR: 5514, f: "json" }, query))
    ]).then(function (r) {
      if (!isCurrent()) return;
      var zone = ctx.union.getBoundary().buffer(0.05), shared = {};
      var ids = ctx.parcels.map(function (p) { return p.id; });
      r[1].forEach(function (f) {
        if (ids.indexOf(f.attributes.id) !== -1) return;
        shared[f.attributes.id] = toJsts(ctx.J, ctx.factory, f.geometry.rings).getBoundary().intersection(zone).getLength();
      });
      var items = r[0].filter(function (f) { return f.geometry && ids.indexOf(f.properties.id) === -1; })
        .map(function (f) { return { p: self._makeParcel(f), shared: shared[f.properties.id] || 0 }; })
        .sort(function (a, b) { return b.shared - a.shared; });
      self.neighbors = { selection: self.selectionId, base: ids, items: items };
      self._renderNeighbors();
    });
  };

  proto._renderNeighbors = function () {
    var self = this, n = this.neighbors, items = n.items;
    var druh = (this.options.codes && this.options.codes.druh) || {};
    var scroll = this.panel.scrollTop;
    var touching = items.filter(function (it) { return it.shared >= MIN_SHARED; });
    var missing = touching.filter(function (it) { return !self._find(it.p.id); });
    // Výběr se od výpočtu změnil (přidaní sousedé, Shift+klik) – nabídnout nový výpočet
    var changed = this.parcels.length !== n.base.length || this.parcels.some(function (p) { return n.base.indexOf(p.id) === -1; });
    var focused = document.activeElement && document.activeElement.getAttribute("data-i");

    this.hoverLayer.clearLayers();
    this.panelBody.innerHTML = !items.length
      ? '<p class="parcel-tools-muted">Žádná sousední parcela nebyla nalezena.</p>'
      : '<p class="parcel-tools-muted">Společnou hranici má ' + touching.length + ", jen rohem se dotýká " + (items.length - touching.length) + ". Kliknutím parcelu přidáte do výběru nebo odeberete.</p>" +
        '<ul class="parcel-tools-list is-pick">' +
        items.map(function (it, i) {
          var props = it.p.feature.properties, on = !!self._find(it.p.id);
          var facts = [formatNumber(it.p.area, 0) + " m²", druh[props.druhpozemkukod] || "",
            it.shared >= MIN_SHARED ? "společná hranice " + formatNumber(it.shared, 1) + " m" : "jen rohem"];
          return '<li><button type="button" data-i="' + i + '" aria-pressed="' + on + '"><i aria-hidden="true">' + (on ? "✓" : "+") + '</i><b>' + esc(it.p.number) + '</b>' +
            '<span>' + esc(facts.filter(Boolean).join(" · ")) + '</span></button></li>';
        }).join("") + '</ul>' +
        '<div class="parcel-tools-panel-actions">' +
          (missing.length ? '<button type="button" class="parcel-tools-link" data-add-all>Přidat všechny se společnou hranicí</button>' : "") +
          (changed ? '<button type="button" class="parcel-tools-link" data-again>Najít sousedy celého výběru</button>' : "") +
        '</div>';

    this._bindHover(this.panelBody, function (i) {
      return L.geoJSON(items[i].p.feature, { interactive: false, style: { color: "#f59e0b", weight: 4, fillColor: "#f59e0b", fillOpacity: 0.3 } });
    });
    this.panelBody.querySelectorAll("button[data-i]").forEach(function (btn) {
      btn.addEventListener("click", function () { self.toggleParcel(items[Number(btn.getAttribute("data-i"))].p.feature); });
    });
    var addAll = this.panelBody.querySelector("[data-add-all]");
    if (addAll) addAll.addEventListener("click", function () { self.addParcels(missing.map(function (it) { return it.p.feature; })); });
    var again = this.panelBody.querySelector("[data-again]");
    if (again) again.addEventListener("click", function () { self._updatePanel(); });

    // Překreslení nesmí ztratit pozici v seznamu ani fokus z klávesnice
    var target = focused && this.panelBody.querySelector('button[data-i="' + focused + '"]');
    if (target) target.focus({ preventScroll: true });
    this.panel.scrollTop = scroll;
  };

  // ----------------------------------------------------------- odstup od hranice
  proto._renderOffsetForm = function () {
    var self = this, o = this.offset;
    if (this.panelBody.querySelector(".parcel-tools-offset")) return; // při změně výběru formulář zůstává
    this.panelBody.innerHTML =
      '<form class="parcel-tools-offset">' +
        '<label>Vzdálenost <span><input type="text" inputmode="decimal" autocomplete="off" value="' + formatNumber(o.distance, o.distance % 1 ? 2 : 0) + '" aria-label="Vzdálenost od hranice v metrech"> m</span></label>' +
        '<div role="group" aria-label="Strana hranice">' +
          [["in", "Dovnitř"], ["out", "Ven"], ["both", "Obojí"]].map(function (s) {
            return '<button type="button" class="parcel-tools-btn' + (o.side === s[0] ? " is-active" : "") + '" data-side="' + s[0] + '" aria-pressed="' + (o.side === s[0]) + '">' + s[1] + '</button>';
          }).join("") +
        '</div>' +
      '</form><output></output>';

    var form = this.panelBody.querySelector("form"), input = form.querySelector("input");
    form.addEventListener("submit", function (e) { e.preventDefault(); self._updatePanel(); });
    input.addEventListener("input", function () {
      o.distance = parseFloat(input.value.replace(/\s/g, "").replace(",", "."));
      clearTimeout(self._offsetTimer);
      self._offsetTimer = setTimeout(function () { if (self.panelKind === "offset" && self.isSelected()) self._updatePanel(); }, 250);
    });
    form.querySelectorAll("[data-side]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        o.side = btn.getAttribute("data-side");
        form.querySelectorAll("[data-side]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", String(b === btn));
        });
        self._updatePanel();
      });
    });
  };

  proto._computeOffset = function (ctx) {
    var self = this, o = this.offset, d = o.distance;
    var out = this.panelBody.querySelector("output");
    if (!(d > 0 && d <= MAX_OFFSET)) {
      out.innerHTML = '<p class="parcel-tools-muted">Zadejte vzdálenost od 0,01 do ' + MAX_OFFSET + ' m.</p>';
      return;
    }
    var rows = [];
    [["in", -d], ["out", d]].forEach(function (s) {
      if (o.side !== "both" && o.side !== s[0]) return;
      var geom = ctx.union.buffer(s[1], 16);
      var rings = fromJsts(geom);
      if (!rings.length) {
        rows.push("Dovnitř: parcela je na tento odstup příliš úzká.");
        return;
      }
      rows.push(s[0] === "in"
        ? "Plocha uvnitř linie: <b>" + formatNumber(geom.getArea(), 0) + " m²</b>"
        : "Pás vně hranice: <b>" + formatNumber(geom.getArea() - ctx.union.getArea(), 0) + " m²</b>");
      L.polygon(rings.map(function (r) { return r.map(ctx.toLatLng); }), {
        interactive: false, color: "#ffffff", weight: 5, opacity: 0.85, fill: false
      }).addTo(self.resultLayer);
      L.polygon(rings.map(function (r) { return r.map(ctx.toLatLng); }), {
        interactive: false, color: "#d97706", weight: 2.5, dashArray: "7 5", fill: false
      }).addTo(self.resultLayer);
    });
    out.innerHTML = rows.map(function (r) { return "<p>" + r + "</p>"; }).join("") +
      '<p class="parcel-tools-muted">' + (ctx.parcels.length > 1 ? "Počítá se od vnějšího obvodu výběru, ne od hranic uvnitř něj. " : "") +
      "Jde o orientační údaj podle katastrální mapy.</p>";
  };

  // -------------------------------------------------------------------- export
  function download(name, type, text) {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  function plainNumber(n, digits) {
    return n.toFixed(digits);
  }

  function nahlizeniUrl(id) {
    return util.isValidId(id) ? "https://nahlizenidokn.cuzk.gov.cz/ZobrazObjekt.aspx?typ=par&id=" + id : "";
  }

  // Název katastrálního území podle kódu; když služba neodpoví, zůstane jen kód
  function fetchKuNames(parcels) {
    var codes = {};
    parcels.forEach(function (p) {
      var ku = p.feature.properties.katastralniuzemi;
      if (util.isValidId(ku)) codes[ku] = "";
    });
    if (!Object.keys(codes).length) return Promise.resolve(codes);
    return util.queryRuian(7, {
      where: "kod in (" + Object.keys(codes).join(",") + ")", outFields: "kod,nazev", returnGeometry: "false", f: "json"
    }).then(function (features) {
      features.forEach(function (f) { codes[f.attributes.kod] = f.attributes.nazev; });
      return codes;
    }).catch(function (err) {
      console.warn("Názvy katastrálních území nejsou dostupné:", err);
      return codes;
    });
  }

  proto._fileName = function (ext, suffix) {
    var base = this.parcels.length === 1
      ? "parcela_" + this.parcel.number.replace(/^st\. /, "st-").replace(/[^\w-]+/g, "-")
      : "parcely_" + this.parcels.length;
    return base + (suffix || "") + "." + ext;
  };

  proto._export = function (format) {
    var self = this, parcels = this.parcels.slice();
    var points = format === "points";
    var name = points ? this._fileName("txt", "_lomove-body") : this._fileName("csv");
    if (points) this.flash("Připravuji soubor…");

    (points ? this.loadShapes(parcels) : fetchKuNames(parcels)).then(function (ku) {
      if (points && parcels.some(function (p) { return p.shape.failed; })) throw new Error("Hranici parcely se nepodařilo načíst");
      if (points) download(name, "text/plain;charset=utf-8", "\uFEFF" + self._buildPoints(parcels));
      else download(name, "text/csv;charset=utf-8", "\uFEFF" + self._buildCsv(parcels, ku));
      var approx = points && parcels.some(function (p) { return p.approximate; });
      self.flash(approx ? "Staženo: " + name + " – pozor, souřadnice jsou jen přibližné" : "Staženo: " + name);
    }).catch(function (err) {
      console.warn("Chyba exportu parcel:", err);
      self.flash("Export se nezdařil: " + (err.message || err));
    });
  };

  proto._record = function (p, ku) {
    var props = p.feature.properties, codes = this.options.codes || {};
    return {
      kuCode: props.katastralniuzemi, kuName: ku[props.katastralniuzemi] || "",
      druh: (codes.druh || {})[props.druhpozemkukod] || "",
      vyuziti: (codes.vyuziti || {})[props.zpusobyvyuzitipozemku] || ""
    };
  };

  proto._buildCsv = function (parcels, ku) {
    var self = this;
    var rows = [["Kód KÚ", "Katastrální území", "Parcela", "Číslování", "Kmenové číslo", "Poddělení", "Výměra (m²)", "Obvod (m)",
      "Druh pozemku", "Způsob využití", "ID RÚIAN", "Nahlížení do KN"]];
    parcels.forEach(function (p) {
      var props = p.feature.properties, r = self._record(p, ku);
      // „st.“ nebo „p. č.“ před číslem, jinak Excel z 5/2 udělá datum
      rows.push([r.kuCode, r.kuName, props.druhcislovanikod === 1 ? p.number : "p. č. " + p.number, props.druhcislovanikod === 1 ? "stavební" : "pozemková",
        props.kmenovecislo, props.poddelenicisla, p.area || "", p.perimeter ? plainNumber(p.perimeter, 2).replace(".", ",") : "",
        r.druh, r.vyuziti, p.id, nahlizeniUrl(p.id)]);
    });
    return rows.map(function (row) {
      return row.map(function (v) {
        v = v === null || v === undefined ? "" : String(v);
        return /[;"\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(";");
    }).join("\r\n") + "\r\n";
  };

  // Seznam souřadnic; bod společný více parcelám má všude stejné číslo
  proto._buildPoints = function (parcels) {
    var numbers = {}, next = 1;
    var lines = ["# Lomové body parcel, S-JTSK (EPSG:5514), kladné souřadnice Y X v metrech",
      "# Zdroj: ČÚZK RÚIAN. Orientační údaje podle katastrální mapy, nenahrazují vytyčení hranice.",
      "# Číslo bodu je pořadové, neodpovídá číslu bodu v katastru."];
    if (parcels.some(function (p) { return p.approximate; })) lines.push("# POZOR: souřadnice jsou jen přibližné, přesná data ČÚZK nebyla dostupná.");
    parcels.forEach(function (p) {
      lines.push("", "# Parcela " + p.number + " (k. ú. " + p.feature.properties.katastralniuzemi + ")", "# bod\tY\tX");
      p.shape.points.forEach(function (pt) {
        var y = plainNumber(pt.y, 2), x = plainNumber(pt.x, 2), key = y + " " + x;
        if (!numbers[key]) numbers[key] = next++;
        lines.push(numbers[key] + "\t" + y + "\t" + x);
      });
    });
    return lines.join("\r\n") + "\r\n";
  };

  // ------------------------------------------------------------ odkaz na parcelu
  proto._copyLink = function () {
    var self = this;
    var ids = this.parcels.map(function (p) { return p.id; }).filter(util.isValidId);
    if (!ids.length) { this.flash("Parcela nemá identifikátor RÚIAN, odkaz nelze vytvořit"); return; }
    var url = location.href.split(/[?#]/)[0] + "?parcela=" + ids.join(",");
    var copy = navigator.clipboard && navigator.clipboard.writeText
      ? navigator.clipboard.writeText(url) : Promise.reject(new Error("Schránka není dostupná"));
    copy.then(function () {
      self.flash(ids.length === 1 ? "Odkaz na parcelu je ve schránce" : "Odkaz na výběr parcel je ve schránce");
    }).catch(function () {
      window.prompt("Odkaz zkopírujte ručně:", url);
    });
  };

  proto._openFromUrl = function () {
    var self = this;
    var ids = (new URLSearchParams(location.search).get("parcela") || "").split(",")
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return /^\d{1,15}$/.test(s); })
      .slice(0, util.MAX_PARCELS);
    if (!ids.length) return;
    var selection = this.selectionId;
    util.queryRuian(5, {
      where: "id in (" + ids.join(",") + ")", outFields: "*", returnGeometry: "true", outSR: 4326, f: "geojson"
    }).then(function (features) {
      // Uživatel mezitím vybral jinou parcelu
      if (self.selectionId !== selection || self.parcels.length) return;
      if (self.options.onShowLayer) self.options.onShowLayer();
      if (!features.length) { self.flash("Parcela z odkazu už v RÚIAN není"); return; }
      // Pořadí podle odkazu
      features.sort(function (a, b) { return ids.indexOf(String(a.properties.id)) - ids.indexOf(String(b.properties.id)); });
      self.addParcels(features);
      self.map.fitBounds(self.getBounds(), {
        // Místo pro lištu nahoře a panel vrstev, který v úzkém okně mapu překrývá
        paddingTopLeft: [60, 110], paddingBottomRight: [40 + (self._covered || 0), 40], maxZoom: 20, animate: false
      });
      if (features.length < ids.length) self.flash("Některé parcely z odkazu už v RÚIAN nejsou");
    }).catch(function (err) {
      console.warn("Chyba načtení parcely z odkazu:", err);
      self.flash("Parcelu z odkazu se nepodařilo načíst, služba ČÚZK neodpovídá");
    });
  };
})();
