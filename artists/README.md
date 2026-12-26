# Draw a constellation for The Maester’s Observatory

Unzip the artist kit and open **index.html** in a browser. Choose the Moonmaid and turn off **Artwork** to see the seven stars on their own. How would you draw her?

The numbers in the templates tell you where the stars fall. The descriptions in **anchors.txt** tell you what we chose to put there. In our drawing, Spica marks the tip of the silk trailing from the Moonmaid’s hand. You might have her touch Spica with a fingertip. You’re free to change the pose, the outline and what each star represents.

Each drawing has its own guide. The Stallion and the Horned Lord use the same seven stars, joined differently. The two Ice Dragons share the Little Dipper, but their wings end at different stars. Choose the template for the version you want to draw.

We’ve provided the templates so that you can illustrate the constellations as you imagine them. You can [try your drawings in your own Observatory](#use-your-own-edition), share them with other fans or [send us one or more to include in ours](#offer-a-drawing).

## Photoshop, Krita, Affinity Photo or GIMP

1. Open **templates/maid/maid.psd**. Save a working copy. You can draw in any of the sixteen folders. The two versions of the Crown differ by one star.
2. In the Layers panel, switch **Current art** on and off as you work. Lower its opacity or hide it altogether. Select **Your drawing** and use a light brush. Above it are separate **Stars**, **Lines** and **Numbers** layers. The numbers refer to **anchors.txt**. Keep the guides in place.
3. Use the rings to position the details you’ve chosen. Keep a little space at the edges and allow for the stars to shine through the shading. The dome adds the stars. A painted star would show twice.
4. Hide **Current art**, **Stars**, **Lines** and **Numbers**. Leave **Your drawing** and **Black sky** visible. Export a copy as an 8-bit RGB PNG in sRGB at 100%, without trimming, scaling or changing the canvas. You can also hide Black sky and export on transparency. In Photoshop use File → Export → Export As, PNG. Keep the layered original.
5. In **index.html** select the same drawing and choose your PNG. Check each numbered point. The page checks size and warns about empty or solid backgrounds. It cannot remove marks you painted or left visible. Choose **Save for the Observatory** to get the correctly named PNG over black. If your browser adds a number, remove it before installation.

**No PSD support?** Open **layout.png** for the canvas size. Hide that layer. Import **current.png**, a new empty drawing layer, **lines.png**, **stars.png** and **numbers.png** in that order. Align all layers to the top left at their original size. Place black beneath everything. Follow steps 3–5. On paper, print layout.png, draw on tracing paper, then scan and align over the guides. Invert dark ink on white before exporting.

## A medieval manuscript, for example

Try a narrow gold line for the outer contour, short parallel strokes in the folds of a robe and a little blue at the hem. A page of parchment behind the figure will appear as a luminous rectangle. The dome uses Screen blending, so black disappears and light colours add light. For a restrained result, start with muted colours and compare at normal zoom.

For AI-assisted work use **layout.png** as the composition image. Open the medieval example on the desk and edit the prompt to suit your drawing. Keep the dimensions and coordinates. Supply **current.png** only if you wish to use our drawing as a reference and the service permits that use. Here’s one way to try the other pose.

> Draw the Moonmaid in the manner of a fifteenth-century astronomical manuscript. Use fine gold outlines and a little pale blue in the folds of her gown. Turn her shoulders so she can just touch Spica, the first numbered point, with one fingertip. Place her eye at Porrima, the fourth point. Leave the field black. Omit the numbers, lines, stars, border and lettering.

A generator may move the hand or eye even if you supply exact coordinates. Import the result beneath the guides, reduce its opacity, and move or redraw individual details. Avoid stretching the whole figure to fix one point. If a redrawn composition loses its shape on the dome, bring the outline closer to the original. The projection curves the picture between stars. The hanging cradle alone is reflected by the viewer. Its template already compensates for this.

## Use your own edition

Make a copy of the complete Observatory folder. Replace **dome/plates/maid.png** in the copy, or the corresponding file for another drawing. Keep spelling and case. Open **dome/visitor.html**, or reload it with the cache cleared. Try the Moonmaid at Skirling Pass in Jon’s story and at Shandystone. Check the figure with the lines on and off, then zoom out. Some drawings require the free folk tradition or the eight-star Crown in **dome/index.html**.

Replacing a PNG is a quick way to see your drawing in the sky. It leaves the original labels in place. To keep both versions and give yours its own title, credits and star descriptions, [add your set to the Illustrations menu](https://github.com/Balerion300/maesters-observatory/blob/main/CONTRIBUTING.md#adding-an-accepted-set).

To host it yourself, serve that copy as a static site, keeping all relative paths intact. Publish only files intended for readers. The guide and paper include separate still illustrations which do not change automatically. Include your artist credits and retain the project’s rights and licence notices. The kit alone is not the full site.

## Offer a drawing

We welcome a single drawing or a whole set. [Open a GitHub issue](https://github.com/Balerion300/maesters-observatory/issues/new?title=Illustration%20offer), attach the finished PNG and paste in your completed **credit.txt**. Tell us how to credit you. You can include a title, a link to your work and a note about the stars in your drawing. For example, “1. Spica marks her fingertip.” **The issue and its attachments are public.** Leave out private contact details. The illustrator’s desk runs locally and uploads nothing.

We’ll check the drawing against the stars. If we include it, we’ll show it by default and credit you when your work is in view. Visitors can use **Illustrations** to switch between your work and the Original Set. See [the contribution guide](https://github.com/Balerion300/maesters-observatory/blob/main/CONTRIBUTING.md#offering-a-new-constellation-drawing) for details.

We welcome work drawn by hand and work made with AI assistance. Please identify the process and any borrowed material. Only offer work you have permission to share. For inclusion we suggest [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) with your chosen credit. If adapting our drawings, credit Elio M. García, Jr. and Linda Antonsson of [Westeros.org](https://www.westeros.org/), link the licence, describe changes and use the same or a compatible licence for the adaptation. See **RIGHTS.md**. No rights in the novels are included.

## Rebuilding the kit (maintainers only)

If you change the stars or lines, run `node model/build.cjs`, `node dome/workshop/guide.cjs`, then `python -B publication/build.py --stars` before rebuilding the kit. The guide projects the extra stars onto the existing drawing. Keep only the original registration points in `model/illustrations.json`.

From the repository root run `uv run --no-project --with psd-tools==1.28.0 --with numpy==1.26.4 --with scipy==1.13.1 python -B artists/build.py`. This checks the publication register against the model, builds charts.js and writes artists/artist-kit.zip. The repository includes this ZIP for artists. Rebuild and commit it alongside changes to the templates.
