# Make your own sky

Open [the editor](../model.html) from the extracted folder. Pick a story and edit one setting at a time. **Preview changes** recalculates the view. **Show original** lets you compare the same scene with the supplied model. **Save model** downloads a complete snapshot called `my-sky.json`. Use **Open model** to resume or try a friend's file. Keep a copy before resetting or closing the page.

A saved file includes your notes. Review them before sharing. Send the JSON to someone who has the same edition. They can open it in the editor without replacing their own files.

## What changes

| Source | Meaning |
| --- | --- |
| [chronology.json](chronology.json) | The Earth reference date marks midnight UT for night zero. Rotation in degrees shifts the solar system in right ascension relative to the fixed stars. Offsets count whole nights from zero. Hours use the local 24-hour clock. A shared date change affects several scenes. |
| [locations.json](locations.json) | Latitude and longitude in degrees, positive north and east. Latitude runs from −66 to 66. Moving a lookout changes the calculation. The painted skyline stays in place. |
| [constellations.json](constellations.json) | Ordered star slots, catalogue references, labels and connecting lines. Slot 0 is the first star. Replace a star in its slot to keep its connections. A catalogue index and a Hipparcos identifier are different numbers. |
| [illustrations.json](illustrations.json) | Registration points in image pixels measured from the top left. X increases rightward and Y downward. Match each point to the same star slot. Check the figure after changing a star. |
| [observations.json](observations.json) | Working notes based on the passage register. An annotation records your interpretation. It does not move a star or revise the published study. |

Select **Drawing** under **Constellations** to edit the Horned Lord independently of the Stallion. They share the registration stars in `stars`. The sequences in `lines` tell the viewer which of those stars to join. The first point in one sequence can also belong to another, as at the buckle of the Horned Lord.

A drawing can use additional stars without changing the position of the artwork. Number these `extraStars` after the registration stars. The high Crown and hanging Cradle have one more registration star, μ Coronae Borealis at slot 7. A drawing in `variants` has its own paths and optional extra stars. If a variant is absent, the viewer uses the main drawing’s paths, as in older saved skies.

The editor keeps the existing set of figures, sites and stories. The guide, paper, baked landscapes and chapter citations stay fixed. A changed sky can disagree with the original captions. Some scenes illustrate a passage independently of the shared clock.

## For maintainers

The export has two fields, `version` (1) and `model` (the five sections above, named by file stem). To adopt a saved sky as the default in your own clean checkout, run `node model/build.cjs --import my-sky.json`. This replaces all five JSON files and rebuilds the offline data. Review the diff before committing.

After editing JSON by hand run `node model/build.cjs` from the repository root. Run `node model/build.cjs --check` to detect stale generated data. Both commands use Node 20 or later and the [same validator](../dome/model.js) as the browser. The generated script lets the browser load data without a server. Keep it beside the viewer.

To run the editor test with Chrome and Node 24, install Playwright locally with `npm install --no-save --package-lock=false playwright sharp`, then run `node --test model/editor.test.cjs`. See the [main README](../README.md) for the other checks.
