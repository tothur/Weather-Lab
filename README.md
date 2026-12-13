# Weather Lab

Personal experimental [Budapest forecast](https://tothur.github.io/Weather-Lab/). Not an official forecast. Never rely on this for your safety.

ECMWF AIFS Single 2.0 runs locally on Apple Metal with the [Hugging Face wrapper](https://github.com/huggingface/AIFS-single-2.0-on-all-GPUs). Data derived from [ECMWF Open Data](https://www.ecmwf.int/en/forecasts/datasets/open-data) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Model](https://huggingface.co/ecmwf/aifs-single-2.0). Boundaries from Natural Earth.

Serve the directory with a static HTTP server. The site reads forecast.gz (compressed JSON). Run export.py YYYYMMDD00 with the sibling weather-lab environment after a complete local 336 h run. Only the derived dashboard snapshot changes daily.

Days are UTC. The four samples end at 06, 12, 18 and 00 UTC the next day. Daily precipitation sums four six-hour water equivalents. City values use nearest grid points. Temperature, cloud fraction and 10 m wind speed maps are noon UTC snapshots. Wind direction labels indicate source and arrows indicate flow. Conditions describe cloudiness. Humidity is estimated from temperature and dew point. Solar positions use Astropy and a standard apparent horizon, without local obstructions. Solar energy is accumulated surface shortwave radiation. Map rasters use nearest nodes, quantization and display interpolation, coarser at world scale. One deterministic forecast, no probabilities.
