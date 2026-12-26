# Credits and scope

These grants cover only the contributions Elio M. García, Jr. and Linda Antonsson of Westeros.org can license. They apply by component, including when components appear together in generated files.

| Original contribution | Terms |
| --- | --- |
| Software, scripts, tests, model structure, original numerical settings and registration points | [MIT](LICENSE). Retain the copyright and permission notice. |
| Original landscape designs and surface patterns in `dome/workshop/` and `trailer/`, rendered panoramas in `dome/horizons/`, constellation drawings in `dome/plates/` and their reproductions in `dome/guide/figures/` and the guide | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en). Credit the authors, link the licence and indicate changes. When sharing an adaptation, use the same or a compatible licence for the adapted artwork. |
| Original documentation, guide prose, research text, diagrams and observation summaries including `model/observations.json` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.en). Credit the authors, link the licence and indicate changes. |

Example for a modified drawing — “Moonmaid, adapted from *The Maester’s Observatory* by Elio M. García, Jr. and Linda Antonsson, [Westeros.org](https://www.westeros.org/), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Colours and star placement changed.” Include the original source link when available.

## Scope and provenance

The [lookout notes](dome/lookouts.md) identify the literary sources and our interpretations. We built the scenery from procedural models and rendered the 18 views locally. MIT covers the software used to build the views. CC BY-SA 4.0 covers our original visual contributions. Neither grant extends to the underlying fictional setting, third-party material or Westeros.org branding.

ESA’s Karen O’Flaherty described the Hipparcos data as public domain and requested acknowledgement in a [reply reproduced in Debian’s public archive](https://bugs.debian.org/cgi-bin/bugreport.cgi?bug=174456). This is a historical statement about the data, not a licence for ESA publications or imagery. This application uses the [Hipparcos Catalogue (ESA, 1997)](https://hipparcos-tools.cosmos.esa.int/HIPcatalogueSearch.html). Tycho-2 and the D3-Celestial reference sample retain their separate notices.

## Sources

| Material | Origin and scope |
| --- | --- |
| The setting, character names, stories and textual references | George R. R. Martin’s works. Consult the [bibliography](publication/research/references.bib) and the [passage register](publication/research/register.html). No official chart, endorsement or grant of rights in the setting is implied. |
| Research and guide | A Westeros.org project drawing on the notes of Elio M. García, Jr. and Linda Antonsson. The paper describes how AI assisted with the work. Credit the specific source behind an observation as well as this interpretation. |
| Dates and draft indexes | Selected proposed dates link back to the contributors’ [Timeline](https://docs.google.com/spreadsheets/d/1ZsY3lcDDtTdBWp1Gx6mfkdtZT6-Gk0kdTGeSC_Dj7WM/edit?gid=8#gid=8). A public [reader index](https://docs.google.com/spreadsheets/d/e/2PACX-1vSQJj1MMr--OsVmCUiIEyWV7jwoBDnFTbA5-1sVbDcZTjUYmKmmuN0ruPApPUEdo98EglqhiKHKRNYJ/pubhtml) supplies manuscript chapter placements. The calculations and uncertainty ranges are ours. Neither source work is reproduced in full. |
| Software, registration, models and illustrations | Observatory work, including AI-assisted development and illustration. Details borrowed from published descriptions and the team’s earlier design work are explained in the [skyline notes](dome/lookouts.md). Lookout shapes, exact placements and story times are interpretations. |
| Astrometry and density map | Hipparcos (ESA, 1997) and Tycho-2 (Erik Høg and colleagues, 2000). See the [catalogue header](dome/catalogue.js) and [notices](dome/guide/notices.txt), including the Tycho-2 BSD terms. |
| Ephemerides | Don Cross, [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy). The [browser library](dome/astronomy.js) retains its MIT notice. The research calculations call the separately installed Python edition. |
| Comparison charts and test data | [Astronomy Engine](https://github.com/cosinekitty/astronomy) for modern regions and boundaries, with [notices](dome/guide/notices.txt). The separate reference sample used for registration tests comes from Olaf Frohn’s [D3-Celestial](https://github.com/ofrohn/d3-celestial), with its [own licence](reference/LICENSE-d3-celestial.txt). |
| [Westeros and our sky](dome/guide/compare.html) | We selected line paths in thirteen regions from the Stellarium team’s [Modern sky culture](https://github.com/Stellarium/stellarium/blob/cb446a1ba9e46815958d3880e31131507865005d/skycultures/modern/index.json) and projected them onto the guide’s charts. The selected paths and adaptations of these figures are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [modern.js](dome/guide/modern.js) includes the Hipparcos identifiers, additional positions and magnitudes from Olaf Frohn’s [D3-Celestial](https://github.com/ofrohn/d3-celestial/blob/7e720a3de062059d4c5400a379146a601d9010e0/data/stars.6.json), and the applicable notices. |
| Lettering | [Uncial Antiqua](dome/fonts/OFL-uncialantiqua.txt), [Marcellus](dome/fonts/OFL-marcellus.txt) and [Alegreya](dome/fonts/OFL-alegreya.txt). The supplied font files retain the SIL Open Font License notices. The print edition can also use locally installed Georgia. No standalone Georgia files are supplied. |

The paper distinguishes the personal account of suggesting the star chart from the assumptions and results of this reconstruction. Westeros.org’s name and branding remain separate from the software licence. External sites and referenced works remain with their respective owners.
