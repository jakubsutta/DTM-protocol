/* ==========================================================================
   Adresní místa (čísla domů) – vlastní vrstva kreslená na canvas (Leaflet)
   Data: ČÚZK RÚIAN, ArcGIS REST MapServer/1 (AdresniMisto) → GeoJSON
   Stahuje jen adresní místa v aktuálním výřezu (od přiblížení 17),
   kreslí bod a číslo „popisné/orientační“ s bílým halo. Canvas místo
   HTML popisků = plynulé posouvání i s tisíci body.

   Použití:  var vrstva = new L.AddressPointLayer({ opacity: 0.9, style: { color: "#1d4ed8" } });
             vrstva.addTo(map); vrstva.setOpacity(0.5);
   Vzhled se mění v ADDR_STYLE níže (nebo přes options.style).
   ========================================================================== */
(function () {
  "use strict";

  if (typeof L === "undefined") return;

  var ADDR_QUERY_URL = "https://ags.cuzk.cz/arcgis/rest/services/RUIAN/MapServer/1/query";

  // Výchozí vzhled adresních míst
  var ADDR_STYLE = {
    color: "#1d4ed8",          // barva bodu a čísla
    haloColor: "#ffffff",      // bílé halo pod textem
    pointRadius: 2.2,          // poloměr bodu adresního místa
    fontSize: 11,              // velikost čísla při přiblížení 17
    fontSizeDetail: 12.5,      // velikost čísla od přiblížení 19
    fontFamily: "Inter, -apple-system, 'Segoe UI', Roboto, sans-serif",
    minZoom: 17,               // od jakého přiblížení se adresní místa načítají a kreslí
    maxCached: 40000           // pojistka proti neomezenému růstu paměti
  };

  // Text čísla: popisné/orientační + písmeno (např. 1234/5a)
  function addressLabel(p) {
    var cd = p.cislodomovni != null ? String(p.cislodomovni) : "";
    var co = p.cisloorientacni != null ? String(p.cisloorientacni) : "";
    var pis = p.cisloorientacnipismeno ? String(p.cisloorientacnipismeno) : "";
    if (cd && co) return cd + "/" + co + pis;
    return cd || (co + pis);
  }

  L.AddressPointLayer = L.Layer.extend({
    options: {
      opacity: 1,
      pane: "overlayPane",
      attribution: "ČÚZK RÚIAN (adresní místa)",
      style: null
    },

    initialize: function (options) {
      L.setOptions(this, options);
      this._style = L.extend({}, ADDR_STYLE, this.options.style || {});
      this._points = {};       // kod → { lat, lng, text }
      this._count = 0;
      this._loaded = [];       // už stažené výřezy (L.LatLngBounds)
      this._requestId = 0;
    },

    getAttribution: function () {
      return this.options.attribution;
    },

    onAdd: function (map) {
      var canvas = this._canvas = L.DomUtil.create("canvas", "leaflet-zoom-hide address-points-canvas");
      canvas.style.position = "absolute";
      canvas.style.pointerEvents = "none";
      canvas.style.opacity = this.options.opacity;
      this.getPane().appendChild(canvas);
      this._ctx = canvas.getContext("2d");

      map.on("move", this._redraw, this);
      map.on("moveend resize", this._onMoveEnd, this);
      this._onMoveEnd();
    },

    onRemove: function (map) {
      map.off("move", this._redraw, this);
      map.off("moveend resize", this._onMoveEnd, this);
      this._requestId++;
      L.DomUtil.remove(this._canvas);
      this._canvas = this._ctx = null;
    },

    setOpacity: function (opacity) {
      this.options.opacity = opacity;
      if (this._canvas) this._canvas.style.opacity = opacity;
      return this;
    },

    _onMoveEnd: function () {
      var map = this._map;
      if (!map) return;
      this._redraw();
      if (map.getZoom() < this._style.minZoom) return;

      var view = map.getBounds();
      var covered = this._loaded.some(function (b) { return b.contains(view); });
      if (!covered) this._fetch(view.pad(0.3));
    },

    _fetch: function (bounds) {
      var self = this;
      var reqId = ++this._requestId;
      var url = ADDR_QUERY_URL +
        "?geometry=" + encodeURIComponent([bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()].join(",")) +
        "&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects" +
        "&outFields=kod,cislodomovni,cisloorientacni,cisloorientacnipismeno" +
        "&returnGeometry=true&outSR=4326&geometryPrecision=6&f=geojson";

      fetch(url)
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (data) {
          if (reqId !== self._requestId || !self._map) return;

          // Pojistka paměti: při velkém množství bodů začneme s čistou cache
          if (self._count > self._style.maxCached) {
            self._points = {};
            self._count = 0;
            self._loaded = [];
          }

          (data && data.features ? data.features : []).forEach(function (f) {
            var p = f.properties || {};
            var g = f.geometry;
            if (p.kod == null || !g || g.type !== "Point") return;
            if (!self._points[p.kod]) self._count++;
            self._points[p.kod] = { lat: g.coordinates[1], lng: g.coordinates[0], text: addressLabel(p) };
          });
          self._loaded.push(bounds);
          self._redraw();
        })
        .catch(function (err) {
          console.warn("Adresní místa: nepodařilo se načíst data z RÚIAN", err);
        });
    },

    _redraw: function () {
      var map = this._map;
      var canvas = this._canvas;
      if (!map || !canvas) return;

      var size = map.getSize();
      var dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(size.x * dpr) || canvas.height !== Math.round(size.y * dpr)) {
        canvas.width = Math.round(size.x * dpr);
        canvas.height = Math.round(size.y * dpr);
        canvas.style.width = size.x + "px";
        canvas.style.height = size.y + "px";
      }
      L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]));

      var ctx = this._ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.x, size.y);

      var zoom = map.getZoom();
      var style = this._style;
      if (zoom < style.minZoom) return;

      var fontSize = zoom >= 19 ? style.fontSizeDetail : style.fontSize;
      ctx.font = "700 " + fontSize + "px " + style.fontFamily;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.lineJoin = "round";

      // Jednoduché potlačení překryvů: obsazené buňky mřížky
      var occupied = {};
      var cell = 8;
      var margin = 40;
      var points = this._points;
      var labelGap = style.pointRadius + 2;

      Object.keys(points).forEach(function (kod) {
        var pt = points[kod];
        var cp = map.latLngToContainerPoint([pt.lat, pt.lng]);
        if (cp.x < -margin || cp.y < -margin || cp.x > size.x + margin || cp.y > size.y + margin) return;

        // Bod adresního místa
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, style.pointRadius, 0, Math.PI * 2);
        ctx.fillStyle = style.color;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = style.haloColor;
        ctx.stroke();

        if (!pt.text) return;

        // Číslo nad bodem – jen pokud se nepřekrývá s už nakresleným
        var w = ctx.measureText(pt.text).width + 4;
        var h = fontSize + 2;
        var x0 = Math.floor((cp.x - w / 2) / cell), x1 = Math.floor((cp.x + w / 2) / cell);
        var y0 = Math.floor((cp.y - labelGap - h) / cell), y1 = Math.floor((cp.y - labelGap) / cell);
        var gx, gy;
        for (gx = x0; gx <= x1; gx++) {
          for (gy = y0; gy <= y1; gy++) {
            if (occupied[gx + ":" + gy]) return;
          }
        }
        for (gx = x0; gx <= x1; gx++) {
          for (gy = y0; gy <= y1; gy++) occupied[gx + ":" + gy] = true;
        }

        ctx.lineWidth = 3.5;
        ctx.strokeStyle = style.haloColor;
        ctx.strokeText(pt.text, cp.x, cp.y - labelGap);
        ctx.fillStyle = style.color;
        ctx.fillText(pt.text, cp.x, cp.y - labelGap);
      });
    }
  });
})();
