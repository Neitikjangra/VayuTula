# Config sources: spot-check table

On 2026-11-24 and 2026-11-29, values were marked verified only when the figure was read on the publisher's own page or document. Everything else keeps `source: "TODO"` and shows as **Provisional** in the app.

## Verified (22 values)

| Config key                                    | Old    | New        | Where to check                                                                                                                                                                                                 |
| --------------------------------------------- | ------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tariffs.lpgPerCylinder`                      | 853    | **942**    | [IOCL, Prices of Petroleum Products](https://iocl.com/prices-of-petroleum-products): "Non-Subsidised Prices of Indane in Metros (Rs./14.2 kg cylinder)", Delhi 942.00, last updated 7 June 2026                  |
| `tariffs.lpgCylinderKg`                       | 14.2   | 14.2       | Same IOCL table heading (14.2 kg cylinder)                                                                                                                                                                       |
| `tariffs.petrolPerLitre`                      | 94.77  | **102.12** | [IOCL, Price Buildup of Petrol at Delhi, effective 01-Nov-26](https://iocl.com/admin/img/UploadedFiles/PriceBuildup/Files/English/33bb8af791c64c60be402e4b264acbc6.pdf): "Retail Selling Price at Delhi (Rounded)" |
| `tariffs.pngPerM3`                            | 48.6   | **50.59**  | [IGL, CNG/PNG prices](https://www.iglonline.net/cng-png-prices): "Domestic PNG Retail Prices (w.e.f 2nd September 2026)", NCT of Delhi Rs. 50.59/- per SCM                                                       |
| `factors.co2.lpgKgPerKg`                      | 2.98   | **2.985**  | [IPCC 2006 GL, Vol. 2 Ch. 1](https://www.ipcc-nggip.iges.or.jp/public/2006gl/pdf/2_Volume2/V2_1_Ch1_Introduction.pdf): LPG NCV 47.3 TJ/Gg (Table 1.2, p. 1.19) × 63,100 kg CO₂/TJ (Table 1.4, p. 1.24)          |
| `factors.co2.gridKgPerKwh`                    | 0.71   | **0.727**  | [CEA CO2 Baseline Database, User Guide v20.0, Dec 2024](https://cea.nic.in/api/cdm-report-version/view-pdf/en/76): Table S, weighted average 0.727 tCO₂/MWh, FY 2023-24                                         |
| `purifiers[philips-ac1711].cadr` (AC1711/61)  | 300    | 300        | [Philips India, AC1711/61](https://www.philips.co.in/c-p/AC1711_61/1000-series-air-purifier-for-medium-rooms): "300 ㎥/h clean air rate (CADR)"                                                                   |
| `purifiers[philips-ac1711].watts` (AC1711/61) | 25     | **27**     | Same page: "runs at max. 27 W power". The model was changed from AC1711/20 (EU) to AC1711/61 (India)                                                                                                            |
| `tariffs.electricityPerKwh` | 6.5 | 6.5 | [DERC Tariff Schedule FY 2021-22 (BRPL copy)](https://www.bsesdelhi.com/documents/55701/1983587124/Tariff_Schedule_2021_22.pdf), page 348: Domestic energy charges 3.00 / 4.50 / **6.50** / 7.00 / 8.00 Rs./kWh for 0–200 / 201–400 / **401–800** / 801–1200 / >1200 units. PPAC and other surcharges are extra |
| `purifiers[philips-ac1215].cadr` (AC1215/20) | 270 | 270 | [Philips leaflet AC1215/20, issue date 2022-08-24](https://www.documents.philips.com/assets/20220124/30e6a94b5aa545b685fdae270109d016.pdf): "CADR (Particle, GB/T): 270 m³/h" |
| `purifiers[philips-ac1215].watts` (AC1215/20) | 50 | 50 | Same leaflet: "Max. power consumption: 50 W" |
| `factors.purifierCheck.targetAch` | 5 (new) | **4.8** | [AHAM, Portable Air Cleaners and Air Changes per Hour, October 2021](https://ahamverifide.org/wp-content/uploads/2021/11/White-Paper-Portable-Air-Cleaners-and-AIr-Changes-per-Hour-FINAL-00106301.pdf): suggested room size is "based on 4.8 air changes per hour, which is the minimum equivalent air exchange necessary for an air cleaner to keep up with unfiltered air entering the room". The 3 per hour "too small" cut-off (`minimumAch`) has no source and stays provisional |
| `purifiers[xiaomi-4].cadr` | 400 | 400 | [Xiaomi India, Smart Air Purifier 4 specs](https://www.mi.com/in/product/xiaomi-smart-air-purifier-4/specs/): "CADR Particle 400 m3/h" |
| `purifiers[xiaomi-4].watts` | 30 | 30 | Same page: "Rated Power 30W" |
| `purifiers[xiaomi-4-lite].cadr` | 360 | 360 | [Xiaomi India, Smart Air Purifier 4 Lite specs](https://www.mi.com/in/product/xiaomi-smart-air-purifier-4-lite/specs/): "CADR Particle 360 m3/h" |
| `purifiers[xiaomi-4-lite].watts` | 33 | 33 | Same page: "Rated Power 33W" |
| `purifiers[xiaomi-4-lite].filterLifeMonths` | 6 | **12** | Same page: "Filter Replacement Period: 12 months* (depends on usage)" |
| `purifiers[xiaomi-4-lite].priceRupees` | 9000 | **10999** | Same page: listed price ₹10,999 on 2026-11-29 |
| `factors.stuffiness.co2PerSleeperLps.child` | new | **0.0024** | [Persily and de Jonge 2017, Table 4](https://pmc.ncbi.nlm.nih.gov/articles/PMC5666301/): 1.0 met, 6 to <11 y, males 0.0025 and females 0.0023 L/s (mean) |
| `factors.stuffiness.co2PerSleeperLps.adult` | new | **0.0033** | [Persily and de Jonge 2017, Table 4](https://pmc.ncbi.nlm.nih.gov/articles/PMC5666301/): 1.0 met, 30 to <40 y, males 0.0037 and females 0.0029 L/s (mean) |
| `factors.stuffiness.co2PerSleeperLps.elder` | new | **0.0030** | [Persily and de Jonge 2017, Table 4](https://pmc.ncbi.nlm.nih.gov/articles/PMC5666301/): 1.0 met, 60 to <70 y, males 0.0033 and females 0.0027 L/s (mean) |
| `factors.stuffiness.outdoorCo2Ppm` | new | **425** | [NOAA GML, global CO₂ trends](https://gml.noaa.gov/ccgg/trends/global.html): August 2026 global monthly mean 424.68 ppm |

## Worth your attention

- **Incense and mosquito-coil emission factors look too low.** Ours: 20 mg PM2.5 per incense stick and 50 mg per coil-night (about 4 cigarettes, at our 12 mg per cigarette). [Liu et al. 2003, Environ Health Perspect 111:1454](https://pmc.ncbi.nlm.nih.gov/articles/PMC1241646/) (abstract): "burning one mosquito coil would release the same amount of PM(2.5) mass as burning 75-137 cigarettes". A 2010 chamber study ([Applied Environmental Research 32(1)](https://digital.car.chula.ac.th/aer/vol32/iss1/5)) reports incense PM2.5 emission factors of 65.6–252 mg per gram burned. Both stay provisional: neither number matches, and raising them would make incense and coil steps much larger in every plan, so it needs your decision.

- **Electricity tariff year:** FY 2021-22 is the newest tariff schedule I could find; DERC has published only true-up orders since. Delhi bills also add PPAC and other surcharges, so the real cost per unit is somewhat higher than ₹6.5.
- **AC1215 filters:** the leaflet gives 24 months for the HEPA filter and 12 for the carbon filter. The config models one filter cost and life, so those two values stay provisional.
- **Grid CO₂:** secondary sites say CEA has since published v21.0 (0.710, FY 2024-25) and v22.0 (0.675, FY 2025-26). I couldn't open CEA's version list (it returned 404), so the value stays at the v20.0 figure I read. If you can open v22.0 on cea.nic.in, update the value and source.
- **WHO guidelines (5 and 15 µg/m³):** WHO's fact sheet and Q&A pages show the table only as an image, and WHO IRIS refused automated access. These values stay provisional. To verify them yourself, open the executive summary on iris.who.int and update `health-library.json`.

## Tried, not confirmed

These stay provisional:

- Purifiers: Xiaomi (mi.com returned 403), Levoit and Blueair (rate-limited), Coway (Korean site, no product page found), Samsung (no product page), and Philips AC0920 and AC2887 (not on the listing pages read).
- Bus and metro fares, indoor model factors and emission factors were not researched in this pass.
