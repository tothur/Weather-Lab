# Weather Lab

Personal experimental [Budapest forecast](https://tothur.github.io/Weather-Lab/). Not an official forecast. Never rely on this for your safety.

ECMWF AIFS Single 2.0 runs locally on Apple Metal with the [Hugging Face wrapper](https://github.com/huggingface/AIFS-single-2.0-on-all-GPUs). Data derived from [ECMWF Open Data](https://www.ecmwf.int/en/forecasts/datasets/open-data) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Model](https://huggingface.co/ecmwf/aifs-single-2.0). Boundaries from Natural Earth.

Serve the directory with a static HTTP server. The site loads core.gz (compressed JSON with all location forecasts), then requests six-hour maps or daily maps on demand. About this forecast → Save 15 daily maps offline stores the current cycle’s daily overviews. The complete forecast.gz is retained for existing readers. Run export.py YYYYMMDD00 with the sibling weather-lab environment after a complete local 360 h run. Publish `core.gz`, `forecast.gz` and `frames/*.gz` together. The latter are requested individually using the forecast lead in hours and validated against the loaded cycle. Globe and Region default to the nearest six-hour timestamp by device clock, clamped to the run, with ties going to the later sample. Now (T) restores this mode. If the matching frame is unavailable the daily overview remains usable.

Days are UTC. The four samples end at 06, 12, 18 and 00 UTC the next day. Daily precipitation sums four six-hour water equivalents. City values use nearest grid points. On Globe and Region, choose 06, 12, 18 or 00 +1 UTC. Changing days preserves the selected hour. Arrows and playback advance six hours at a time. Precipitation and snowfall cover the preceding six hours. Daily switches to noon UTC conditions, daily totals and one-day navigation. Wind direction labels indicate source and arrows indicate flow. Conditions describe cloudiness. Humidity is estimated from temperature and dew point. Solar positions use Astropy and a standard apparent horizon, without local obstructions. Solar energy is accumulated surface shortwave radiation. Map rasters use nearest nodes, quantization and display interpolation, coarser at world scale. Globe, Region and Forecast show a single deterministic forecast. Ensemble displays the separate AIFS ENS 2.0 run.

## Locations

Select **Budapest** to search, enter latitude and longitude, use your device location, or save the selected place as a favorite. The default on launch is always Budapest. Tap a map label to switch cities. Within 44–54° N and 8–26° E, any point uses the nearest AIFS node. Outside that box the picker offers the nearest supported city with its distance. City coordinates, location matching and time conversion are handled locally. Only explicitly saved favorites persist in the picker.

The 09:00 Budapest job runs export.py after local inference. Its forecast.gz now includes 60 six-hour samples per unique grid node, indexed by city or coordinate. Little-endian signed 16-bit fields store temperature ×100, square root of precipitation in mm ×1000, wind speed ×100, bearing ×10, cloud percent ×100, pressure in hPa ×10, dew point ×100 and surface solar energy in kWh/m² ×1000. Budapest retains the original point readings. Day groups and map validity stay in UTC. Local times use the city's time zone, estimated from the nearest catalog city for arbitrary points. Solar times are interpolated from Earth-fixed solar directions at ten-minute intervals. The exporter computes them offline from UTC using the [U.S. Naval Observatory approximation](https://aa.usno.navy.mil/faq/sun_approx).

The city catalog is a filtered and adapted [GeoNames cities15000](https://download.geonames.org/export/dump/) extract under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It covers regional cities, capitals, cities with at least 500,000 inhabitants and selected additional locations. The first 24 entries are map labels in display order. The exporter uses NumPy, SciPy and Astropy from the local weather environment. There is no runtime geocoder or per-location inference.

## Interactive map

Local view centers the map on the selected place. Drag with a mouse, or pan and pinch with two fingers on a touch screen. Expand enables one-finger dragging. Use the target button to return to the selected place. With the map focused, use the arrow keys, +, − and Home. The area menu still offers Central Europe, Europe and World. Day and layer changes preserve the view.

The map uses the same offline forecast grids and Natural Earth boundaries. Zooming enlarges the available data. Both projections use the same nested fields. Global temperature, wind vectors, precipitation and snowfall have 0.5° spacing. Global wind speed, cloud cover and depth have 1° spacing. Finer grids cover Europe. Within Central Europe the renderer reads the packed point series directly, interpolating on each native latitude ring before blending across latitude. City values use the nearest AIFS node. Exploring the map does not send coordinates to a server.

## Alpine locations

Choose All resorts in the location picker, filter Slovakia, Hungary, Austria or Switzerland, or search for a town by name. The original 45 resort entries use village coordinates from the [GeoNames country extracts](https://download.geonames.org/export/dump/) (AT and CH, CC BY 4.0), with resort aliases. The morning exporter includes them in the same snapshot. Named point forecasts use the nearest AIFS node and adjust its temperature by 6.5 °C per kilometre of elevation difference (warmer below the node, cooler above). This fixed lapse rate cannot resolve valley inversions. Each Ensemble member receives the same offset. Single dew point follows the temperature offset to retain the model dew-point depression. Map fields use model terrain.

The bundled terrain.js lookup pairs exact catalog coordinates with [Copernicus GLO-90 terrain via Open-Meteo](https://open-meteo.com/en/docs/elevation-api). The December 2026 expansion adds 40 locations per country in Switzerland, Austria, Germany, Italy, Norway, Sweden, Denmark, Hungary, Slovakia and Romania. These use coordinates, time zones and listed place elevations from GeoNames cities500 (CC BY 4.0), with its DEM height as fallback. For the original resort villages, an elevation listed at the same coordinates in the GeoNames cities500 extract takes priority. Grid heights come from ECMWF N320 static surface geopotential divided by 9.80665. Coordinate lookups keep older snapshots compatible and leave unsurveyed locations at the model temperature. No elevation service is called when viewing or publishing a forecast.

## Snow

AIFS [snowfall (sf)](https://codes.ecmwf.int/grib/param-db/144) and [snow depth (sd)](https://codes.ecmwf.int/grib/param-db/141) are water equivalents. Each six-hour snowfall value covers the preceding interval. Daily snowfall sums four steps ending at 06, 12, 18 and 00 UTC. Snow depth is instantaneous, sampled at 12 UTC for daily rows and maps. Total precipitation already includes frozen precipitation.

Download the CSV for snow water equivalents in mm. Physical depths in cm are illustrative estimates. We assume 100 kg/m³ for new snowfall (1 mm water ≈ 1 cm snow) and 300 kg/m³ for the snowpack (3 mm water ≈ 1 cm snow). AIFS does not supply density here. Real snow density, redistribution and melting vary. The snowfall total is not the change in snow depth. Missing depth and very high water equivalents (≥9 m, including the nominal glacier reservoir) are excluded.

The snow block uses two little-endian uint16 values per location node per step, in the same order as the main series. Each is 500 times the square root of the water equivalent in mm, rounded, with 65535 reserved for missing data. Map grids append two byte layers, log1p of mm scaled by 36 for snowfall and 27 for snowpack. Depth code 255 represents missing data.

Each day’s optional `half` array supplements the 1° global precipitation and snowfall layers in that order. Each base64 string contains the missing samples of a 721 × 361 grid, first odd columns on even rows, then odd rows without the duplicated last longitude. Both use the same 36 × log1p encoding. Older files fall back to 1°. Both projections decode amounts before bilinear interpolation, retain discrete snowpack masks and blend continuous fields across one cell at each nested boundary. This preserves grid values in the interior, but interpolated amounts are point estimates unsuitable for area totals.

## Optional environmental forecasts

Environmental readings are on by default. Change this in **About this forecast**. [Open-Meteo](https://open-meteo.com/en/docs) provides UV index (preceding hour) and visibility (shown in km or m). [CAMS ENSEMBLE via Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) provides the European Air Quality Index worldwide and PM2.5 and PM10 in µg/m³. These forecasts update separately from local AIFS. Cards and CSV match each six-hour timestamp, with visibility in metres in the CSV. Coverage varies, especially for air quality. Dashes and empty CSV cells indicate missing values.

When enabled, the browser sends Open-Meteo the selected catalog coordinates or the approximate AIFS grid point for GPS and entered coordinates. The browser caches up to 80 feed responses by location and forecast cycle. After three hours it tries to refresh on selection or reload, retaining matching cached data on failure. Turning the setting off clears these responses and stops requests. The morning job still runs entirely locally for inference.

## Orbital 03

The Globe, Region and Forecast views share the selected location and UTC day. The forecast chart uses the actual number of samples in the run. The daylight dial follows the selected date, while the separate live solar graph tracks the current local day. The final sample at 24 UTC is midnight of the following day.

The exporter includes a base64 globe block in forecast.gz. For each day at noon UTC it stores three 361 × 720 byte grids from north to south and eastward from Greenwich. Temperature uses (byte − 140) / 2 °C and both eastward and northward winds use (byte − 128) / 2 m/s. These are interpolated display fields. Regional map probes sample the rendered field, while location readings retain the model node values. Deploy the new snapshot and app together.

### Cloud layers and jet streams

Expand Cloud cover in any six-hour reading to compare low, middle and high cloud cover across all four times. Each layer is a percentage of sky cover. The layers can overlap. The optional `clouds.gz` stores AIFS lcc, mcc and hcc as whole percentages in node, time, layer order.

Jet switches both map views to 250 hPa streamlines where the interpolated horizontal wind speed reaches 30 m/s (108 km/h). This is a fixed-pressure visualization of strong winds. The altitude of an actual jet core varies. The selected surface layer is still shown underneath. Jet streams follow the selected map time, using 12 UTC for Daily. Each `frames/jet-NNN.gz` contains signed eastward and northward winds in whole m/s on a 360 × 181 grid from Greenwich, north to south. Both optional datasets load on demand and are cached by cycle after use.

## 04 Ensemble

Open `#ensemble` for ECMWF AIFS ENS 2.0. This view loads `ensemble.gz` on demand and shares the location picker. Its UTC cycle and lead times are independent of Single. The 72-hour ensemble initialized on 20 December 2026 at 00 UTC uses ten members. To regenerate it from the sibling ENS run directories, run the following in this directory.

```sh
../weather-lab/.venv/bin/python export_ensemble.py 2026122000 --hours 72 --members 1 2 3 4 5 6 7 8 9 10
```

Provide the exact member IDs and a 24–120 hour horizon in six-hour increments. The exporter uses the latest timestamped forecast folder per requested member, checks each step against the dashboard grid and replaces the file only after validation. The morning Single job remains independent. Reload the page after exporting. The packed series contains little-endian float32 pairs of 2 m temperature in kelvin and preceding six-hour total precipitation in metres, ordered by dashboard node, step, then member. The view converts to °C and mm.

The line follows median temperature. The lime band spans all member temperatures. Each blue band spans the lowest and highest precipitation totals for one six-hour window. Member positions match across plots. Hollow blue circles indicate zero. The dashed line marks the selected threshold when in range. Counts are raw member frequencies. Use the date and time controls, arrow keys or touch to inspect a time. Expand Member readings for individual amounts.

The Hungary expansion adds 180 towns and mountain localities from the GeoNames HU extract (CC BY 4.0), using each named point’s elevation or GeoNames DEM value. The Hungarian ski picker includes downhill and cross-country destinations identified by [Visit Hungary](https://visithungary.com/en/things-to-do-en/active-programs/the-countrys-ski-slopes-are-ready-and-waiting-for-you.html) and the [Hungarian Ski Association](https://www.skihungary.hu/szabadidosport/magyarorszagi-siterepek). The forecast is for the named point. Lift and trail status are independent of this catalog.

Slovak coverage includes all 26 ski areas with at least 5 km of pistes in the [Skiresort slope-length ranking](https://www.skiresort.com/en/ski-resorts/slovakia/sorted/slope-length/) checked on 2026-12-29. Tatranská Lomnica retains its village point. The 25 additions use rounded terrain elevations at mapped lower lift endpoints from the [OpenSkiMap lift extract](https://tiles.openskimap.org/geojson/lifts.geojson), derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Weather forecasts do not indicate whether lifts are operating.
