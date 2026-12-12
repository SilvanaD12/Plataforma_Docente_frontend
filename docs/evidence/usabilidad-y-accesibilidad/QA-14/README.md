# QA-14 Lighthouse evidence

## Local desktop audit

Local desktop audit on November 19, 2026, at 00:17 (Lima time).
Environment: Windows, Chrome, and Vite preview at `http://127.0.0.1:4173`.
Commands: `npm run build` and `npm run lighthouse`.
Lighthouse CI ran three times per page. The table shows the representative run for each page.

| Page | Mode | Environment | Performance | Accessibility | Best practices | SEO | LCP | TBT | Pass |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `/login` | Desktop | Local | 100 | 100 | 100 | 91 | 504 ms | 0 ms | Yes |
| `/registro` | Desktop | Local | 100 | 100 | 100 | 91 | 503 ms | 0 ms | Yes |

Reports: [Login](local-desktop/login.html) and [Registration](local-desktop/registro.html).

## Production audit

Measured on `https://plataformadocente.dev` on November 19, 2026, between 00:33 and 00:53 Lima time. The table records one Lighthouse report for each page and form factor. Download the [eight Lighthouse reports](production-before-public.zip). This public copy omits embedded screenshots and account details. The measured scores and timings are preserved.

| Page | Mode | Performance | Accessibility | Best practices | SEO | LCP | TBT |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/login` | Desktop | 99 | 100 | 100 | 91 | 808 ms | 0 ms |
| `/login` | Mobile | 98 | 100 | 100 | 91 | 1677 ms | 0 ms |
| `/courses` | Desktop | 100 | 100 | 100 | 91 | 550 ms | 0 ms |
| `/courses` | Mobile | 99 | 100 | 100 | 91 | 1651 ms | 0 ms |
| Course unit | Desktop | 100 | 100 | 100 | 91 | 550 ms | 0 ms |
| Course unit | Mobile | 99 | 100 | 100 | 91 | 1653 ms | 0 ms |
| `/downloads` | Desktop | 97 | 98 | 100 | 91 | 1181 ms | 0 ms |
| `/downloads` | Mobile | 95 | 98 | 100 | 91 | 2762 ms | 0 ms |

The `/courses` captures show session verification in progress. Those scores describe the initial load and do not cover the fully rendered course list.

## GitHub Actions verification

[Frontend CI #87](https://github.com/SilvanaD12/Plataforma_Docente_frontend/actions/runs/45534288286) passed on `main` on November 24, 2026, Lima time. The [frontend job](https://github.com/SilvanaD12/Plataforma_Docente_frontend/actions/runs/45534288286/job/138936962578) ran Lighthouse three times in desktop mode for both `/login` and `/registro` against the Vite preview build and published the [lighthouse-reports artifact](https://github.com/SilvanaD12/Plataforma_Docente_frontend/actions/runs/45534288286/artifacts/14986606383).

## Production audit — new .tech domain (December 12, 2026)

Measured on `https://plataformadocente.tech` on December 12, 2026, between 07:26:32 and 07:34:55 Lima time (UTC-5). Chrome on Windows, Lighthouse 13.5.0, navigation mode, simulated throttling, desktop and mobile. The eight JSON reports supplied by the tester are the source of the figures below; some earlier screenshots correspond to separate runs. Requested and final URLs match for every report, with no runtime errors or run warnings. The protected pages were reached with an authenticated session; the original final screenshots were inspected to confirm the requested views. The public extracts do not establish that every dynamic component was rendered at the time of every measured metric.

Download the [eight public JSON extracts](production-tech-20261212-public.zip). They retain original category scores and numerical audit values and record the original file SHA-256. Embedded screenshots, audit detail payloads and DOM snippets are omitted to protect account information; course and unit identifiers are replaced with route parameters. These are not complete Lighthouse viewer reports. The original reports are retained privately.

| Page | Mode | Performance | Accessibility | Best practices | SEO | FCP (ms) | LCP (ms) | TBT (ms) | CLS | Speed Index (ms) | Pass |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| /login | Desktop | 99 | 100 | 100 | 91 | 698 | 698 | 0 | 0.0119 | 698 | Yes |
| /login | Mobile | 98 | 100 | 100 | 91 | 1804 | 1804 | 0 | 0.0000 | 1804 | Yes |
| /courses | Desktop | 99 | 100 | 100 | 91 | 715 | 715 | 0 | 0.0093 | 715 | Yes |
| /courses | Mobile | 99 | 100 | 100 | 91 | 1792 | 1792 | 0 | 0.0000 | 1792 | Yes |
| Course unit overview | Desktop | 99 | 100 | 100 | 91 | 693 | 693 | 0 | 0.0093 | 838 | Yes |
| Course unit overview | Mobile | 99 | 100 | 100 | 91 | 1797 | 1797 | 0 | 0.0000 | 1797 | Yes |
| /downloads | Desktop | 98 | 98 | 100 | 91 | 700 | 1092 | 0 | 0.0093 | 700 | Yes |
| /downloads | Mobile | 93 | 98 | 100 | 91 | 1808 | 3002 | 0 | 0.0000 | 1808 | Yes |

### Comparison with the historical .dev audit

| Page | Mode | Performance .dev | Performance .tech | Difference (points) | LCP .dev (ms) | LCP .tech (ms) | LCP difference (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| /login | Desktop | 99 | 99 | 0 | 808 | 698 | -110 |
| /login | Mobile | 98 | 98 | 0 | 1677 | 1804 | +127 |
| /courses | Desktop | 100 | 99 | -1 | 550 | 715 | +165 |
| /courses | Mobile | 99 | 99 | 0 | 1651 | 1792 | +141 |
| Course unit overview | Desktop | 100 | 99 | -1 | 550 | 693 | +143 |
| Course unit overview | Mobile | 99 | 99 | 0 | 1653 | 1797 | +144 |
| /downloads | Desktop | 97 | 98 | +1 | 1181 | 1092 | -89 |
| /downloads | Mobile | 95 | 93 | -2 | 2762 | 3002 | +240 |

Positive LCP differences indicate a longer rendering time. LCP increased in six of the eight audited combinations and decreased in login Desktop and downloads Desktop.

All eight audited combinations meet the QA-14 thresholds: desktop performance ≥ 90, mobile performance ≥ 80, accessibility ≥ 95, best practices ≥ 90, and SEO ≥ 90.

Desktop performance ranges from 98 to 99 and mobile performance from 93 to 99. Accessibility ranges from 98 to 100, while best practices scored 100 and SEO scored 91 in all eight audits.

TBT is 0 ms in all eight runs, including both downloads audits, as verified against the original Lighthouse JSON files. Downloads Mobile has the highest LCP (3002 ms), representing a potential optimization opportunity.

These are individual lab measurements, not a controlled experiment. Variations cannot be attributed solely to the domain change. Historical local and .dev evidence remains unchanged.
