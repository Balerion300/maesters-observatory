# Contributing to The Maester’s Observatory

If you’ve drawn one of the constellations and would like to share it with other fans, [here’s how to offer us your drawing](#offering-a-new-constellation-drawing). We’re as interested in seeing another interpretation of a single constellation as we are in a whole new set.

## Proposing a correction

A useful correction can be as small as a different reading of one word. Start by identifying what another reader could check.

1. Give the book, viewpoint and chapter number or title. Link a [passage number](publication/research/register.html#passages) if there is one. Paraphrase the relevant observation. Leave out scans, full passages, manuscript transcriptions and private notes.
2. Say whether the narrator witnesses the event or someone remembers it. Does “that night” refer to the evening of the stated date, the small hours, or a different night?
3. Separate the text’s constraint from your inference. For a date, name the two events, count the nights and give the proposed start and end. For a constellation, give the landmark and catalogue identifier. For a direction, include latitude and time relative to twilight.
4. Keep the existing case and add the proposed alternative beside it. Report which other observations improve or get worse under the same change. A different Moon for each scene can illustrate the prose, but it cannot test a shared calendar.
5. Give the command and result, including the assumptions you changed. Put new work under your own name only if you wish to be credited. Include its origin and any permissions needed before it is distributed.

For example, to question the date of the duel, distinguish the capture, the release, the last campfire and the duel itself. They occupy four positions in the account. A single number of days without two endpoints cannot resolve the disagreement.

The [paper](publication/research/index.html) sets out the argument. The [methods](publication/research/methods.html) list the tolerances. The [rights inventory](RIGHTS.md) records the current scope of this review copy.

## Offering a new constellation drawing

The numbered stars in the template stay in place. What each represents is up to you. In our Moonmaid, for example, Spica marks the tip of the silk. In yours it might be her fingertip.

You can [use your drawing in your own copy](artists/README.md#use-your-own-edition) and share it with other fans. If you’d like us to consider it for the Observatory as well, here’s what we need.

1. [Download the artist kit](https://github.com/Balerion300/maesters-observatory/raw/refs/heads/main/artists/artist-kit.zip). Open **index.html** in the extracted folder to check your drawing against the stars. Choose **Save for the Observatory** to get the correctly named PNG. The [artist’s guide](artists/README.md) explains how to use the templates.
2. Fill in the [credit slip](artists/credit.txt). Tell us how to credit you, how you made the drawing, whether you used AI and what licence you offer. You can include a title for your set, a link to your work and a note on what the stars mark in your drawing.
3. [Open a GitHub issue](https://github.com/Balerion300/maesters-observatory/issues/new?title=Illustration%20offer). Attach your PNG and paste in the completed slip. **The issue and its attachments are public.** Leave out private contact details and keep your working files. A pull request is also welcome.

We’ll check how the drawing fits the stars and how it looks in the sky. If we include it, we’ll show it by default and credit you in the Observatory. Visitors can choose a different set, including the **Original Set**, under **Illustrations**.

### Adding an accepted set

Keep the original PNGs in place. Put the new files and public credit in a separate folder such as `dome/plates/sets/night-sky/`. Record the artist, source, permission and licence in [RIGHTS.md](RIGHTS.md). Add the set to `guestIllustrations` in [dome/illustrations.js](dome/illustrations.js). For example, a set with just `maid.png` would have this entry.

```js
{ id: 'night-sky', name: 'Night Sky', artist: 'Artist’s chosen name',
  url: 'https://artist.example/', plates: ['maid'],
  landmarks: { maid: { 1: 'Fingertip' } } }
```

Use the folder name as the ID. Start with a lowercase letter and use only lowercase letters, digits and hyphens. The names `featured`, `original` and `none` are reserved. Omit `url` if the artist hasn’t supplied an HTTPS link. List the [drawing filenames](dome/plates) without the extension.

The optional `landmarks` use the numbers on the artist’s template. Here, star 1 is Spica. When a visitor selects it, the Observatory identifies the fingertip. Leave a number out to show the star without a description of its place in the drawing.

The first entry for each drawing takes precedence. Put a new primary set first. When several artists supply the default drawings, **Featured drawings** combines them. The Original Set fills any gaps. Visitors who choose another set keep that choice in browsers with local storage. Check the stars and the credit in **dome/visitor.html** and run the [browser tests](README.md#repeating-the-work) before publication.
