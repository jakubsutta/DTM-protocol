/* ==========================================================================
   Hranice katastrálních území – vlastní vektorová vrstva (Leaflet)
   Data: ČÚZK RÚIAN, ArcGIS REST MapServer/7 (KatastralniUzemi) → GeoJSON
   Stahuje jen KÚ v aktuálním výřezu mapy, kreslí je vlastním stylem
   a přidává popisky s názvem KÚ.

   Použití:  var vrstva = new L.KuBoundaryLayer({ opacity: 0.9 });
             vrstva.addTo(map); vrstva.setOpacity(0.5);
   Vzhled se mění v KU_STYLE níže; barvu si moduly nastavují přes options.style
   (DTM modrá, Katastr červená).

   Stejnou vrstvou lze kreslit i jiné celky z RÚIAN se stejnými poli kod/nazev,
   např. kraje (MapServer/17 VyssiUzemneSamospravnyCelek):
     new L.KuBoundaryLayer({ queryUrl: L.KuBoundaryLayer.RUIAN + "/17/query",
       pane: "krajHranicePane", detail: function (z) { … }, style: { minZoom: 6, … } });
   ========================================================================== */
(function () {
  "use strict";

  if (typeof L === "undefined") return;

  var RUIAN_URL = "https://ags.cuzk.cz/arcgis/rest/services/RUIAN/MapServer";
  var KU_QUERY_URL = RUIAN_URL + "/7/query";

  // Výchozí vzhled hranic KÚ
  var KU_STYLE = {
    color: "#6d28d9",        // barva hranice
    weight: 2.4,             // tloušťka hranice
    dashArray: "12 5 2 5",   // čerchovaná čára (čárka–tečka) jako značka hranice KÚ
    haloColor: "#ffffff",    // světlý lem pod čarou (čitelnost nad ortofotem)
    haloWeight: 6,
    haloOpacity: 0.7,
    labelColor: "#4c1d95",   // barva názvu KÚ
    minZoom: 12,             // od jakého přiblížení se hranice načítají
    labelMinZoom: 13         // od jakého přiblížení se zobrazují názvy KÚ
  };

  // Styly popisků se vloží jednou do stránky (vrstva je soběstačná)
  function injectLabelCss() {
    if (document.getElementById("ku-hranice-css")) return;
    var css =
      ".ku-label{background:none;border:none;pointer-events:none;}" +
      ".ku-label-inner{position:absolute;left:0;top:0;transform:translate(-50%,-50%);" +
        "display:flex;flex-direction:column;align-items:center;white-space:nowrap;line-height:1.15;" +
        "font-family:inherit;}" +
      // Bílé halo: plný obrys pod písmem (paint-order) + měkký stín kolem
      ".ku-label-name{font-size:12.5px;font-weight:800;letter-spacing:0.03em;" +
        "-webkit-text-stroke:4px rgba(255,255,255,0.95);paint-order:stroke fill;" +
        "text-shadow:0 0 4px rgba(255,255,255,0.9),0 0 8px rgba(255,255,255,0.7),0 1px 2px rgba(0,0,0,0.25);}";
    var el = document.createElement("style");
    el.id = "ku-hranice-css";
    el.textContent = css;
    document.head.appendChild(el);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // Bod uvnitř polygonu (ray casting) – ring v [lng, lat]
  function pointInRing(lng, lat, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  // Bod pro popisek: v největší části polygonu, uvnitř a co nejblíž středu
  function labelPoint(geometry) {
    if (!geometry) return null;
    var polys = geometry.type === "Polygon" ? [geometry.coordinates]
      : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
    var best = null, bestSpan = -1;
    polys.forEach(function (poly) {
      var ring = poly[0] || [];
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      ring.forEach(function (c) {
        if (c[0] < minX) minX = c[0]; if (c[0] > maxX) maxX = c[0];
        if (c[1] < minY) minY = c[1]; if (c[1] > maxY) maxY = c[1];
      });
      var span = (maxX - minX) * (maxY - minY);
      if (span > bestSpan) { bestSpan = span; best = { poly: poly, minX: minX, minY: minY, maxX: maxX, maxY: maxY }; }
    });
    if (!best) return null;

    var cx = (best.minX + best.maxX) / 2, cy = (best.minY + best.maxY) / 2;
    var isInside = function (x, y) {
      if (!pointInRing(x, y, best.poly[0])) return false;
      for (var h = 1; h < best.poly.length; h++) if (pointInRing(x, y, best.poly[h])) return false;
      return true;
    };
    if (isInside(cx, cy)) return L.latLng(cy, cx);

    var n = 12, found = null, foundDist = Infinity;
    for (var i = 1; i < n; i++) {
      for (var j = 1; j < n; j++) {
        var x = best.minX + (best.maxX - best.minX) * i / n;
        var y = best.minY + (best.maxY - best.minY) * j / n;
        if (!isInside(x, y)) continue;
        var d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (d < foundDist) { foundDist = d; found = L.latLng(y, x); }
      }
    }
    return found || L.latLng(cy, cx);
  }

  L.KuBoundaryLayer = L.LayerGroup.extend({
    options: {
      opacity: 1,
      pane: "kuHranicePane",
      zIndex: 430,
      attribution: "ČÚZK RÚIAN (katastrální území)",
      style: null,
      queryUrl: null,          // jiná vrstva RÚIAN (výchozí KÚ = MapServer/7)
      detail: null             // function (zoom) → maxAllowableOffset ve stupních
    },

    initialize: function (options) {
      L.setOptions(this, options);
      L.LayerGroup.prototype.initialize.call(this, []);
      this._style = L.extend({}, KU_STYLE, this.options.style || {});
      this._cache = {};        // kod → { feature, detail, label }
      this._loaded = [];       // [{ bounds, detail }] – už stažená území
      this._requestId = 0;
    },

    getAttribution: function () {
      return this.options.attribution;
    },

    onAdd: function (map) {
      injectLabelCss();
      var paneName = this.options.pane;
      if (!map.getPane(paneName)) {
        var pane = map.createPane(paneName);
        pane.style.zIndex = this.options.zIndex;
        pane.style.pointerEvents = "none";
      }
      map.getPane(paneName).style.opacity = this.options.opacity;
      L.LayerGroup.prototype.onAdd.call(this, map);
      map.on("moveend", this._update, this);
      this._update();
    },

    onRemove: function (map) {
      map.off("moveend", this._update, this);
      this._requestId++;
      L.LayerGroup.prototype.onRemove.call(this, map);
      this.clearLayers();
    },

    setOpacity: function (opacity) {
      this.options.opacity = opacity;
      if (this._map && this._map.getPane(this.options.pane)) {
        this._map.getPane(this.options.pane).style.opacity = opacity;
      }
      return this;
    },

    // Míra zjednodušení geometrie (ve stupních) podle přiblížení
    _detailForZoom: function (zoom) {
      if (typeof this.options.detail === "function") return this.options.detail(zoom);
      return zoom >= 15 ? 0.00001 : 0.0001;
    },

    _update: function () {
      var map = this._map;
      if (!map) return;
      var zoom = map.getZoom();

      if (zoom < this._style.minZoom) {
        this.clearLayers();
        return;
      }

      var view = map.getBounds().pad(0.25);
      var detail = this._detailForZoom(zoom);
      var covered = this._loaded.some(function (item) {
        return item.detail <= detail && item.bounds.contains(view);
      });

      this._render();
      if (!covered) this._fetch(view, detail);
    },

    _fetch: function (bounds, detail) {
      var self = this;
      var reqId = ++this._requestId;
      var url = (this.options.queryUrl || KU_QUERY_URL) +
        "?geometry=" + encodeURIComponent([bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()].join(",")) +
        "&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects" +
        "&outFields=kod,nazev&returnGeometry=true&outSR=4326" +
        "&maxAllowableOffset=" + detail + "&geometryPrecision=6&f=geojson";

      fetch(url)
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (data) {
          if (reqId !== self._requestId || !self._map) return;
          (data && data.features ? data.features : []).forEach(function (f) {
            var kod = f.properties ? f.properties.kod : null;
            if (kod == null) return;
            var cached = self._cache[kod];
            if (!cached || cached.detail > detail) {
              self._cache[kod] = { feature: f, detail: detail, label: labelPoint(f.geometry) };
            }
          });
          self._loaded.push({ bounds: bounds, detail: detail });
          self._render();
        })
        .catch(function (err) {
          console.warn("Hranice (" + self.options.attribution + "): nepodařilo se načíst data z RÚIAN", err);
        });
    },

    _render: function () {
      var map = this._map;
      if (!map) return;
      this.clearLayers();

      var style = this._style;
      var pane = this.options.pane;
      var zoom = map.getZoom();
      var view = map.getBounds().pad(0.5);
      var showLabels = zoom >= style.labelMinZoom;
      var self = this;

      Object.keys(this._cache).forEach(function (kod) {
        var item = self._cache[kod];
        var geo = L.geoJSON(item.feature, {
          pane: pane,
          interactive: false,
          style: { color: style.haloColor, weight: style.haloWeight, opacity: style.haloOpacity, fill: false, lineJoin: "round" }
        });
        if (!view.intersects(geo.getBounds())) return;
        self.addLayer(geo);
        self.addLayer(L.geoJSON(item.feature, {
          pane: pane,
          interactive: false,
          style: { color: style.color, weight: style.weight, dashArray: style.dashArray, opacity: 1, fill: false, lineJoin: "round" }
        }));

        if (showLabels && item.label) {
          var props = item.feature.properties || {};
          self.addLayer(L.marker(item.label, {
            pane: pane,
            interactive: false,
            keyboard: false,
            icon: L.divIcon({
              className: "ku-label",
              iconSize: [0, 0],
              html:
                '<div class="ku-label-inner">' +
                  '<span class="ku-label-name" style="color:' + style.labelColor + ';">' + escapeHtml(props.nazev) + '</span>' +
                '</div>'
            })
          }));
        }
      });
    }
  });

  L.KuBoundaryLayer.RUIAN = RUIAN_URL;
})();
