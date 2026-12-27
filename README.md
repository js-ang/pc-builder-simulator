# PC builder simulator

Choose PC parts, see them fitted together in 3D, and check whether they work together and how fast the PC would be. Non-commercial.

## Add new hardware

Every list is one file in the [`data`](data) folder:

| File | Parts |
| --- | --- |
| `case.json` | Cases |
| `cpu.json` | Processors |
| `motherboard.json` | Motherboards |
| `ram.json` | Memory |
| `gpu.json` | Graphics cards |
| `gpu-chips.json` | Graphics chips: benchmarks, memory type and the price used when a card has none |
| `storage.json` | Drives |
| `cooler.json` | Coolers |
| `psu.json` | Power supplies |
| `fan.json` | Case fans |
| `settings.json` | Ringgit rate and the score reference |

On GitHub:

1. Open the file and press the pencil button.
2. Copy the line of a similar part and paste it below. Every line except the last ends with a comma.
3. Change the values. Give it a new `id` in lowercase with dashes.
4. Press **Commit changes**.

GitHub then checks the file and updates the site in a few minutes. If something is wrong, the site stays as it was, and the **Actions** tab shows which part and which value to fix.

### Values that need care

- **Graphics cards**: `chip` and `vramGB` must match a line in `gpu-chips.json`. For a new chip, add that line first. A card may leave out all five price values (`priceUSD`, `priceType`, `priceDate`, `priceSource`, `priceNote`) and then shows the price of its chip. `connectors` counts the power sockets: `pcie16`, `pcie8` and, on older cards, `pcie6`.
- **`line`** (optional): the product line without the brand, such as `TUF Gaming`. Graphics cards use it in the brand menu.
- **`specNote`** (optional): a sentence shown under the specifications, for example when a value is typical and not from the maker.
- **`details`** (optional): the extra facts in the details panel, such as `l3MB`, `iopsRead` or `timings`. Copy the group from a similar part, change the values, and leave out what you do not know. The panel then says "Not listed", or "Not published" for drives. For drives, use the maker's page first and a published review second. If the random speed comes from a review, add `"iopsMeasured": true`, and `iopsMeasuredOnGB` when another capacity was tested. Shared facts about a graphics chip go in `gpu-chips.json`.
- **Benchmarks** (`bench` in `cpu.json` and `gpu-chips.json`): use published results only, from the same pages as the other parts, and put the link in `sources`. If there is no result yet, write `null`. The site then says "No benchmark yet" and gives no score for that part.
  - Processors: `gaming`, `singleCore` and `multiCore` are percentages from [Tom's Hardware](https://www.tomshardware.com/reviews/cpu-hierarchy,4312.html). When a new fastest chip arrives, Tom's percentages shift for every chip, so update them all together. If a chip is not in that table, use a review that tested it next to its closest relatives: divide its result by a relative's result, multiply by the relative's percentage here, average over up to three relatives, and say so in `note`. Checked on chips with known figures, this was off by about 2% for gaming, 1% for single-core and 5% for multi-core on average. Do not use a Ryzen 5 7600X as the relative for `singleCore` or `multiCore`: Tom's table lists it far below their own reviews, so the review figures are used.
  - Graphics cards: `fps1080`, `fps1440` and `fps2160` are average frames per second at ultra settings from [Tom's Hardware](https://www.tomshardware.com/reviews/gpu-hierarchy,4388.html).
  - `blender`: median for Blender 4.5 from [Blender Open Data](https://opendata.blender.org/).
  - `premiere`: overall Premiere Pro score from [Puget Systems](https://www.pugetsystems.com/labs/articles/2025-consumer-gpu-content-creation-roundup/).
  - `aiTokens`: `tg128` for Llama 2 7B Q4_0 from the [llama.cpp results](https://github.com/ggml-org/llama.cpp/discussions/10879).
- **Prices**: `priceUSD`, with the date in `priceDate` and the link in `priceSource`. `priceType` is `street` (current shop price), `older` (undated listing) or `launch`.
- **Sockets**: without spaces, such as `AM5` or `LGA1851`. A new socket or memory type works as soon as the parts use the same name.
- **`cpuPower`** in `motherboard.json` (optional): `basic` if a review found that the board, or the one it replaces, struggles with processors above 65 W, or `full` if an entry-level board handles them well. Add the link as `source`. Without it, A520, A620, B840 and H810 boards count as basic.
- **`ratedW`** in `cooler.json`: only the maker's own heat rating. Use `null` if the maker gives none; the overheating reminder then estimates it from the size (`coolingPower` in `src/rules/compat.ts`). Also use `null` when the figure is not believable for the size, as with the 290 W given for the Thermaltake TH120 V2.
- **`front`** in `case.json`: `mesh`, `glass`, `wood`, `sff` (small case) or `open` (open frame). `maxCoolerHeightMm` and `expansionSlots` may be `null` when the maker gives no limit.
- **`fanSides`** in `case.json` (optional): how many fans of each size fit on each side, using `front`, `top`, `side`, `rear`, `bottom`, `shroud` (above the power supply) and `chamber` (behind the board). The totals must match `fanMounts`. Add it when a case mixes 120 mm and 140 mm fans, otherwise the fan check is only approximate.
- **`withRadiator`** in `case.json` (optional): the longest graphics card and the number of 2.5-inch drives that still fit once a radiator is in, for small cases that say so.
- **Ringgit rate**: `myrPerUsd` and `myrRateDate` in `settings.json`.

The lessons behind the underlined words are plain text in [`src/ui/terms.ts`](src/ui/terms.ts), and in Chinese in [`src/ui/terms.zh.ts`](src/ui/terms.zh.ts).

### Chinese

The site is in English and Simplified Chinese. Write new parts in English as before. Names stay as they are, and labels and values the site already knows are translated by themselves. A new sentence in `priceNote`, `specNote` or `note`, or a new value in `details`, shows in English until you add it to [`src/zh.ts`](src/zh.ts): `WORDS` holds whole values, `RULES` pieces of a value and `NOTES` sentences. Running `npm test` on your computer lists what is missing.

Leave the `reference` numbers in `settings.json` alone. They fix what 100 means, so scores stay comparable over time.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 24 or newer.

```
npm install
npm run dev
```

`npm run check-data` checks the parts files. `npm test` runs the tests. `npm run build` makes the site in `dist`.

## Publish with GitHub Pages

In the repository, open **Settings**, then **Pages**, and choose **GitHub Actions** as the source. Every change to the `main` branch is then checked and published.

## Sources and licences

- Part specifications come from [BuildCores OpenDB](https://github.com/buildcores/buildcores-open-db), licensed [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Changes: a selection was made, some values were corrected from maker pages, and prices, benchmarks, heat ratings, and case radiator and fan details were added. The files in `data` are shared under the same licence, which does not allow commercial use.
- Processor and graphics chip details were checked against [Wikipedia](https://en.wikipedia.org/wiki/List_of_AMD_Ryzen_processors) tables (CC BY-SA 4.0). Drive details come from maker pages, Tom's Hardware reviews, [ssd-tester](https://ssd-tester.com/), the [NewMaxx drive list](https://docs.google.com/spreadsheets/d/1ExFofRZOk9BP2-gp0jtMHPmnStkHlkG_3KmqQNgwyBc/) and [pgrid](https://www.pgrid.app/us/ssds). Some board, memory and fan details come from ASUS, Gigabyte and Kingston pages and from pc-part-dataset.
- Benchmark figures come from Tom's Hardware, ComputerBase, Notebookcheck, 3DNews, Puget Systems, Blender Open Data (CC0) and llama.cpp community results. Each part links to its sources.
- Prices were collected on 27 December 2026 from the pages linked on each part. Where no newer US price was found, the price is from July 2025 ([pc-part-dataset](https://github.com/docyx/pc-part-dataset)) and the part says so. Most graphics cards show the cheapest price for their chip.
- The 3D models are drawn in code, one design per product line. No photo or model file is copied. Four graphics card designs follow product photos in [TechPowerUp](https://www.techpowerup.com/review/) reviews. The other ASUS and MSI graphics cards, and some ASUS cases, motherboards, coolers and fans, follow the makers' photos. All other designs were drawn from general knowledge of the products, so their details may differ from the real ones. The code is in `src/three`: `gpu`, `cases.ts`, `boards.ts`, `cooling.ts`, `fans.ts`, `memory.ts`, `drives.ts`, `power.ts` and `chip.ts`. Each file matches parts to designs by name. A new part whose name matches no design gets a plain model, and running `npm test` on your computer lists it.
- [Three.js](https://threejs.org) (MIT) draws the 3D models. [polygon-clipping](https://github.com/mfogel/polygon-clipping) (MIT) cuts their panels. The typeface is [Saira](https://github.com/Omnibus-Type/Saira) (SIL Open Font License).

Product names belong to their owners. This project is not connected to them.
