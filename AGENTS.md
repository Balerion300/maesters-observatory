# Working on the Observatory

Start with README.md, RIGHTS.md and model/README.md. Ask which observation the proposed change should explain. If someone wants to try a theory, walk them through model.html and save a separate JSON file. Change the defaults only on request.

- Keep quotations, personal correspondence, unpublished sources, credentials, local paths and raw working archives out of the repository and out of external services. Use public chapter citations and short paraphrases.
- Distinguish what a character sees from our choice of stars, date and terrain. Keep the shared clock for comparisons. Identify staged views explicitly. Report which other scenes a change affects.
- Edit model/*.json and run `node model/build.cjs`. Keep the generated dome/model-data.js in the same commit. Preserve catalogue ordering, slot indices and plate registration. Do not edit vendor libraries or overwrite the research register to fit a proposed sky.
- Run `node model/build.cjs --check` and `node --test model/editor.test.cjs`. Run the relevant dome tests listed in README.md. Check offline use and narrow screens. Document intentional departures from the reference results.
- Retain credit and licence notices. Identify the source and terms of new assets. Keep publication, uploads and deployment separate from local edits.
