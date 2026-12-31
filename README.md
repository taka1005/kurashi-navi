# 免許返納くらしナビ / Life Without Driving

https://taka1005.github.io/kurashi-navi/

群馬県安中市で、車がなくても、いつもの一週間の用事が公共交通で成り立つかを調べるサイトです。試作中で、非公式のものです。
A trial, unofficial site that checks whether a usual week of trips in Annaka City, Gunma, would work by public transport.

このリポジトリには、完成したサイトのファイルだけを置いています。 / This repository holds only the built site.

## データとライセンス / Data and licences

- `network.json`, `map.json`: 公共交通オープンデータセンター（あんなカー）、GTFSデータリポジトリ（安中市の路線バス）、どちらも CC BY 4.0、加工。電車と碓氷線の時刻は、安中市が公表している時刻表（[信越本線](https://www.city.annaka.lg.jp/uploaded/attachment/20290.pdf)、[碓氷線](https://www.city.annaka.lg.jp/uploaded/attachment/21730.pdf)、2026年3月14日改正）による。市の境界は国土数値情報（CC BY 4.0）、加工。
- `places.json`: 国土数値情報（学校、医療機関、CC BY 4.0）、位置参照情報（国土交通省）、加工。
- `shops.json`: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/). このファイルも ODbL で利用できます。 / This file is available under the ODbL.
- `leaflet/`: [Leaflet](https://leafletjs.com/), BSD 2-Clause (`leaflet/LICENSE`).
- `py/`: [Pyodide](https://pyodide.org/) 314.0.8, MPL 2.0; source: https://github.com/pyodide/pyodide
- 地図 / Map tiles: 国土地理院 / Geospatial Information Authority of Japan.

Details are on the site's About page.
