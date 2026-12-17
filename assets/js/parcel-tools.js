/* ==========================================================================
   Lišta nástrojů vybrané parcely (Leaflet) – sdílená pro Modul DTM a Modul Katastr
   Zobrazí se nahoře uprostřed mapy, když je zapnutá vrstva s hranicemi parcel.
   - Informace:    popup s údaji o parcele (obsah dodává modul), otevře se uprostřed parcely
   - Vycentrovat:  posune mapu na vybranou parcelu
   - Rozměry:      délky všech stran (mezi lomovými body) přímo na stranách, v metrech
   - Lomové body:  body hranice, po najetí myší souřadnice S-JTSK
   - Výměra:       výměra a obvod parcely uprostřed pozemku
   - Analýza a Export: viz assets/js/parcel-tools-extra.js (načítá se hned za tímto souborem)
   - Zrušit výběr parcely
   Více parcel: Shift+klik do mapy (modul volá tools.addAt), součet výměr je v liště.
   Data: ČÚZK RÚIAN, ArcGIS REST MapServer/5 (Parcely). Délky se počítají přímo
   ze souřadnic S-JTSK (EPSG:5514), včetně skutečných oblouků hranice.

   Použití:
     var tools = new ParcelTools(map, {
       color: "#b85454",                        // barva popisků a bodů v mapě
       isLayerActive: function () { … },        // je zapnutá vrstva hranic parcel?
       onInfo: function (feature, latlng, selected) { … }, // otevřít popup parcely v daném bodě a vrátit ho
       onPrimaryChange: function (feature) { … }, // zvýraznit parcelu vybranou bez kliknutí
       onShowLayer: function () { … },          // zapnout vrstvu parcel (odkaz ?parcela=ID)
       codes: { druh: {…}, vyuziti: {…} },      // číselníky pozemků pro seznamy a export
       onToolEnabled: function () { … },        // zapnut nástroj (např. zavřít popup)
       onClear: function () { … }               // zrušen výběr (odstranit zvýraznění)
     });
     tools.setParcel(geojsonFeature);  tools.isSelected();  tools.clear();
   Barvu tlačítek určují proměnné --parcel-tools-accent* ve style.css modulu.
   ========================================================================== */
