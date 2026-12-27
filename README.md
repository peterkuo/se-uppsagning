# SE LAS Notice & Lease Date

A 100% local, offline-ready Swedish statutory notice and apartment lease date calculator (**Region: SE / Sweden**).

- **LAS Employment Notice (LAS § 11, SFS 1982:80)**: Calculates employer statutory notice (1–6 months by tenure: `<2y`, `2–4y`, `4–6y`, `6–8y`, `8–10y`, `≥10y`) or employee resignation (1 month), using UTC calendar math and *Lag (1930:173)* end-of-month clamping. Optional collapsed section for collective agreement (*kollektivavtal*) overrides.
- **Apartment Lease Notice (12 kap. §§ 4–5 Jordabalken)**: Calculates the 3-calendar-month lease end date counted from the nearest turn of the month (*månadsskifte*), highlights the month-end delivery cutoff, supports 1-click alignment to your employment end month, and includes a 1-month option for private sublets (*Lag 2012:978*).
- **Overlap & Printable A4 Notice**: Computes overlap or gap days, optional pro-rated double-rent estimate in integer SEK/öre, and generates a formal printable A4 summary plus a Swedish *Uppsägning av hyresavtal* draft.

> **Disclaimer**: For local calculation and planning reference only — not formal legal or tax advice. Collective agreements (*kollektivavtal*) or individual contracts may differ.

## Languages & Offline Use

The Beta release supports Swedish (`sv`) and English (`en`), automatically falling back to English for other primary languages. All data stays locally in `localStorage` with zero server uploads.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under `/se-uppsagning/` without URL parameters, fragments, or user input. Local previews, offline launches, and downloaded HTML files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the preview](http://127.0.0.1:4173/).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Public Directory](https://peterkuo.github.io/webApps/) · [Handoff](docs/HANDOFF.md)
