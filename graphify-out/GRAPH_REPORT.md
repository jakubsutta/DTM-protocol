# Graph Report - DTM-protocol  (2026-12-12)

## Corpus Check
- Large corpus: 178 files · ~646,174 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 1322 nodes · 2248 edges · 86 communities (53 shown, 33 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 147 edges (avg confidence: 0.86)
- Token cost: 1,756,985 input · 0 output

## Community Hubs (Navigation)
- Šablona textových pasportů
- Modul DTM – mapová aplikace
- Modul Katastr – mapová aplikace
- Sdílené moduly pasportů
- Technické karty (export)
- Konvence projektu a generátor map
- Info o obci a JVF validátor
- Karty nástrojů v rozcestníku
- Export do Wordu (docx.js)
- Vzhled a novinky rozcestníku
- Export vrstev SHP
- Pasport zeleně a JVF protokoly
- Protokoly vložení a předání
- 3D prohlížeč a export tabulek
- Generátor map – panel
- Design systém a Atomicon core
- Obecní parcely a vyhledávání RÚIAN
- Generátor map – rozvržení
- Izometrické diorama (easter egg)
- Generátor map – mapa
- Metodika DTM – aplikace
- Svažitost plochy (DMR 5G)
- Obrázkové nástroje (canvas PNG)
- Plovoucí akce a propagace
- Maskot J.E.N.D.A.
- Kontroly JVF (topologie)
- Nový vzhled rozcestníku (v2)
- Info o obci – pomocné funkce
- Pasport OR – vyhledání obce
- Generátor map – data SHP
- Generátor map – legenda
- Pasport OR – náhled a editory
- Zvýraznění náhledu OR/VO
- Pasport VO – tabulky
- Pasport VOD – tabulky
- Generátor map – šablony
- Prohlídka rozcestníku
- Pasport VO – rozvaděče RVO
- Info o obci – mapa
- Katalog dopravních značek
- Pasport NDZ – vyhledání obce
- Pasport NDZ – živý náhled
- Pasport VO – vyhledání obce
- Pasport VOD – živý náhled
- Info o obci – hledání
- Kontroly JVF (syntaxe)
- Generátor map – vykreslení
- Generátor kalendáře
- Pasport NDZ – tabulky
- Pasport VOD – vyhledání obce
- Info o obci – vykreslení
- Pasport VO – import XLSX
- Generátor map – popisky
- Hranice katastrálních území
- Sbalování sekcí rozcestníku
- Oblíbené nástroje
- Upozornění v hlavičce
- Tlačítko Prohlídka
- Pauza – závod na čas
- Pauza – detekce mobilu
- Zavření easter eggu
- Návod – anotace
- Kalendář – formát stránky

## God Nodes (most connected - your core abstractions)
1. `Export vrstev SHP (tools/analyza)` - 37 edges
2. `Generátor textu – Pasport DZ (svislé dopravní značení)` - 24 edges
3. `Svažitost plochy – DMR 5G (tools/analyza)` - 22 edges
4. `Dotčené parcely (tools/analyza/Find-parcel)` - 21 edges
5. `Text_Pasport-ZEL.html (Generátor textu – Pasport zeleně)` - 18 edges
6. `Generátor textu – Pasport komunikací` - 17 edges
7. `JVF DTM Validátor (apps/jvf-validator)` - 16 edges
8. `Generátor textu – Pasport hřbitova` - 16 edges
9. `Generátor textu – Aktualizace pasportu` - 15 edges
10. `buildV2()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Import SHP dat a kategorizace (experimentální)` --semantically_similar_to--> `loadFiles()`  [INFERRED] [semantically similar]
  apps/map-generator/index.html → tools/analyza/Export-SHP.html
- `fetchObecSuggestions() – RÚIAN obec/adresa` --semantically_similar_to--> `Hledání obce podle názvu (našeptávač RÚIAN)`  [INFERRED] [semantically similar]
  tools/analyza/Svazitost-plochy.html → apps/city-info/index.html
- `pushHistory() / undo() / redo() – historie (JSON snapshoty)` --semantically_similar_to--> `savePagesToStorage() – localStorage atomicon_table_export_data`  [AMBIGUOUS] [semantically similar]
  tools/experimentalni/navod-kontrola.html → tools/exporty/Table_Export.html
- `parseRec()` --indirect_call--> `walk()`  [INFERRED]
  apps/jvf-validator/jvf_checks.js → assets/js/pasport/docx.js
- `Plovoucí akce: PDF, Uložit/Načíst šablonu, Obnovit` --implements--> `Plovoucí akční lišta vpravo od náhledu (preview-actions)`  [INFERRED]
  apps/map-generator/index.html → CLAUDE.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Správa oblíbených nástrojů** — index_savefavorites, index_renderfavorites, index_updatecardfavoritestates, index_ls_dtm_favorite_tools, index_favorites_section [EXTRACTED 1.00]
- **Volba vzhledu a pozadí** — index_head_appearance_init, index_applyhubtheme, index_applyhubbg, index_setthememenuopen, index_loadbgthumbs, index_theme_picker [EXTRACTED 1.00]
- **Karty textových pasportů (KOM, DZ, NDZ, KAN, VOD, VO, OR, HRB, ZEL, AKT)** — index_card_kom, index_card_dz, index_card_ndz, index_card_kan, index_card_vod, index_card_vo, index_card_or, index_card_hrb, index_card_zel, index_card_akt [EXTRACTED 1.00]
- **Načítání symbolu značky s postupnými záložními URL a generovaným SVG** — tools_databaze_seznam_dz_getcandidateurls, tools_databaze_seznam_dz_handleimgfallback, tools_databaze_seznam_dz_generatecleansvgdatauri, tools_databaze_seznam_dz_wikimedia_commons_special_filepath [EXTRACTED 1.00]
- **Filtrování a vykreslení katalogu značek (skupina, podkategorie, hledání, pohled)** — tools_databaze_seznam_dz_filtercategory, tools_databaze_seznam_dz_filtersubcategory, tools_databaze_seznam_dz_setviewmode, tools_databaze_seznam_dz_getfilteredsigns, tools_databaze_seznam_dz_rendersigns [EXTRACTED 1.00]
- **Kopírování do schránky s toast notifikací** — tools_databaze_seznam_dz_copymodaldata, tools_databaze_seznam_dz_copytext, tools_databaze_seznam_dz_fallbackcopy, tools_databaze_seznam_dz_showtoast [EXTRACTED 1.00]
- **Vyhledání obce: našeptávač RÚIAN → lokalizace → propsání do základních údajů** — tools_exporty_card_export_onobecinput, tools_exporty_card_export_fetchobecsuggestions, tools_exporty_card_export_locatecity, tools_exporty_card_export_updateobecfieldvalues, tools_exporty_card_export_ruian_mapserver_obce, tools_exporty_card_export_nominatim_geocoding [EXTRACTED 1.00]
- **Mapa karty: Leaflet OSM + ČÚZK WMS parcely + kreslená geometrie** — tools_exporty_card_export_initcardmap, tools_exporty_card_export_updatecuzkwmslayer, tools_exporty_card_export_rendercardmapgeometry, tools_exporty_card_export_onmapclick, tools_exporty_card_export_cuzk_wms_katastralni_mapa, tools_exporty_card_export_mapinstances [EXTRACTED 1.00]
- **Perzistence karet: localStorage + JSON záloha/obnova + výchozí vzor** — tools_exporty_card_export_savecardstostorage, tools_exporty_card_export_loadcardsfromstorage, tools_exporty_card_export_exportcardstojson, tools_exporty_card_export_importcardsfromjson, tools_exporty_card_export_resetalltodefault, tools_exporty_card_export_cardsdata [INFERRED 0.85]
- **Převod S-JTSK (EPSG:5514) ↔ WGS84 přes proj4 s 7prvkovou Helmertovou transformací** — apps_jvf_validator_index, tools_analyza_export_shp_maketransform, tools_analyza_find_parcel_parsepoint, tools_analyza_export_shp_prj_5514 [INFERRED 0.85]
- **Vyhledání obce/adresy přes RÚIAN ArcGIS MapServer (vrstva 12 / 1)** — tools_analyza_find_parcel_lookupobec, tools_analyza_svazitost_plochy_fetchobecsuggestions, tools_analyza_svazitost_plochy_locatecity, apps_city_info_index_name_search [INFERRED 0.85]
- **Aplikace sdílející design-system.css a atomicon-core.js** — apps_city_info_index, apps_metodika_dtm_index, apps_modul_dtm_index, apps_modul_katastr_index, readme_design_system_css, readme_atomicon_core_js [EXTRACTED 1.00]
- **Pixel-art maskot J.E.N.D.A. (paleta JP, stejná předloha) ve všech easter egg stránkách** — tools_easter_egg_stupkova_18_jenda, tools_easter_egg_horni_namesti_jenda, tools_easter_egg_pauza_sprites [EXTRACTED 1.00]
- **Nástroje s plovoucí lištou preview-actions (PDF/PNG/záloha vpravo od náhledu)** — tools_exporty_calendar_generator_rendercalendar, tools_experimentalni_navod_kontrola_snapshot, tools_experimentalni_obec_ga_banner_pngblob, tools_exporty_table_export_exporttablestojson [EXTRACTED 1.00]
- **Izometrický render pipeline diorama (projekce, statická vrstva, hranoly, budovy, snímek, smyčka)** — tools_easter_egg_stupkova_18_proj, tools_easter_egg_stupkova_18_drawground, tools_easter_egg_stupkova_18_prism, tools_easter_egg_stupkova_18_building, tools_easter_egg_stupkova_18_frame, tools_easter_egg_stupkova_18_loop [EXTRACTED 1.00]
- **Textové pasporty sdílející šablonu (formulář vlevo, A4 náhled, RÚIAN mapa, Quill, akční lišta)** — tools_pasporty_text_pasport_akt_tool, tools_pasporty_text_pasport_dz_tool, tools_pasporty_text_pasport_hrb_tool, tools_pasporty_text_pasport_kan_tool, tools_pasporty_text_pasport_kom_tool [INFERRED 0.95]
- **Tabulka seznamu DZ: kód → normalizace → katalog názvu → symbol s fallbackem** — tools_pasporty_text_pasport_dz_updatetabledata, tools_pasporty_text_pasport_dz_normalizedzkod, tools_pasporty_text_pasport_dz_dzcatalog, tools_pasporty_text_pasport_dz_rendertablepreview, tools_pasporty_text_pasport_dz_getdzsymbolurl, tools_pasporty_text_pasport_dz_handledzimgerror, tools_pasporty_text_pasport_dz_dzwikifiles [EXTRACTED 1.00]
- **Vyhledání obce a automatické vyplnění formuláře** — tools_pasporty_text_pasport_akt_ruian_obec_lookup, tools_pasporty_text_pasport_akt_nominatim_fallback, tools_pasporty_text_pasport_akt_placeholder_substitution_pattern, tools_pasporty_text_pasport_akt_locatecity, tools_pasporty_text_pasport_akt_fillobecname, tools_pasporty_text_pasport_akt_fillokreskraj [EXTRACTED 1.00]
- **Rodina generátorů textových pasportů (NDZ, OR, VO, VOD) se sdíleným kódem a moduly assets/js/pasport** — tools_pasporty_text_pasport_ndz, tools_pasporty_text_pasport_or, tools_pasporty_text_pasport_vo, tools_pasporty_text_pasport_vod, assets_js_pasport_backup, assets_js_pasport_checks, assets_js_pasport_docx [EXTRACTED 1.00]
- **Import XLSX/CSV pasportu VO do Tab. 1 a Tab. 2** — tools_pasporty_text_pasport_vo_handlexlsxupload, tools_pasporty_text_pasport_vo_findheaderrowindex, tools_pasporty_text_pasport_vo_parsepasportvorows, tools_pasporty_text_pasport_vo_rendervotable, tools_pasporty_text_pasport_vo_votabledata [EXTRACTED 1.00]
- **Rozlišení symbolu DZ: kód → normalizace → lokální SVG → Wikimedia fallback** — tools_pasporty_text_pasport_ndz_normalizedzkod, tools_pasporty_text_pasport_ndz_getdzsymbolurl, tools_pasporty_text_pasport_ndz_handledzimgerror, tools_pasporty_text_pasport_ndz_dzwikifiles, tools_pasporty_text_pasport_ndz_dzcatalog [EXTRACTED 1.00]
- **Vyhledání obce přes RÚIAN s fallbackem na Nominatim** — tools_pasporty_text_pasport_zel_fetchobecsuggestions, tools_pasporty_text_pasport_zel_locatecity, tools_protokoly_protokol_jvf_validace_fetchobecsuggestions, tools_protokoly_protokol_jvf_validace_locatecity, tools_pasporty_text_pasport_zel_ruian_obec_lookup [INFERRED 0.85]
- **Pipeline zápisu DUI do JVF (analýza, validace, sestavení, export)** — tools_protokoly_jvf_dui_analyze, tools_protokoly_jvf_dui_validate, tools_protokoly_jvf_dui_builddui, tools_protokoly_jvf_dui_buildoutput, tools_protokoly_jvf_dui_exportall [EXTRACTED 1.00]
- **Canvas nástroje pro tvorbu PNG obrázků (manuál, mockup)** — tools_pomucky_gisadmin_manual_img_render, tools_pomucky_gisadmin_manual_img_exportcanvas, tools_propagace_mockup_web_draw, tools_propagace_mockup_web_save, tools_propagace_mockup_web_drawbackground [INFERRED 0.75]
- **Vyhledání obce a zobrazení hranice v mapě (RUIAN + Nominatim fallback)** — tools_protokoly_protokol_dtm_vlozeni_onobecinput, tools_protokoly_protokol_dtm_vlozeni_fetchobecsuggestions, tools_protokoly_protokol_dtm_vlozeni_selectobec, tools_protokoly_protokol_dtm_vlozeni_locatecity, tools_protokoly_protokol_dtm_vlozeni_cuzk_ruian_obec, tools_protokoly_protokol_dtm_vlozeni_nominatim_fallback, tools_protokoly_protokol_dtm_vlozeni_leaflet_osm_mapa [EXTRACTED 1.00]
- **Vzor formulář vlevo → živý náhled A4 protokolu → tisk do PDF** — tools_protokoly_protokol_predavaci, tools_protokoly_protokol_dtm_vlozeni, tools_protokoly_protokol_predavaci_updatepreview, tools_protokoly_protokol_dtm_vlozeni_updatepreview, tools_protokoly_tisk_pdf_window_print [INFERRED 0.85]

## Communities (86 total, 33 thin omitted)

### Community 0 - "Šablona textových pasportů"
Cohesion: 0.06
Nodes (72): Text aktualizace pasportu místních komunikací (zákon 13/1997 Sb., vyhláška 104/1997 Sb.), ČÚZK ZTM_WM podkladová mapa v Leafletu, fetchObecSuggestions() [AKT], fillObecName() [AKT], fillOkresKraj() [AKT], getPreviewTarget() [AKT], initLiveHighlight() [AKT], initMap() [AKT] (+64 more)

### Community 1 - "Modul DTM – mapová aplikace"
Cohesion: 0.06
Nodes (69): activateLayer(), attachAddressPopupListeners(), attachElevationPopupListeners(), attachKuPopupListeners(), bind(), attachPopupListeners(), buildFeatureInfoUrl(), buildRuianQueryUrl() (+61 more)

### Community 2 - "Modul Katastr – mapová aplikace"
Cohesion: 0.07
Nodes (65): attachElevationPopupListeners(), attachPopupListeners(), buildLikeWhere(), calculateLineDistance(), calculatePolygonArea(), clearMeasureDrawings(), createCuzkWms(), displayFoundParcel() (+57 more)

### Community 3 - "Sdílené moduly pasportů"
Cohesion: 0.06
Nodes (54): applySubject(), byIco(), byKodObce(), byName(), byNameSearch(), filterOkres(), formatAdresa(), formatPsc() (+46 more)

### Community 4 - "Technické karty (export)"
Cohesion: 0.06
Nodes (41): Card_Export.html (Export technických karet – Pasport), addKvItem() / removeKvItem() / updateKvItem(), addNewCard(), localStorage klíč atomicon_cards_export_data, buildCardHTML() (A4 technická karta), cardsData (stav karet), ČÚZK WMS katastrální mapa (hranice_parcel, parcelni_cisla), DEFAULT_CARD (výchozí vzor Svésedlice) (+33 more)

### Community 5 - "Konvence projektu a generátor map"
Cohesion: 0.07
Nodes (34): Generátor map pasportů (apps/map-generator), Podklad: Ortofoto ČÚZK + katastrální mapa, hledání místa v RÚIAN, Editor legendy (výchozí legenda pasportu komunikací), Plovoucí akce: PDF, Uložit/Načíst šablonu, Obnovit, Tiskové rozvržení A3/A4 (vodítka, rám mapy, prvky – jako v QGIS), Import SHP dat a kategorizace (experimentální), CLAUDE.md – DTM-protocol (J.E.N.D.A.), Changelog v index.html (upravovat jen na požádání) (+26 more)

### Community 6 - "Info o obci a JVF validátor"
Cohesion: 0.08
Nodes (41): Info o obci (apps/city-info), Datové zdroje: RÚIAN, ARES, RISY, Wikidata, ČÚZK/OSM, Výběr obce kliknutím do mapy (Leaflet), Hledání obce podle názvu (našeptávač RÚIAN), JVF DTM Validátor (apps/jvf-validator), Nastavení kontrol (syntaxe, geometrie, Z, duplicity, návaznost sítí, tolerance), dl(), draw() (+33 more)

### Community 7 - "Karty nástrojů v rozcestníku"
Cohesion: 0.05
Nodes (42): Karta pasport AKT → tools/pasporty/Text_Pasport-AKT.html, Karta pasport DZ → tools/pasporty/Text_Pasport-DZ.html, Karta Prohlížeč 3D dat (experimentální) → tools/experimentalni/3d-prohlizec.html, Karta Generátor banneru (experimentální) → tools/experimentalni/Obec-GA-banner.html, Karta Generátor map (experimentální) → apps/map-generator/index.html, Karta Generátor rychlé nápovědy (experimentální) → tools/experimentalni/navod-kontrola.html, Karta Technické karty → tools/exporty/Card_Export.html, Karta pasport HRB → tools/pasporty/Text_Pasport-HRB.html (+34 more)

### Community 8 - "Export do Wordu (docx.js)"
Cohesion: 0.14
Nodes (39): alignBox(), alignOf(), applyPrintStyles(), walk(), blocksOf(), flushInline(), push(), border() (+31 more)

### Community 9 - "Vzhled a novinky rozcestníku"
Cohesion: 0.06
Nodes (35): applyHubTheme(), applyViewMode(), Volby pozadí (Jednobarevné, Olomouc, Lugano, Como, Yellowstone, Kreslené, Les, Pracovna, Pláž, Přechod), Modál Historie novinek a změn, Panel Novinky, Další nástroje (externí odkazy jakubsutta), Dashboard požadavků (Google Tabulka), QPlugin / Azimut set (+27 more)

### Community 10 - "Export vrstev SHP"
Cohesion: 0.11
Nodes (38): Export vrstev SHP (tools/analyza), buildLayer(), buildMapLayer(), cleanSeg(), cpgToEncoding(), DEFAULT_PRESETS – předvolené názvy vrstev dle kategorií, doExport(), exportExts() (+30 more)

### Community 11 - "Pasport zeleně a JVF protokoly"
Cohesion: 0.09
Nodes (37): Text_Pasport-ZEL.html (Generátor textu – Pasport zeleně), fetchObecSuggestions() – našeptávač RÚIAN, fillObecName(), generateTOC() – automatický obsah, getPreviewTarget() – mapování pole formuláře na náhled, initLiveHighlight(), initMap() – Leaflet mapa ČÚZK ZTM, initPreviewClickNavigation() (+29 more)

### Community 12 - "Protokoly vložení a předání"
Cohesion: 0.07
Nodes (31): Protokol o vložení do DTM (nástroj), addFile(), ČÚZK RUIAN MapServer vrstva 12 (Obec), fetchObecSuggestions(), formatDate() (DTM vložení), hideObecSuggestions(), Identifikátor RDTI (rozsah editace DTI), initMap() (+23 more)

### Community 13 - "3D prohlížeč a export tabulek"
Cohesion: 0.06
Nodes (33): clearMeasure(), disposeHolder(), escapeHtml(), fit() – usazení modelu a kamery (osa Z nahoru), load() – načtení 3D modelu, makeManager() – přesměrování .bin/.mtl/textur na vybrané soubory, modelCoord() – zpětný přepočet na původní souřadnice, openFiles() – výběr/přetažení souborů, hlídání chybějících odkazů (+25 more)

### Community 14 - "Generátor map – panel"
Cohesion: 0.13
Nodes (32): addCustomText(), addGuide(), alignTo(), _anchorName(), bindLegendSettings(), bindMap(), bindPage(), bindTabs() (+24 more)

### Community 15 - "Design systém a Atomicon core"
Cohesion: 0.09
Nodes (28): design-system.css, applyTheme(), getSavedTheme(), toggleTheme(), Seznam-DZ.html (Databáze dopravních značek ČR), CATEGORY_CONFIG (barvy skupin značek A, P, B, C, IZ, IP, IS, IJ, E, S, V, Z, ZPI), copyModalData(), copyText() (+20 more)

### Community 16 - "Obecní parcely a vyhledávání RÚIAN"
Cohesion: 0.08
Nodes (31): esc() – HTML escapování, Export GeoJSON (go.onclick) – dávky po 40 parcelách, parseLV() – parsování výpisu LV na parcely, q() – dotaz na RÚIAN MapServer (f=geojson), refresh() – náhled nalezených parcel, ČÚZK RÚIAN ArcGIS MapServer (vrstvy 5 parcely, 7 k.ú.), updateGo(), copyImg() – kopírování do schránky (+23 more)

### Community 17 - "Generátor map – rozvržení"
Cohesion: 0.15
Nodes (25): alignItem(), ANCHORS, applySize(), applyStyleVars(), _bindItem(), frameFromGuides(), getItem(), itemBox() (+17 more)

### Community 18 - "Izometrické diorama (easter egg)"
Cohesion: 0.09
Nodes (27): frame() – vykreslení snímku, hipRoof() – valbové střechy měšťanských domů, Izometrický diorama engine (kopie ze stupkova-18.html, ř. 52–463 shodné), jenda() – maskot, landmark() – ručně zjednodušené dominanty, loop() – animace ~30 fps, Data D – OSM Horní náměstí + dominanty lm (radniční věž 75 m, Sloup Nejsvětější Trojice, Caesarova, Herkulova a Arionova kašna), Kontrolní body: GIS středisko Atomicon → Smetanovy sady → Terezská brána → Dolní náměstí → Sloup Nejsvětější Trojice → Radniční věž (+19 more)

### Community 19 - "Generátor map – mapa"
Cohesion: 0.15
Nodes (19): applyBasemap(), _containerPoint(), goToPlace(), initMap(), invalidate(), isLoading(), onAdd(), onRemove() (+11 more)

### Community 20 - "Metodika DTM – aplikace"
Cohesion: 0.19
Nodes (19): bindCrumbEvents(), bindRailScrollEvents(), buildSidebarTree(), highlightText(), navigateTo(), normalizeStr(), renderCallout(), renderCheatSheetPage() (+11 more)

### Community 21 - "Svažitost plochy (DMR 5G)"
Cohesion: 0.18
Nodes (23): Svažitost plochy – DMR 5G (tools/analyza), analyze() – stažení DMR a výpočet sklonu, catIdx(), clearAll(), clearObecSearch(), createNodeMarker(), DMR 5G ImageServer ČÚZK (exportImage TIFF, rastr 2 m), fetchObecSuggestions() – RÚIAN obec/adresa (+15 more)

### Community 22 - "Obrázkové nástroje (canvas PNG)"
Cohesion: 0.16
Nodes (23): GISAdmin-Manual-IMG.html (obrázky do manuálu GISAdmin), anns – anotace šipky/kruhy s undo, drawArrow(), drawCircle(), drawPill() – buňka lišty s ikonou, exportCanvas() – PNG export / schránka, frame() – geometrie plátna a autoH, ICONS – ikony buněk lišty (Path2D) (+15 more)

### Community 23 - "Plovoucí akce a propagace"
Cohesion: 0.15
Nodes (21): place(), schedule(), Post-label.html (Generátor adresy na obálku), addrHtml() – sestavení adresního bloku, fmtZip() – formát PSČ, LOGO_GISADMIN – logo3.png z gisadmin.atomicon.cz, render(), saveSender()/loadSender() – localStorage obalkaSender (+13 more)

### Community 24 - "Maskot J.E.N.D.A."
Cohesion: 0.18
Nodes (11): bodyRects(), closeEgg(), currentMessages(), isOlomoucBg(), lockTextHeight(), open(), openEgg(), rects() (+3 more)

### Community 25 - "Kontroly JVF (topologie)"
Cohesion: 0.30
Nodes (12): checkDup(), checkFormat(), checkNet(), checkTopo(), checkZ(), Grid(), parse(), parseRec() (+4 more)

### Community 26 - "Nový vzhled rozcestníku (v2)"
Cohesion: 0.20
Nodes (10): buildV2(), activateTab(), decorateFavorites(), loadThumbs(), setAccent(), setPanel(), el(), read() (+2 more)

### Community 27 - "Info o obci – pomocné funkce"
Cohesion: 0.20
Nodes (7): fetchJson(), fetchWikidataInfo(), qs(), risSlug(), ruianQuery(), stripDiacritics(), withTimeout()

### Community 28 - "Pasport OR – vyhledání obce"
Cohesion: 0.16
Nodes (7): fetchObecSuggestions(), fillObecName(), locateCity(), orTableData – přehled reproduktorů, renderOrTable(), ČÚZK RÚIAN lookup obce (vrstvy 12/13/14/15/17), updatePreview()

### Community 29 - "Generátor map – data SHP"
Cohesion: 0.36
Nodes (11): buildCategoryList(), detectGeomType(), _isWgs84(), loadShp(), onCategoryFieldChange(), _parseShpZip(), randomizeCategoryColors(), _sjtskToWgs84() (+3 more)

### Community 30 - "Generátor map – legenda"
Cohesion: 0.42
Nodes (11): addFromData(), addItem(), changed(), _detailEditor(), iconSvg(), legendItem(), _miniBtn(), move() (+3 more)

### Community 31 - "Pasport OR – náhled a editory"
Cohesion: 0.17
Nodes (6): highlightPreviewElement(), initLiveHighlight(), initPreviewClickNavigation(), Quill editory pro textová pole, textToHtml(), window.onload (init)

### Community 32 - "Zvýraznění náhledu OR/VO"
Cohesion: 0.17
Nodes (6): getPreviewTarget(), getPreviewTarget(), highlightPreviewElement(), initLiveHighlight(), initPreviewClickNavigation(), reapplyActiveHighlight()

### Community 33 - "Pasport VO – tabulky"
Cohesion: 0.21
Nodes (6): addVoTableRow(), renderVoTable(), renderVoTable2Form(), renderVoTableForm(), updateVoTablesPreview(), voTableData / voTable2Data – svítidla a stožáry

### Community 34 - "Pasport VOD – tabulky"
Cohesion: 0.20
Nodes (6): Quill editory pro textová pole, renderVodTable(), textToHtml(), updatePreview(), vodTableData – přehled zařízení vodovodu, window.onload (init)

### Community 35 - "Generátor map – šablony"
Cohesion: 0.40
Nodes (10): applyDoc(), exportTemplate(), importTemplate(), loadDoc(), normalize(), print(), resetAll(), save() (+2 more)

### Community 36 - "Prohlídka rozcestníku"
Cohesion: 0.49
Nodes (10): build(), clearMargins(), end(), findTarget(), go(), isVisible(), onKey(), position() (+2 more)

### Community 37 - "Pasport VO – rozvaděče RVO"
Cohesion: 0.27
Nodes (10): addRvo(), escapeHtml(), onRvoDefaultColorChange(), Quill editory pro textová pole, removeRvo(), renderRvoForm(), renderRvoPreview(), rvoList – rozvaděče RVO (+2 more)

### Community 38 - "Info o obci – mapa"
Cohesion: 0.24
Nodes (3): createMarkerIcon(), handleMapClick(), init()

### Community 39 - "Katalog dopravních značek"
Cohesion: 0.28
Nodes (9): dzCatalog – katalog DZ (Vyhláška 294/2015 Sb.), dzWikiFiles – mapování kódů DZ na Wikimedia Commons, getDzSymbolUrl(), handleDzImgError(), normalizeDzKod(), renderTablePreview(), tableConfig.navrhZnaceni – seznam navrhovaných značek, updateTableData() – autovyplnění názvu DZ z kódu (+1 more)

### Community 40 - "Pasport NDZ – vyhledání obce"
Cohesion: 0.25
Nodes (5): fetchObecSuggestions(), fillObecName(), locateCity(), ČÚZK RÚIAN lookup obce (vrstvy 12/13/14/15/17), updatePreview()

### Community 41 - "Pasport NDZ – živý náhled"
Cohesion: 0.22
Nodes (4): getPreviewTarget(), highlightPreviewElement(), initLiveHighlight(), initPreviewClickNavigation()

### Community 42 - "Pasport VO – vyhledání obce"
Cohesion: 0.25
Nodes (5): fetchObecSuggestions(), fillObecName(), locateCity(), ČÚZK RÚIAN lookup obce (vrstvy 12/13/14/15/17), updatePreview()

### Community 43 - "Pasport VOD – živý náhled"
Cohesion: 0.22
Nodes (4): getPreviewTarget(), highlightPreviewElement(), initLiveHighlight(), initPreviewClickNavigation()

### Community 44 - "Info o obci – hledání"
Cohesion: 0.46
Nodes (5): clearSuggestions(), highlight(), init(), onSuggestionClick(), runSuggest()

### Community 45 - "Kontroly JVF (syntaxe)"
Cohesion: 0.50
Nodes (7): bad(), blocks15(), check(), geom15(), mem15(), rec15(), val15()

### Community 46 - "Generátor map – vykreslení"
Cohesion: 0.43
Nodes (6): imprint(), legend(), pt(), scale(), text(), title()

### Community 47 - "Generátor kalendáře"
Cohesion: 0.29
Nodes (7): addEvent(), easterSunday() – výpočet Velikonoc, getHolidays() – české státní svátky, removeEvent(), renderCalendar() – měsíční mřížka, renderEventList(), renderOverview() – přehled 3 měsíců

### Community 48 - "Pasport NDZ – tabulky"
Cohesion: 0.25
Nodes (4): Quill editory pro textová pole, renderTableEditors(), textToHtml(), window.onload (init)

### Community 49 - "Pasport VOD – vyhledání obce"
Cohesion: 0.29
Nodes (4): fetchObecSuggestions(), fillObecName(), locateCity(), ČÚZK RÚIAN lookup obce (vrstvy 12/13/14/15/17)

### Community 50 - "Info o obci – vykreslení"
Cohesion: 0.53
Nodes (4): byKod(), fieldHtml(), resolveHierarchy(), showObec()

### Community 51 - "Pasport VO – import XLSX"
Cohesion: 0.40
Nodes (5): findHeaderRowIndex(), handleXlsxUpload(), normalizeHeader(), parsePasportVoRows(), SheetJS xlsx 0.18.5 (CDN)

### Community 52 - "Generátor map – popisky"
Cohesion: 0.60
Nodes (3): attachLabel(), _bindMarkerDrag(), toggleLabelEditMode()

## Ambiguous Edges - Review These
- `pushHistory() / undo() / redo() – historie (JSON snapshoty)` → `savePagesToStorage() – localStorage atomicon_table_export_data`  [AMBIGUOUS]
  tools/experimentalni/navod-kontrola.html · relation: semantically_similar_to

## Knowledge Gaps
- **125 isolated node(s):** `SVG sprite ikon nástrojů (<symbol>)`, `Upozornění: kontrola PDF a el. podpis`, `Tlačítko Prohlídka (interaktivní prohlídka rozcestníku)`, `Karta Protokol o vložení DTM → tools/protokoly/Protokol_DTM-vlozeni.html`, `Karta Předávací protokol → tools/protokoly/Protokol-predavaci.html` (+120 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 314 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **33 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Text_Pasport-ZEL.html (Generátor textu – Pasport zeleně)` connect `Pasport zeleně a JVF protokoly` to `Export do Wordu (docx.js)`, `Sdílené moduly pasportů`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **What connects `SVG sprite ikon nástrojů (<symbol>)`, `Upozornění: kontrola PDF a el. podpis`, `Tlačítko Prohlídka (interaktivní prohlídka rozcestníku)` to the rest of the system?**
  _125 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Šablona textových pasportů` be split into smaller, more focused modules?**
  _Cohesion score 0.05775803144224197 - nodes in this community are weakly interconnected._
- **Why does `Protokol-JVF_validace.html (Protokol o validaci JVF DTM)` connect `Pasport zeleně a JVF protokoly` to `Plovoucí akce a propagace`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `Modul DTM – mapová aplikace` be split into smaller, more focused modules?**
  _Cohesion score 0.06342342342342343 - nodes in this community are weakly interconnected._
- **Why does `walk()` connect `Export do Wordu (docx.js)` to `Kontroly JVF (topologie)`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `pushHistory() / undo() / redo() – historie (JSON snapshoty)` and `savePagesToStorage() – localStorage atomicon_table_export_data`?**
  _Edge tagged AMBIGUOUS (relation: semantically_similar_to) - confidence is low._