# The Maester’s Observatory

[Open the Observatory](https://observatory.westeros.org/) · [Read the guide](https://observatory.westeros.org/guide/) · [Draw your own constellations](#draw-your-own-constellations) · [Download the artist kit](https://github.com/Balerion300/maesters-observatory/raw/refs/heads/main/artists/artist-kit.zip)

A [Westeros.org](https://www.westeros.org/) project by Elio M. García, Jr. and Linda Antonsson.

Jon and Ygritte give different names to the same seven stars. He sees a stallion. She sees the Horned Lord. Would you have to move a single star to draw both?

One of the reasons we’ve made the Observatory open source is so that you can draw the constellations as you’ve always imagined them and, if you like, [share your drawings with other fans](CONTRIBUTING.md#offering-a-new-constellation-drawing). We’d be very interested to see what half a dozen different artists would make of the Ice Dragon, for example.

[Download the repository](https://github.com/Balerion300/maesters-observatory/archive/refs/heads/main.zip), unpack it and [open the Observatory](dome/visitor.html) in a recent browser. The stars, drawings and landscapes work offline. Choose **Stories** at Winterfell. Select a character, then the underlined title below the place name. Each note tells you where to look and explains how we chose the hour.

## Draw your own constellations

In our drawing of the Moonmaid, Spica marks the tip of the silk trailing from her hand. You might have her reach out and touch Spica with a fingertip. Or you might have quite a different idea of what to do with those seven stars.

[Download the artist kit](https://github.com/Balerion300/maesters-observatory/raw/refs/heads/main/artists/artist-kit.zip) (20 MB), unpack it and open **index.html**. Choose the Moonmaid and turn off **Artwork** to see the stars. The kit includes layered Photoshop files and separate PNG guides for all sixteen illustrations. You can [try your drawing in the sky](artists/README.md#use-your-own-edition) over Skirling Pass or Shandystone without writing a line of code.

You’re welcome to use your drawings in your own copy of the Observatory or [offer us a single illustration or a whole set](CONTRIBUTING.md#offering-a-new-constellation-drawing). If we include your work, we’ll show it by default, credit you alongside it and link to your site if you wish. The quill opens **Illustrations**, where visitors can choose a set or turn off the drawings and follow the lines from star to star.

## Try a different night

Open [model.html](model.html) in Chrome or Edge. No installation or server is needed. Leave the folder intact.

1. Start with Jaime on the road. Change the night from **56** to **58**.
2. Select **Preview changes**. The Moon is now about 58% illuminated. Choose **Show original** to see it at about 38%.
3. Select **Save model**. You can reopen the downloaded file with **Open model** or send it to a friend who has the editor.

Try moving a lookout or choosing a different star for a figure. The [model guide](model/README.md) explains the controls and how to make a saved sky the default in a fork. Coding assistants can start with [AGENTS.md](AGENTS.md).

## Where to start

[Compare Westeros with our sky](https://observatory.westeros.org/guide/compare.html) or open the [offline charts](dome/guide/compare.html). Pick a star in either drawing to find it in the other. Try the Stallion and the Horned Lord, for example. Watch the horse’s eye become the point of the sword. The same seven stars give us two different outlines. **Overlay** puts the two charts together. **Shared lines** picks out pairs of stars joined in both. Switch between the guide and Stellarium to see how much depends on who drew the lines.

In the Observatory, choose a constellation under **Look towards** or hold a star in it. **Compare with our sky** opens the same drawing and, if you held a star, marks it on both charts. The comparison uses the original illustrations. You can turn them off.

- [Observe a night](dome/visitor.html) from one of eighteen vantage points. Start with a story, then look around. The camera points out the relevant figure and leaves the rest of the sky visible.
- [Read the illustrated guide](dome/guide/reader.html). Trace the stars in each drawing, follow Jon from the pass to the Wall or compare the length of one autumn night at the Wall and Sunspear. [Notes on the lookouts](dome/lookouts.md) explain which details we supplied.
- For the original calculations and experiments, open the [local study](dome/index.html) and its [technical guide](dome/guide/index.html). These tools remain separate from the visitor edition.
- [Read *A sky for Westeros*](publication/research/index.html) or its [print edition](publication/output/pdf/a-sky-for-westeros.pdf). [Methods](publication/research/methods.html) and [registers](publication/research/register.html) accompany the paper.
- [Find a passage](publication/research/passages.csv), [identify the stars in a drawing](publication/research/stars.csv) or [import the reading list](publication/research/references.bib). The observations are paraphrased. No copy of a novel or manuscript is needed to run the tests.

The experiment begins with one assumption. Give Westeros the stars of our own sky and allow its cultures to draw their own figures. The names and a handful of directions come from the stories. We chose the stars, the positions of the observers and the sky’s clock. Some stories have specially arranged views. They do not all come from a single calendar. See [the Moonmaid](publication/research/index.html#moonmaid) for a case where this matters.

[Replay the spring of 1999](publication/research/index.html#santafe) to see Mars pass close to Spica in the evening sky over Santa Fe. This example uses the ordinary Earth sky. The [61 positions](publication/research/santafe.csv) and [program](publication/research/santafe.py) accompany the figure.

## Try one calendar

[Start at the pass](dome/index.html#thief) and follow the dates. The working sky uses the night of 11 September 299 as night zero, the positions for 12 October 2035 at 00 UT as a reference and the same −146° turn about the north pole for the Sun, Moon and all seven wanderers. The [first model](dome/index.html#first-thief) preserves the earlier experiment with long nights. The [Shandystone chart](publication/research/index.html#headstars) lets you compare the same crowning under two different counts, inspect the actual head stars and move the hour and night.

## Repeating the work

Run these commands from the top of the unpacked folder with Python 3.10 or later. They use only the standard library and read the supplied data.

```sh
python -B publication/research/moon.py --check
python -B publication/research/bearings.py
python -B publication/research/sky.py
```

The first tests lunar phase against proposed chapter dates. The second tests directions in the sky. The third checks individual examples, including the night of the capture and the Moon above Shandystone. To try your own interpretation, follow [the examples](publication/research/methods.html#repeat). The software checks the calculations. Reading the chapters and deciding what the words allow is a separate task.

For the shared orbital calculation use Python 3.11 with NumPy 1.26.4 and astronomy-engine 2.1.19. These commands start with the scenes, then repeat the 200-year controls. The long searches use daily tables in memory and make no external requests.

```sh
python -B publication/research/stellar.py
python -B publication/research/comparison.py
python -B publication/research/santafe.py --check
python -B publication/research/stellar.py --centuries
python -B publication/research/comparison.py --all
```

**Optional builds**. The prebuilt pages are ready to read. To rebuild them, install Python Markdown 3.7 and run `python -B publication/build.py`. For the current print edition run `node publication/print.cjs` with Playwright and Chrome installed. Fonts may affect pagination. The illustrated sources are the plates in [dome/plates](dome/plates) and the registration data in [illustrations.json](model/illustrations.json).

If you change a tracing in [the sky model](model/constellations.json), rebuild the model and the guide first. Run `python -B publication/build.py --stars` to refresh the star register, then build the reading pages and [artist kit](artists/README.md#rebuilding-the-kit-maintainers-only). The comparison reads the guide charts directly.

**Browser tests**. Use Node.js 24 with Playwright, Chrome and Sharp available to Node. In the folder `dome`, run the following command. The inputs are local files. Leave `OBS_SITE` and `OBS_VISITOR` unset.

```sh
node --test --test-concurrency=2 registration.test.cjs guide.test.cjs compare.test.cjs reader.test.cjs stories.test.cjs visitor.test.cjs illustrations.test.cjs locations.test.cjs wanderers.test.cjs
```

**Landscapes**. The [workshop](dome/workshop) contains the models. The [panorama renderer](trailer/panorama.py) uses a desktop OpenGL 4.3 context, Python, NumPy, Pillow and ModernGL. From inside `trailer` run these two commands in order. The proof goes to `cache` unless you set `OBS_RENDER_TEMP` to a scratch directory for both commands.

```sh
node export.cjs --lookout skirling
python -B panorama.py --proof skirling
```

The proof leaves the supplied skies intact. To replace a baked horizon in a working copy use `--install` in place of `--proof`, then run `node ../dome/workshop/render.cjs --index`. The optional guide generator `node ../dome/workshop/guide.cjs` also needs Python’s astronomy-engine and NumPy packages. It rewrites the comparison data, figures and notices.

## About this copy

The [rights inventory](RIGHTS.md) distinguishes our work, outside sources and third-party notices. The film, sound recordings, personal drafts, private source texts and deployment tools are outside this edition. [How to propose a correction](CONTRIBUTING.md) explains how to cite a passage or offer a different interpretation. [Citation metadata](CITATION.cff) accompanies this copy.

## Credits and reuse

Elio M. García, Jr. and Linda Antonsson of Westeros.org made this reconstruction with the help of OpenAI’s Astra 6.3. The original software and model parameters use [MIT](LICENSE), original constellation and landscape art uses [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) and original editorial work uses [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [scope and exceptions](RIGHTS.md) before reusing assets.