(function () {
  "use strict";

  if (typeof L === "undefined") return;

  var RUIAN_URL = "https://ags.cuzk.cz/arcgis/rest/services/RUIAN/MapServer/";
  var MAX_PARCELS = 100;      // nejvyšší počet současně vybraných parcel
  var LABEL_HEIGHT = 17;      // výška popisku v px (pro kontrolu překryvů)

  var ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';

  // Ikona tlačítka: SVG, nebo ikona z GISAdmin icon setu (ga-icon), pokud ji stránka
  // zapne přes window.JENDA_GA_ICON = true a připojí ga-icon.css
  function iconHtml(svgInner, gaName) {
    if (window.JENDA_GA_ICON && gaName) {
      return '<i class="ga-icon ga-icon-' + gaName + '" aria-hidden="true"></i>';
    }
    return ICON + svgInner + '</svg>';
  }
  var TOOLS = [
    {
      key: "dims", ga: "ruler", label: "Rozměry", title: "Zobrazit délky všech stran vybrané parcely v metrech",
      icon: '<path d="M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0l-4.6-4.6a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4Z"/><path d="m7.5 10.5 2 2"/><path d="m10.5 7.5 2 2"/><path d="m13.5 4.5 2 2"/><path d="m4.5 13.5 2 2"/>'
    },
    {
      key: "points", ga: "vertex-path", label: "Lomové body", title: "Zobrazit lomové body vybrané parcely (po najetí myší souřadnice S-JTSK)",
      icon: '<path d="M6.6 6.2 17 7.6"/><path d="m18.6 9.6-2 7.6"/><path d="M14 18.6 7 16"/><path d="M5 14V8"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="8" r="2"/><circle cx="16" cy="19" r="2"/><circle cx="5" cy="16" r="2"/>'
    },
    {
      key: "area", ga: "square-shape", label: "Výměra", title: "Zobrazit výměru a obvod uprostřed vybrané parcely",
      icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m8 16 8-8"/><path d="M12 8h4v4"/><path d="M12 16H8v-4"/>'
    }
  ];

  // Jednorázové akce s vybranou parcelou
  var ACTIONS = [
    {
      key: "info", ga: "info-circle", label: "Informace", title: "Zobrazit údaje o vybrané parcele",
      icon: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'
    },
    {
      key: "center", ga: "dot-circle", label: "Vycentrovat", title: "Vycentrovat mapu na vybranou parcelu",
      icon: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5"/><path d="M12 17v5"/><path d="M2 12h5"/><path d="M17 12h5"/>'
    }
  ];

  function formatNumber(n, decimals) {
    return Number(n).toLocaleString("cs-CZ", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  function dist(a, b) {
    var dx = a[0] - b[0], dy = a[1] - b[1];
    return Math.sqrt(dx * dx + dy * dy);
  }

  // Délka kruhového oblouku z bodu a do bodu b, který prochází bodem m
  function arcLengthThrough(a, b, m) {
    var chord = dist(a, b);
    if (chord < 1e-6) return Math.PI * dist(a, m); // celá kružnice
    var am = dist(a, m), mb = dist(m, b);
    var cross = Math.abs((m[0] - a[0]) * (b[1] - a[1]) - (m[1] - a[1]) * (b[0] - a[0]));
    if (cross < 1e-9) return am + mb;
    var r = (am * mb * chord) / (2 * cross);
    // Obvodový úhel nad částí oblouku = polovina středového úhlu
    var half1 = Math.asin(Math.min(1, am / (2 * r)));
    var half2 = Math.asin(Math.min(1, mb / (2 * r)));
    // Je-li některá část delší než půlkružnice, úhel u protějšího bodu je tupý
    if (mb * mb + chord * chord < am * am) half1 = Math.PI - half1;
    if (am * am + chord * chord < mb * mb) half2 = Math.PI - half2;
    return 2 * r * (half1 + half2);
  }

  // Délka oblouku daného středem (zápis ArcGIS "a": [konec, střed, menší, po směru])
  function arcLengthCenter(a, def) {
    var b = def[0], c = def[1];
    var r = dist(a, c);
    if (dist(a, b) < 1e-6) return 2 * Math.PI * r;
    var sweep = 2 * Math.asin(Math.min(1, dist(a, b) / (2 * r)));
    return r * (def[2] ? sweep : 2 * Math.PI - sweep);
  }

  // Vypouklost oblouku (tangens čtvrtiny středového úhlu, kladná proti směru hodin)
  function arcBulge(a, item) {
    var b = segmentEnd(item), length, r, ccw;
    if (item.c) {
      var m = item.c[1];
      var cross = (b[0] - a[0]) * (m[1] - a[1]) - (b[1] - a[1]) * (m[0] - a[0]);
      if (Math.abs(cross) < 1e-9) return 0;
      r = (dist(a, m) * dist(m, b) * dist(a, b)) / (2 * Math.abs(cross));
      length = arcLengthThrough(a, b, m);
      ccw = cross < 0;
    } else if (item.a) {
      r = dist(a, item.a[1]);
      length = arcLengthCenter(a, item.a);
      ccw = !item.a[3];
    } else {
      return 0;
    }
    return (ccw ? 1 : -1) * Math.tan(length / r / 4);
  }

  // Vrcholy prstence v S-JTSK; bulge patří úseku od vrcholu k následujícímu
  function ringVertices(ring) {
    var out = [];
    for (var i = 0; i < ring.length - 1; i++) {
      var p = segmentEnd(ring[i]), item = ring[i + 1];
      if (!Array.isArray(item) && dist(p, segmentEnd(item)) < 1e-6) {
        // Celá kružnice: dva půlkruhy
        var m = item.c ? item.c[1] : item.a ? [2 * item.a[1][0] - p[0], 2 * item.a[1][1] - p[1]] : p;
        out.push({ p: p, bulge: 1 }, { p: m, bulge: 1 });
      } else {
        out.push({ p: p, bulge: Array.isArray(item) ? 0 : arcBulge(p, item) });
      }
    }
    return out;
  }

  function segmentEnd(item) {
    if (Array.isArray(item)) return item;
    var def = item.c || item.a || item.b;
    return def ? def[0] : null;
  }

  // Sestaví lomové body a strany ze dvou shodně uspořádaných geometrií
  // (xyRings v S-JTSK pro délky, llRings ve WGS-84 pro kreslení)
  function buildShape(xyRings, llRings) {
    var points = [], sides = [];
    if (xyRings.length !== llRings.length) return null;

    for (var r = 0; r < xyRings.length; r++) {
      var xy = xyRings[r], ll = llRings[r];
      if (xy.length !== ll.length) return null;

      for (var i = 0; i < xy.length; i++) {
        var p = segmentEnd(xy[i]), g = segmentEnd(ll[i]);
        if (!p || !g) return null;
        var latlng = L.latLng(g[1], g[0]);

        if (i > 0) {
          var prev = segmentEnd(xy[i - 1]), prevG = segmentEnd(ll[i - 1]);
          var from = L.latLng(prevG[1], prevG[0]);
          var item = xy[i], length, path = [from, latlng];
          if (item.c) {
            length = arcLengthThrough(prev, p, item.c[1]);
            var mid = ll[i].c ? ll[i].c[1] : null;
            if (mid) path = [from, L.latLng(mid[1], mid[0]), latlng];
          } else if (item.a) {
            length = arcLengthCenter(prev, item.a);
          } else {
            length = dist(prev, p);
          }
          if (length >= 0.005) {
            // Klíč strany – společná hranice dvou vybraných parcel se popíše jen jednou
            var key = [prev, p].map(function (c) { return c[0].toFixed(2) + " " + c[1].toFixed(2); }).sort().join("|");
            sides.push({ path: path, length: length, isArc: !Array.isArray(item), key: key });
          }
        }
        // Poslední bod prstence opakuje první
        if (i < xy.length - 1) points.push({ latlng: latlng, y: Math.abs(p[0]), x: Math.abs(p[1]) });
      }
    }
    return { points: points, sides: sides, rings: xyRings.map(ringVertices) };
  }

  function geojsonRings(geometry) {
    if (!geometry) return [];
    if (geometry.type === "Polygon") return geometry.coordinates;
    if (geometry.type === "MultiPolygon") return [].concat.apply([], geometry.coordinates);
    return [];
  }

  // Dotaz na službu RÚIAN; POST kvůli délce (geometrie, seznamy parcel)
  function queryRuian(layerId, params) {
    var body = Object.keys(params).map(function (k) {
      return k + "=" + encodeURIComponent(params[k]);
    }).join("&");
    return fetch(RUIAN_URL + layerId + "/query", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (data) {
      if (data.error) throw new Error(data.error.message || "Chyba služby RÚIAN");
      return data.features || [];
    });
  }

  // Geometrie parcel (id → prstence) v daném souřadnicovém systému včetně skutečných oblouků
  function fetchRings(ids, wkid) {
    return queryRuian(5, {
      where: "id in (" + ids.join(",") + ")", outFields: "id", returnGeometry: "true",
      returnTrueCurves: "true", outSR: wkid, f: "json"
    }).then(function (features) {
      var map = {};
      features.forEach(function (f) {
        map[f.attributes.id] = f.geometry && (f.geometry.curveRings || f.geometry.rings);
      });
      return map;
    });
  }

  function isValidId(id) {
    return /^\d+$/.test(String(id));
  }

  // Bod „uprostřed“ parcely: těžiště, u nepravidelných tvarů nejvnitřnější místo
  function findInnerPoint(rings) {
    function inside(x, y) {
      var res = false;
      rings.forEach(function (ring) {
        for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          var a = ring[i], b = ring[j];
          if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) res = !res;
        }
      });
      return res;
    }
    function edgeDistance(x, y) {
      var min = Infinity, p = L.point(x, y);
      rings.forEach(function (ring) {
        for (var i = 0; i < ring.length - 1; i++) {
          min = Math.min(min, L.LineUtil.pointToSegmentDistance(p, ring[i], ring[i + 1]));
        }
      });
      return min;
    }

    // Plocha a těžiště největšího prstence (vztaženo k prvnímu bodu kvůli přesnosti)
    var best = null;
    rings.forEach(function (ring) {
      var o = ring[0], area = 0, cx = 0, cy = 0;
      for (var i = 0; i < ring.length - 1; i++) {
        var ax = ring[i].x - o.x, ay = ring[i].y - o.y;
        var bx = ring[i + 1].x - o.x, by = ring[i + 1].y - o.y;
        var f = ax * by - bx * ay;
        area += f; cx += (ax + bx) * f; cy += (ay + by) * f;
      }
      if (area && (!best || Math.abs(area) > best.area)) {
        best = { area: Math.abs(area), x: o.x + cx / (3 * area), y: o.y + cy / (3 * area), bounds: L.bounds(ring) };
      }
    });
    if (!best) return rings[0][0];

    var size = best.bounds.getSize();
    var centroidDist = inside(best.x, best.y) ? edgeDistance(best.x, best.y) : 0;

    // Mřížka s postupným zjemněním hledá místo nejdál od hranice
    var top = { x: best.x, y: best.y, d: centroidDist };
    var N = 14, box = best.bounds;
    for (var pass = 0; pass < 3; pass++) {
      var w = (box.max.x - box.min.x) / N, h = (box.max.y - box.min.y) / N;
      for (var gx = 0; gx <= N; gx++) {
        for (var gy = 0; gy <= N; gy++) {
          var x = box.min.x + gx * w, y = box.min.y + gy * h;
          if (!inside(x, y)) continue;
          var d = edgeDistance(x, y);
          if (d > top.d) top = { x: x, y: y, d: d };
        }
      }
      box = L.bounds([top.x - w, top.y - h], [top.x + w, top.y + h]);
    }

    // Těžiště má přednost, pokud neleží nepříjemně blízko hranice
    if (centroidDist > 0 && (centroidDist >= top.d * 0.6 || centroidDist > Math.min(size.x, size.y) * 0.3)) {
      return L.point(best.x, best.y);
    }
    return L.point(top.x, top.y);
  }

  // Natočený obdélník popisku (px) a test překryvu dvou obdélníků (dělící osy)
  function makeBox(center, width, height, angle) {
    return { c: center, w: width / 2, h: height / 2, ux: Math.cos(angle), uy: Math.sin(angle) };
  }

  function boxesOverlap(a, b) {
    var dx = b.c.x - a.c.x, dy = b.c.y - a.c.y;
    var reach = a.w + a.h + b.w + b.h;
    if (Math.abs(dx) > reach || Math.abs(dy) > reach) return false;
    var axes = [[a.ux, a.uy], [-a.uy, a.ux], [b.ux, b.uy], [-b.uy, b.ux]];
    return axes.every(function (ax) {
      function half(o) {
        return o.w * Math.abs(o.ux * ax[0] + o.uy * ax[1]) + o.h * Math.abs(-o.uy * ax[0] + o.ux * ax[1]);
      }
      return Math.abs(dx * ax[0] + dy * ax[1]) < half(a) + half(b);
    });
  }

  function ParcelTools(map, options) {
    this.map = map;
    this.options = options || {};
    this.enabled = { dims: false, points: false, area: false };
    this.parcels = [];       // všechny vybrané parcely
    this.parcel = null;      // hlavní z nich (zvýrazňuje ji modul, patří k ní Informace)
    this.selectionId = 0;    // mění se s novým výběrem – zahodí opožděné odpovědi
    this.active = false;
    this.otherLayer = L.layerGroup().addTo(map);  // zvýraznění ostatních vybraných parcel
    this.shapeLayer = L.layerGroup().addTo(map);  // body a citlivé linie stran
    this.labelLayer = L.layerGroup().addTo(map);  // popisky (přepočítávají se při posunu)

    if (this.options.color) {
      map.getContainer().style.setProperty("--parcel-map-color", this.options.color);
    }
    this._buildBar();
    if (this._initExtra) this._initExtra();

    map.on("layeradd layerremove", this._syncActive, this);
    map.on("moveend", this._renderLabels, this);
    this._syncActive();
  }

  ParcelTools.prototype = {
    // Je v mapě vybraná parcela, se kterou lišta pracuje?
    isSelected: function () {
      return this.active && !!this.parcel;
    },

    // Nastaví vybranou parcelu (GeoJSON feature z RÚIAN) místo dosavadního výběru;
    // parcela, která už ve výběru je, se jen stane hlavní. Null výběr zruší bez onClear.
    setParcel: function (feature) {
      if (!feature || !feature.geometry) {
        this.parcels = [];
        this.parcel = null;
        this.selectionId++;
      } else {
        var existing = this._find((feature.properties || {}).id);
        if (existing) {
          if (existing === this.parcel) return;
          this.parcel = existing;
        } else {
          this.parcel = this._makeParcel(feature);
          this.parcels = [this.parcel];
          this.selectionId++;
        }
      }
      this._selectionChanged();
    },

    // Přidá parcely k výběru; hlavní parcela zůstává
    addParcels: function (features) {
      var self = this, hadPrimary = !!this.parcel, skipped = 0;
      features.forEach(function (f) {
        if (!f || !f.geometry || self._find((f.properties || {}).id)) return;
        if (self.parcels.length >= MAX_PARCELS) { skipped++; return; }
        self.parcels.push(self._makeParcel(f));
      });
      if (!hadPrimary && this.parcels.length) {
        this.parcel = this.parcels[0];
        this._primaryChanged();
      }
      this._selectionChanged();
      if (skipped) this.flash("Najednou lze vybrat nejvýš " + MAX_PARCELS + " parcel");
    },

    removeParcel: function (id) {
      var target = this._find(id);
      if (!target) return;
      if (this.parcels.length === 1) { this.clear(); return; }
      this.parcels = this.parcels.filter(function (p) { return p !== target; });
      if (this.parcel === target) {
        this.parcel = this.parcels[0];
        this._primaryChanged();
      }
      this._selectionChanged();
    },

    toggleParcel: function (feature) {
      if (this._find(feature.properties.id)) this.removeParcel(feature.properties.id);
      else this.addParcels([feature]);
    },

    // Shift+klik: přidá nebo odebere parcelu v daném místě
    addAt: function (latlng) {
      var self = this, selection = this.selectionId;
      this.flash("Zjišťuji parcelu…");
      queryRuian(5, {
        geometry: latlng.lng + "," + latlng.lat, geometryType: "esriGeometryPoint", inSR: 4326,
        spatialRel: "esriSpatialRelIntersects", outFields: "*", returnGeometry: "true", outSR: 4326, f: "geojson"
      }).then(function (features) {
        if (self.selectionId !== selection || !self.active) return;
        self.flash(features.length ? "" : "V tomto místě nebyla nalezena parcela");
        if (features.length) self.toggleParcel(features[0]);
      }).catch(function (err) {
        console.warn("Chyba dotazu na parcelu:", err);
        self.flash("Parcelu se nepodařilo zjistit, služba ČÚZK neodpovídá");
      });
    },

    _find: function (id) {
      return this.parcels.filter(function (p) { return p.id && p.id === id; })[0] || null;
    },

    _makeParcel: function (feature) {
      var props = feature.properties || {};
      feature._isParcel = true;
      var num = props.cisloparcely ||
        (props.kmenovecislo ? props.kmenovecislo + (props.poddelenicisla ? "/" + props.poddelenicisla : "") : "");
      return {
        id: props.id,
        feature: feature,
        number: (props.druhcislovanikod === 1 ? "st. " : "") + num,
        area: Number(props.vymeraparcely) || 0,
        perimeter: Number(props["st_length(shape)"]) || 0,
        geometry: feature.geometry,
        shape: null, loading: null, approximate: false, center: null
      };
    },

    _primaryChanged: function () {
      if (this.options.onPrimaryChange) this.options.onPrimaryChange(this.parcel.feature);
    },

    _selectionChanged: function () {
      this._refresh();
      if (this._onSelection) this._onSelection();
    },

    clear: function () {
      this.setParcel(null);
      if (this.options.onClear) this.options.onClear();
    },

    // Je lišta v mapě zobrazená (zapnutá vrstva hranic parcel)?
    isActive: function () {
      return this.active;
    },

    // Bod uprostřed vybrané parcely
    getCenter: function () {
      return this.parcel ? this._getCenter(this.parcel) : null;
    },

    getBounds: function () {
      return L.geoJSON(this.parcels.map(function (p) { return p.feature; })).getBounds();
    },

    // Posune mapu na vybrané parcely; přiblížení mění jen tehdy, když se nevejdou celé
    centerMap: function () {
      if (!this.parcel) return;
      var map = this.map;
      var bounds = this.getBounds();
      var covered = this._covered || 0; // část mapy zakrytá panelem vrstev (úzké okno)
      var zoom = Math.min(map.getZoom(), map.getBoundsZoom(bounds, false, L.point(covered + 60, 120)));
      var target = map.project(bounds.getCenter(), zoom).add([covered / 2, 0]);
      map.setView(map.unproject(target, zoom), zoom);
    },

    // ---------------------------------------------------------------- lišta
    _buildBar: function () {
      var self = this;
      var bar = L.DomUtil.create("div", "parcel-tools", this.map.getContainer());
      bar.setAttribute("role", "toolbar");
      bar.setAttribute("aria-label", "Nástroje vybrané parcely");
      bar.hidden = true;
      bar.innerHTML =
        '<div class="parcel-tools-row">' +
          '<span class="parcel-tools-name" aria-live="polite"></span>' +
          '<span class="parcel-tools-sep"></span>' +
          ACTIONS.map(function (t) {
            return '<button type="button" class="parcel-tools-btn" data-action="' + t.key + '" aria-label="' + t.label + '" title="' + t.title + '" disabled>' +
              iconHtml(t.icon, t.ga) + '<span>' + t.label + '</span></button>';
          }).join("") +
          '<span class="parcel-tools-sep"></span>' +
          TOOLS.map(function (t) {
            return '<button type="button" class="parcel-tools-btn" data-tool="' + t.key + '" aria-pressed="false" aria-label="' + t.label + '" title="' + t.title + '">' +
              iconHtml(t.icon, t.ga) + '<span>' + t.label + '</span></button>';
          }).join("") +
          (this._menuHtml ? '<span class="parcel-tools-sep"></span>' + this._menuHtml() : "") +
          '<span class="parcel-tools-sep"></span>' +
          '<button type="button" class="parcel-tools-btn parcel-tools-clear" aria-label="Zrušit výběr parcely" title="Zrušit výběr parcely" disabled>' +
            iconHtml('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', "close") + '<span>Zrušit</span></button>' +
        '</div>' +
        '<div class="parcel-tools-note" hidden></div>';

      L.DomEvent.disableClickPropagation(bar);
      L.DomEvent.disableScrollPropagation(bar);

      this.bar = bar;
      this.nameEl = bar.querySelector(".parcel-tools-name");
      this.noteEl = bar.querySelector(".parcel-tools-note");
      this.clearBtn = bar.querySelector(".parcel-tools-clear");

      bar.querySelectorAll("[data-tool]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-tool");
          self.enabled[key] = !self.enabled[key];
          btn.classList.toggle("is-active", self.enabled[key]);
          btn.setAttribute("aria-pressed", String(self.enabled[key]));
          if (self.enabled[key] && self.parcel && self.options.onToolEnabled) self.options.onToolEnabled();
          self._refresh();
        });
      });
      bar.querySelector('[data-action="info"]').addEventListener("click", function () {
        if (!self.parcel || !self.options.onInfo) return;
        // Druhé kliknutí popup zavře
        if (self.infoPopup) { self.map.closePopup(self.infoPopup); return; }
        self._setInfoPopup(self.options.onInfo(self.parcel.feature, self.getCenter(), self.parcels.map(function (p) { return p.feature; })));
      });
      // Popup se zavírá i křížkem, klikem do mapy nebo otevřením jiného
      this.map.on("popupclose", function (e) {
        if (e.popup === self.infoPopup) self._setInfoPopup(null);
      });
      bar.querySelector('[data-action="center"]').addEventListener("click", function () { self.centerMap(); });
      this.clearBtn.addEventListener("click", function () { self.clear(); });

      var relayout = function () { self._layout(); };
      window.addEventListener("resize", relayout);
      if (typeof ResizeObserver !== "undefined") {
        var ro = new ResizeObserver(relayout);
        ro.observe(this.map.getContainer());
        ro.observe(bar);
        var status = document.getElementById("map-floating-status");
        if (status) ro.observe(status);
      }
    },

    // Otevřený popup s údaji o parcele = aktivní tlačítko Informace
    _setInfoPopup: function (popup) {
      this.infoPopup = popup || null;
      var btn = this.bar.querySelector('[data-action="info"]');
      btn.classList.toggle("is-active", !!popup);
      btn.setAttribute("aria-pressed", String(!!popup));
    },

    // Vystředí lištu ve viditelné části mapy a vyhne se stavovému řádku vlevo nahoře
    _layout: function () {
      // Automatický posun mapy při otevření popupu počítá s místem pro lištu a poznámku pod ní
      var popupDefaults = L.Popup.prototype.options;
      if (this.bar.hidden) {
        popupDefaults.autoPanPaddingTopLeft = null;
        return;
      }
      var mapRect = this.map.getContainer().getBoundingClientRect();
      var left = 52, right = 10; // vlevo ovládání mapy
      var sidebar = document.getElementById("sidebar-panel");
      if (sidebar) {
        // V úzkém okně panel vrstev mapu překrývá
        var overlap = mapRect.right - sidebar.getBoundingClientRect().left;
        this._covered = overlap > 0 && mapRect.width - overlap > 260 ? overlap : 0;
        right += this._covered;
      }
      var available = mapRect.width - left - right;
      this.bar.style.maxWidth = available + "px";
      // Když se lišta s popisky nevejde, zůstanou na tlačítkách jen ikony
      this.bar.classList.remove("is-compact");
      if (this.bar.firstChild.offsetWidth > available) this.bar.classList.add("is-compact");

      // Přednost má střed celé viditelné mapy, lišta ale nesmí zajet pod ovládání vlevo
      var width = this.bar.offsetWidth;
      var center = (mapRect.width - right + 10) / 2;
      var x = Math.max(left, Math.min(center - width / 2, mapRect.width - right - width));
      this.bar.style.left = x + "px";

      var top = 12;
      var status = document.getElementById("map-floating-status");
      if (status) {
        var s = status.getBoundingClientRect();
        if (s.width && mapRect.left + x < s.right + 10) top = s.bottom - mapRect.top + 8;
      }
      this.bar.style.top = top + "px";
      popupDefaults.autoPanPaddingTopLeft = L.point(5, top + this.bar.firstChild.offsetHeight + 36);
      if (this._layoutExtra) this._layoutExtra(top + this.bar.firstChild.offsetHeight + 8, right);
    },

    _syncActive: function () {
      var active = !!(this.options.isLayerActive && this.options.isLayerActive());
      if (active === this.active) return;
      var hadSelection = this.isSelected();
      this.active = active;
      this.bar.hidden = !active;
      if (!active && hadSelection) this.clear();
      else this._refresh();
    },

    _updateBar: function () {
      var p = this.parcel, count = this.parcels.length;
      // Bez vybrané parcely je v liště jen krátká nápověda, tlačítka se skryjí (viz CSS)
      if (!p) {
        this.nameEl.textContent = "Pro nástroje vyberte parcelu kliknutím do mapy";
        this.nameEl.title = "";
      } else if (count === 1) {
        this.nameEl.textContent = p.number || "Bez čísla";
        this.nameEl.title = "Číslo vybrané parcely. Další parcely přidáte pomocí Shift + kliknutí do mapy.";
      } else {
        this.nameEl.textContent = count + (count < 5 ? " parcely" : " parcel") + " · " + formatNumber(this.getTotalArea(), 0) + " m²";
        this.nameEl.title = "Vybrané parcely: " + this.parcels.map(function (q) { return q.number; }).join(", ");
      }
      this.bar.classList.toggle("is-empty", !p);
      this.clearBtn.disabled = !p;
      this.bar.querySelectorAll("[data-action]").forEach(function (btn) { btn.disabled = !p; });
      this._layout();
    },

    getTotalArea: function () {
      return this.parcels.reduce(function (sum, p) { return sum + p.area; }, 0);
    },

    _setNote: function (text) {
      this._note = text || "";
      this._showNote();
    },

    // Krátká zpráva pod lištou (má přednost před průběžnou poznámkou)
    flash: function (text) {
      var self = this;
      clearTimeout(this._flashTimer);
      this._flashText = text || "";
      if (text) this._flashTimer = setTimeout(function () { self.flash(""); }, 5000);
      this._showNote();
    },

    _showNote: function () {
      var text = this._flashText || this._note || "";
      this.noteEl.textContent = text;
      this.noteEl.hidden = !text;
      this._layout();
    },

    // --------------------------------------------------------------- data
    // Načte přesnou geometrii parcel, které ji ještě nemají (po dávkách)
    loadShapes: function (parcels) {
      var self = this;
      var missing = parcels.filter(function (p) { return !p.shape && !p.loading; });
      for (var i = 0; i < missing.length; i += 25) this._loadBatch(missing.slice(i, i + 25));
      return Promise.all(parcels.map(function (p) { return p.loading; })).then(function () { return self; });
    },

    _loadBatch: function (batch) {
      var self = this;
      var ids = batch.map(function (p) { return p.id; }).filter(isValidId);
      var request = (ids.length
        ? Promise.all([fetchRings(ids, 5514), fetchRings(ids, 4326)])
        : Promise.resolve([{}, {}])
      ).catch(function (err) {
        console.warn("Přesná geometrie parcel není dostupná, používám přepočet:", err);
        return [{}, {}];
      }).then(function (r) {
        batch.forEach(function (p) {
          var shape = r[0][p.id] && r[1][p.id] ? buildShape(r[0][p.id], r[1][p.id]) : null;
          if (!shape && typeof proj4 !== "undefined") {
            // Náhradní řešení: přepočet již načtené geometrie (bez přesných souřadnic a oblouků)
            var ll = geojsonRings(p.geometry);
            p.approximate = true;
            shape = buildShape(ll.map(function (ring) {
              return ring.map(function (c) { return proj4("EPSG:4326", "EPSG:5514", [c[0], c[1]]); });
            }), ll);
          }
          p.loading = null;
          p.shape = shape || { points: [], sides: [], rings: [], failed: true };
        });
        if (batch.some(function (p) { return self.parcels.indexOf(p) !== -1; })) self._refresh();
      });
      batch.forEach(function (p) { p.loading = request; });
    },

    _getCenter: function (parcel) {
      if (!parcel.center) {
        var map = this.map, z = 20;
        var rings = geojsonRings(parcel.geometry).map(function (ring) {
          return ring.map(function (c) { return map.project([c[1], c[0]], z); });
        });
        if (!rings.length) return null;
        parcel.center = map.unproject(findInnerPoint(rings), z);
      }
      return parcel.center;
    },

    // ----------------------------------------------------------- kreslení
    _refresh: function () {
      var self = this;
      this.shapeLayer.clearLayers();
      this.otherLayer.clearLayers();
      this._updateBar();

      if (this.isSelected()) {
        this.parcels.forEach(function (p) {
          if (p === self.parcel) return;
          L.geoJSON(p.feature, {
            interactive: false,
            style: { color: self.options.color, weight: 3, opacity: 0.95, fillColor: self.options.color, fillOpacity: 0.22 }
          }).addTo(self.otherLayer);
        });
        if (this.enabled.dims || this.enabled.points) {
          this.loadShapes(this.parcels);
          if (this.enabled.dims) this.parcels.forEach(function (p) { if (p.shape) self._drawSides(p); });
          if (this.enabled.points) this.parcels.forEach(function (p) { if (p.shape) self._drawPoints(p); });
        }
      }
      this._renderLabels();
    },

    // Neviditelná širší linie: délka strany po najetí i tam, kde se popisek nevejde
    _drawSides: function (p) {
      var self = this;
      p.shape.sides.forEach(function (side) {
        L.polyline(side.path, { weight: 12, opacity: 0 })
          .bindTooltip((side.isArc ? "Oblouk " : "Strana ") + self._formatLength(side), { sticky: true, className: "parcel-tools-tip" })
          .addTo(self.shapeLayer);
      });
    },

    _drawPoints: function (p) {
      var self = this;
      p.shape.points.forEach(function (pt) {
        L.circleMarker(pt.latlng, {
          radius: 4, weight: 2, color: self.options.color || "#b85454", fillColor: "#ffffff", fillOpacity: 1
        })
          .bindTooltip(
            "<b>Lomový bod</b><br>" +
            (p.approximate ? "Souřadnice S-JTSK nejsou dostupné"
              : "Y " + formatNumber(pt.y, 2) + "<br>X " + formatNumber(pt.x, 2)),
            { direction: "top", offset: [0, -6], className: "parcel-tools-tip" })
          .addTo(self.shapeLayer);
      });
    },

    _formatLength: function (side) {
      return formatNumber(side.length, 2) + " m";
    },

    _addLabel: function (latlng, className, html, angle) {
      L.marker(latlng, {
        interactive: false, keyboard: false,
        icon: L.divIcon({
          className: "parcel-label-anchor",
          html: '<span class="parcel-label ' + className + '"' +
            (angle ? ' style="transform:translate(-50%,-50%) rotate(' + angle.toFixed(4) + 'rad)"' : "") + '>' + html + '</span>',
          iconSize: [0, 0]
        })
      }).addTo(this.labelLayer);
    },

    // Popisky se skládají podle důležitosti (výměra, pak nejdelší strany);
    // co by se překrývalo, se objeví po přiblížení
    _renderLabels: function () {
      var self = this, map = this.map;
      this.labelLayer.clearLayers();
      if (!this.isSelected()) { this._setNote(""); return; }

      var boxes = [], note = "";
      var view = map.getBounds().pad(0.25);

      function tryPlace(box) {
        if (boxes.some(function (b) { return boxesOverlap(b, box); })) return false;
        boxes.push(box);
        return true;
      }

      // Štítek uprostřed parcely: výměra a obvod
      if (this.enabled.area) {
        this.parcels.forEach(function (p) {
          var center = self._getCenter(p);
          if (!center || !view.contains(center)) return;
          var main = p.area ? formatNumber(p.area, 0) + " m²" : "Výměra neuvedena";
          var sub = [
            p.area >= 10000 ? formatNumber(p.area / 10000, 4) + " ha" : "",
            p.perimeter ? "obvod " + formatNumber(p.perimeter, 2) + " m" : ""
          ].filter(Boolean).join(" · ");
          var box = makeBox(map.latLngToLayerPoint(center), Math.max(main.length * 8.5, sub.length * 6) + 22, sub ? 42 : 28, 0);
          // U jedné parcely je štítek vždy, u více parcel jen kde se vejde
          if (!tryPlace(box) && self.parcels.length === 1) boxes.push(box);
          else if (boxes[boxes.length - 1] !== box) return;
          self._addLabel(center, "parcel-label-area", main + (sub ? "<small>" + sub + "</small>" : ""));
        });
      }

      if (this.enabled.dims || this.enabled.points) {
        var ready = this.parcels.filter(function (p) { return p.shape; });
        if (ready.length < this.parcels.length) {
          note = "Načítám hranice parcel…";
        } else if (ready.some(function (p) { return p.shape.failed; })) {
          note = "Hranici parcely se nepodařilo načíst";
        }
        if (this.enabled.dims) {
          var inView = 0, placed = 0;
          // Výřez mapy bez okrajů, lišty nahoře a případně překrývajícího panelu vrstev
          var size = map.getSize();
          var visible = L.bounds(
            map.containerPointToLayerPoint([25, self.bar.offsetTop + self.bar.offsetHeight + 10]),
            map.containerPointToLayerPoint([size.x - (self._covered || 0) - 25, size.y - 25])
          );
          var known = {}, sides = [];
          ready.forEach(function (p) {
            p.shape.sides.forEach(function (side) {
              if (known[side.key]) return;
              known[side.key] = true;
              sides.push(side);
            });
          });
          sides.sort(function (a, b) { return b.length - a.length; }).forEach(function (side) {
            var a = map.latLngToLayerPoint(side.path[0]);
            var b = map.latLngToLayerPoint(side.path[side.path.length - 1]);
            var mid = side.path.length === 3
              ? map.latLngToLayerPoint(side.path[1])
              : L.point((a.x + b.x) / 2, (a.y + b.y) / 2);
            // Strana přesahuje výřez: popisek patří doprostřed její viditelné části
            if (side.path.length === 2 && !visible.contains(mid)) {
              var clipped = L.LineUtil.clipSegment(a, b, visible);
              if (clipped) mid = clipped[0].add(clipped[1]).divideBy(2);
            }
            var latlng = map.layerPointToLatLng(mid);
            if (!view.contains(latlng)) return;
            inView++;
            var angle = Math.atan2(b.y - a.y, b.x - a.x);
            if (angle > Math.PI / 2) angle -= Math.PI;
            if (angle <= -Math.PI / 2) angle += Math.PI;
            var text = self._formatLength(side);
            if (!tryPlace(makeBox(mid, text.length * 6 + 8, LABEL_HEIGHT, angle))) return;
            placed++;
            self._addLabel(latlng, "parcel-label-dim", text, angle);
          });
          if (!note && placed < inView) {
            note = "Popsáno " + placed + " z " + inView + " stran – další po přiblížení nebo najetí myší";
          }
          if (ready.some(function (p) { return p.approximate; })) note = "Přibližné rozměry (přesná data ČÚZK nejsou dostupná)";
        }
      }
      this._setNote(note);
    }
  };

  // Pomocné funkce pro parcel-tools-extra.js
  ParcelTools.util = {
    queryRuian: queryRuian, formatNumber: formatNumber, geojsonRings: geojsonRings,
    isValidId: isValidId, dist: dist, ICON: ICON, iconHtml: iconHtml, MAX_PARCELS: MAX_PARCELS
  };

  window.ParcelTools = ParcelTools;
})();
