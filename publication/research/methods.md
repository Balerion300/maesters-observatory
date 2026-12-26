## Evidence and dates {#evidence}

The [register](register.html) assigns an identifier to each observation, even if a single passage supplies several different clues. The gap at 24 preserves the numbering of a discarded conjecture about a conjunction. Empty phase fields mean that the passage is outside the numerical phase test. A record of moonlight, a moonless interval, a reference to a historical event or the name of a star may still matter to a different test.

Dates follow the [Timeline worksheet](https://docs.google.com/spreadsheets/d/1ZsY3lcDDtTdBWp1Gx6mfkdtZT6-Gk0kdTGeSC_Dj7WM/edit?gid=8#gid=8). Month names are labels for an interval calculation. Use ordinary month lengths with 28 days in February. Day zero is the evening of 1 September 299 AC in the phase calculation. Offset 0 means the evening of the listed date, −1 means the preceding evening including the small hours before dawn on the date itself. Both ends of a range are allowed. The dates for Jaime IV, for instance, are five to seven evenings before the entry for Harrenhal. That is a judgement about a multi-day chapter.

The register draws together references from a much wider set of notes. It is selective. Counting two facets of one scene as two independent measurements would overstate what we know. The earlier report and the rooftop view in *Clash*, Sansa IV, must share one date correction and keep their two-night separation. A reader who thinks the worksheet dates Sansa’s awakening rather than her evening on the roof can decrease **both** offsets by a day to try that reading.

## How to measure a lunar fit {#calendar}

Take a period *P* in days, an origin *E* for a dark moon, a worksheet day *d*, one allowed evening offset *t* and a whole-day correction *s*. Measure the phase in thirtieths of a cycle.

<!-- equation -->

Try origins every three hours, starting at zero and stopping short of *P*. At each origin try corrections from −16 to +16 days. For each group take the smallest absolute correction that satisfies one allowed evening for every linked reading. An unchanged date may therefore depend on the precise evening chosen within its chapter.

<!-- bands -->

**Hits** maximizes the number of unshifted groups. **Within one** maximizes the number needing at most one day each. **Total** minimizes the sum of absolute changes. **Largest** minimizes the biggest single change. Each statistic gets its own best origin. The columns need not describe the same calendar. A total of 48 days could be spread across a number of people travelling in parallel. It is not a request to add 48 days to the length of the story. These are lower bounds within the stated grid and allowed changes. We have imposed no travel times or causal dependencies between separate groups.

### Tests of the assumptions

- **Reference** uses 29.5 days, close to the ordinary [terrestrial phase cycle](https://science.nasa.gov/moon/moon-phases/). The cutoffs above are our choices for prose descriptions.
- **Generous** extends both ends of each interval by 0.75 phase units. It admits either half or either crescent where we originally inferred a direction.
- **Shape only** admits either direction with the original widths. It drops the three codes J, G and V, which depend most directly on brightness or direction of change. That leaves 33 groups.
- **30 days** and **30.4375 days** change only the recurrence. The latter is 365.25 divided by twelve. Neither changes the month lengths of the worksheet dates.

For the comparison between books we fit each book separately. For the combined test we give both books one shared origin. For the prediction test we keep every origin minimizing total movement in *Clash* and count unchanged *Storm* groups at those same origins. For the omission check we drop each group in turn, refit the others and divide by the number remaining. The resulting endpoints are a sensitivity range, with no sampling probabilities attached.

<!-- omission -->

## Which Dance chapters can be placed? {#composition}

The primary comparison uses only the two securely indexed scene counterparts as one group and the other twelve observations as a second. That second group is mixed. The evidence does not justify calling all twelve late. A separate sensitivity exercise fixes the two indexed chapters, assigns five to a provisional later group and tries every allocation of the remaining seven.

| Working status | Published scenes | Evidence and limits |
| --- | --- | --- |
| Early counterparts | Tyrion IV, Daenerys III | Compare [the three partials](index.html#drafts). The indexes establish the presence and order of related scenes. No witness to the lunar wording has been examined. |
| Probably later | Reek I, Reek II, The Prince of Winterfell | [Theon’s status in the 2004 plan](https://www.westeros.org/Citadel/SSM/Entry/1252) and the [later sample chapter](https://georgerrmartin.com/spectrapulse-to-feature-dwd-sample-chapter/) are indirect evidence. |
| Work attested later | The Windblown, Epilogue | [A new viewpoint in Volantis](https://georgerrmartin.com/notablog/2006/05/13/home-alone-3/) suggests Quentyn. That identification and its bearing on a later scene are inferences. [Work on the epilogue](https://georgerrmartin.com/notablog/2010/06/16/stuff-and-nonsense-2/) is explicit. |
| Possible early witness | The Wayward Bride | [The Asha report](https://www.westeros.org/Citadel/SSM/Entry/1332) leaves open which scene it was. |
| Unplaced | Bran I, Bran III, Jon VIII | Early work on those viewpoints, including [revisions to Jon](https://georgerrmartin.com/notablog/2006/03/28/this-that-and-the-other-thing-2/), does not date these passages. |
| Unplaced | Daenerys IV, Daenerys X, Tyrion VII | The secure matches concern different scenes. Early work on the viewpoint is insufficient to date a moon description. |

The full-moon test admits ages 13–17 in a 30-unit cycle. The longest interval between its opposite edges is 3.93 days on a 29½-day clock. The shortest interval between adjacent full windows is 25.57 days. To move from a separation of 19 evenings to the next admissible interval therefore takes at least seven whole days. Two full moons separated by 128 days give a useful comparison. Four cycles are 118 days, so the ten extra days exceed the 3.93-day allowance by just over six days. This pair also needs seven.

The 128 possible assignments of the seven uncertain witnesses save anywhere from zero to eighteen days relative to one shared origin in *Dance*. Choosing a partition after looking at the phases could create the pattern under investigation. The main table therefore keeps the two indexed scenes as the only secure early group.

## Directions, twilight and the seasons {#directions}

The sky tests use the same stars as the Observatory, at epoch J2000. Terrestrial catalogue coordinates are a working hypothesis. Observer latitude, longitude and azimuth are in degrees. East longitude is positive from Oldtown. North is azimuth zero. No test in this appendix depends on a painted ridge, tree or tower. We ignore extinction, refraction and observer parallax.

**Fixed stars.** Set *N* = 360° / 365.25. For the night of index *d*, derive right ascension from an orbit at longitude *Nd*, inclined 23.44° to the equator. For longitude λ and local hour *h* relative to midnight, use the approximate meridian angle α + 180° + (15 + *N*/24)*h* − λ*N*/360. One experiment uses the corresponding terrestrial solar declination. The other holds declination at −20°. Day index zero in this sweep is an orbital reference, independent of civil dates.

| Place | Position | Test applied in bearings.py |
| --- | --- | --- |
| Forest near the Wall | 62° N, 12° E | Day +81. Sample Sun altitudes −9° to −3° at dawn in 1° steps. Rigel within 10° of south and all seven Sword stars above the horizon. |
| Road to Harrenhal | 39° N, 9° E | Day +56. At the transit of Mu Coronae Borealis the Sun must be at least 12° down and all 29 original reference stars of the High Crown, Stallion, Swan and Moonmaid above the horizon. |
| Dragonstone | 37° N, 18° E | Day +115. Every six minutes from half an hour to two and a half hours after sunset. Require the Sun at least 6° down and the seven stars of the Big Dipper, the four stars of the Lantern and the blue eye up. |

We used the original reference stars throughout in order to compare the results of successive trials. The present drawings include a bend in the Swan’s wing (HIP 99639) and the tip of the Galley’s sail (HIP 66798). Both are visible in their respective scenes. We did not add either star to the date tests.

**Pursuit.** For this experiment alone the midnight inside the night of 1 September is assigned index 53. Skirling Pass is at 66° N, 12° E. Declination starts at +8° and decreases to −20° over 91 days. The lunar track goes through the trial conjunction on the first night and is inclined 28.6° to the equator with a descending tangent. Use a nominal phase recurrence of 29.5 days. The alternative September–October sequence starts at 0°, uses 20° inclination and a 30.4375-day recurrence, and advances the initial conjunction by one day. In each trial a single lunar track is used throughout. The independently prescribed Sun means that light must be calculated from the actual angle between the two directions.

We retain the Observatory’s Mars analogue at 1.5237 times the reference orbital radius, a 686.98-day orbit and the sixteenth recurrence of the model year. The planet’s position uses the ordinary orbital Sun. The experimental Sun supplies darkness. For a joint sighting, require a Sun at least 12° down, the planet inside the spherical convex hull of all seven Moonmaid stars, all eight lights above a level horizon, and a rising Moon at least 60% lit. Test each minute from sunset to midnight. The climb may have occupied several hours. Persistence two hours later is an additional check. At the fire we try a departure 144 minutes after sunset and allow 40–60% illumination for half. The novels specify none of these numerical cutoffs.

**Arianne’s view.** For 9 December 2001 at 09:30 UT (02:30 Mountain Standard Time), use Astronomy Engine with no rotation. At Santa Fe (35.68° N, 105.95° W, 2,100 m), the geometric altitudes of the Moon, Porrima and Minelauva were 12.4°, 10.7° and 10.8°. At the same longitude and 24° N, at sea level, they were 13.7°, 12.4° and 11.3°. Include lunar parallax. The departure, 03:15 and 03:45 views use the same fixed panorama. The film compresses those 75 minutes. This illustration does not change the test at +158.

**Shandystone, original experiment.** Use the earlier shared clock and the site at 24° N, 17° E. For the illustration the chosen point above the hair is at orbital longitude 187.1° on a track with ascending node 137° and inclination 5.145° to the reference ecliptic. For a unit target *u* and a unit normal *n* to another circular orbit, the least possible separation is arcsin(|*n* · *u*|). The orbit with node 300° misses by 8.677°. For the alternative, use node 137°, a 27.32166-day **sidereal** revolution and a global longitude adjustment of −4.53925111°. On day 279 the meridian reaches 139.208219° at about 02:55 solar time. The Moon is 48% lit at azimuth 108.70° and altitude 37.45°. The phase recurrence used for the book comparison is a different quantity from this sidereal period.

## One orbital system {#orbits}

[Stellar calculations](stellar.py) and [comparison of starting dates](comparison.py) use [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy) in Python. The Observatory and the head-star diagram use its JavaScript implementation. Except for Vesta, call GeoVector for the apparent geocentric J2000 direction, with aberration enabled. At the reference midnight use the Sun’s right ascension in place of α in the meridian equation above. Add the same constant to every solar-system right ascension, including the Sun’s, at every instant. Leave declinations and the stellar catalogue alone. This rotates the entire orbital system around the catalogue pole. It preserves angular separations between the moving bodies. The old inclined circles play no part in this calculation.

**Vesta.** We used the heliocentric orbital elements of 4 Vesta from [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) (solution 36, 12 October 2035, 00 TDB, J2000 ecliptic). We solve Kepler’s equation, transform to equatorial coordinates and subtract the Earth’s position before applying the common rotation. This is a geometric approximation for the reference year. It omits perturbations, light time and aberration. The four checks against Horizons at 90-day intervals beginning at the epoch differ by less than 0.002° in direction. In the unmarked sky we use a limiting magnitude of 6 for Vesta, with H = 3.25 and G = 0.32. The study can locate it when fainter. Vesta enters none of the chronological tests.

**Night labels.** The evening of 11 September 299 is zero. Its reference midnight at longitude zero corresponds to 12 October 2035, 00 UT, in the working version, with a rotation of −146°. For night *k*, local solar hour *h* relative to midnight and longitude λ, evaluate the bodies at the reference midnight plus *k* + *h*/24 − λ/360 days. The local meridian advances at roughly 15.041° per hour. Twilight estimates hold the midnight solar declination for the night. The viewer rounds the time of sunset and sunrise to whole minutes. These are approximate solar clocks. The analogue years are independent of the worksheet’s civil counter.

**Our working interpretation.** We take south to include bearings from 157.5° to 202.5°. On +81 and +98 we try five-minute steps up to an hour before and after the original times below, independently for the two nights. At dawn we require the Sun between 12° and 3° below the horizon, at dusk between 12° and 6° below. These are our estimates of twilight. We retain all the other stellar requirements. A combination counts once however many times qualify. The separate fixed-declination experiment above retains its original definitions.

| Reading of Jon’s two scenes | Four scenes in 2000 | With the capture, 1900–2099 | Distinct starting dates |
| --- | --- | --- | --- |
| 10°, fixed hours | 1,771 | 599 | 67 |
| 22½°, fixed hours | 3,901 | 1,047 | 90 |
| 22½°, one hour either way, ignoring twilight limits | 6,457 | 1,276 | 127 |
| **22½°, one hour either way, with twilight limits** | **5,146** | **1,087** | **92** |

[Repeat the comparison](twilight.py). For the capture we require Mars inside the Moonmaid at reference midnight and a simultaneous view that evening of all seven stars, Mars inside the figure and the rising Moon at least 55% lit, with the Sun at least 12° down. Of 2,577 combinations passing the four scenes and midnight test, 2,574 give the evening view of Mars and the stars. Requiring the rising Moon leaves 1,087, or 1,027 at 60%. With 55% the best lunar counts remain 15, 21 and 24 out of 37 on fixed dates, within one night and within two. With 60% they are 13, 19 and 21.

**The ride from Shandystone.** In [*A Feast for Crows*, The Queenmaker](register.html#r60), the Moon crowns the Moonmaid as the party sets out. Several hours have passed when Myrcella complains of being tired. The sky reddens later still. We count from Shandystone and allow at least three hours for the ride. George gives no exact duration. Measuring to geometric sunrise already gives the party more time than measuring to the first light in the east. We tried two hours as a more generous alternative.

On night +158 we sampled every two minutes using the moonrise rule below. Allowing three hours before sunrise gave no Moon above either visible head star within twice their separation. With two hours, seven combinations passed for either star and five for both. For comparison only, reducing the ride to one hour gave 24 and 19. We find that hard to reconcile with Myrcella’s complaint. Seven of the latter showed four or more stars. None passed the full seven-star illustration test. These are separate changes to the time allowed for riding.

**Stricter comparison.** The initial grid is every midnight in 2000 times each whole-degree turn from −180° to +179°. Use the sites in the previous table. No observer gets an independent rotation. At the Wall on +81 require all seven Sword stars above the horizon and Rigel within 10° of south at morning Sun altitude −6°. On +56 require the high jewel to transit with the Sun at least 12° down. The other 28 stars are a further check on the chosen night. On +98 require positive altitude and negative hour angle for every Stallion star at evening Sun altitude −8°. At Dragonstone on +115 require all twelve stars up, Dubhe in the western half of the sky and the Sun below −6° at 96 minutes after geometric sunset. Do not count a twilight altitude that the Sun fails to reach.

The four scenes leave 1,771 combinations on 109 dates. Changing just Jaime to +57 or +58 leaves 1,760 or 1,749. Hold the orbits in their ordinary orientation and the Sword leaves twelve dates in 2000, none with the Crown. A test of visibility of all seven Moonmaid stars at Skirling Pass before midnight, in 15-minute steps with the Sun at least 12° down, leaves 1,536 of the 1,771.

**How much does the hour matter?** For the Observatory’s 2035 example on night +81 at 62° N, 12° E, the centre of the Sun reaches 6° below the horizon at about 08:16 local solar time. Rigel bears 180.2° measured clockwise from north. Keeping the same sky and looking an hour earlier or later gives 164.4° and 195.9°. All seven stars remain up. Even within an ordinary Earth morning, choosing the Sun at −9° or −3° instead gives 171.8° or 189.5°. These are changes of observing time only. We have no model for the effect of magic on the seasons.

The same uncertainty applies to the Stallion at dusk, the time of darkness at the Crown’s transit, Davos’s view after sunset, the hours available for Arianne’s ride before sunrise and the visibility of the Thief in twilight. It also affects readings that distinguish a waxing from a waning Moon by the hour. The angular distance between Mars and Spica at a given instant, for example, is independent of when the Sun sets. Whether Jon can see them is another question.

**Daylight in Bran’s chapters.** We use the Sun’s changing declination over an Earth year. Turning the solar system about the celestial pole leaves that declination unchanged. At 65° north we compared daylight a fortnight before and a fortnight after each proposed date (+160 and +197). All 1,771 combinations gave longer days across both intervals. On the two dates themselves the 2035 model gives 11.9 and 16.1 hours of daylight respectively. Working backwards from Shandystone gives 19.0 and 14.9 hours. Bran III spans weeks. We can’t date the observation precisely or assume that daylight in Westeros follows Earth’s annual pattern. We used neither comparison to exclude dates.

**Two centuries under the stricter rule.** Use 1 January 1900 through 31 December 2099 inclusive. The long search first considers whole-degree rotations within 15° of the hilt’s meridian passage at the prescribed dawn. This encloses the 10° azimuth allowance at 62° north. Of 354,203 passing combinations, 1,439 have Mars inside the spherical convex hull of the seven Moonmaid stars at the reference midnight. Of those, 1,438 allow a simultaneous view of all seven and Mars in the preceding evening. At five-minute samples from nine hours before midnight to midnight, require the Sun at least 12° down, all eight above a level horizon and Mars still inside. Add a rising Moon at least 60% lit and 569 remain. The directions for this screen interpolate unwrapped daily positions. Individual readings use the ephemeris at the actual hour.

To allow one missed star scene, the comparison makes a second search. Screen possible Mars positions by the figure’s bounding rectangle with 1° extra for motion between evening and midnight. Test the actual spherical boundary at each sample. This removes the midnight membership requirement and adds one four-scene evening case, none with the 60% Moon. At 55% the four-scene cases number 599 on 67 starting dates. Including three-scene cases gives 1,482 on 165 dates. Pairs with the same starting date have the same phase scores. The extra trial with a half-hour gain retains 580 of the 599. The counts measure our choices of stars, times and thresholds. We searched for a pleasing example after seeing the observations. They are unsuitable for estimating the odds that the author used any particular method.

**The Moon.** A reported percentage uses half of one minus the cosine of the separation of the geocentric Moon and Sun. For the 37 phase groups use the MoonPhase difference of ecliptic longitudes at reference midnight in degrees divided by 12, in place of the uniform 29½-day clock. One turn of the complete system leaves phase unchanged. For each permitted whole-night shift, every observation in a group must satisfy its band on an allowed night. The one- and two-night allowances are independent between groups. They measure sensitivity to uncertain dates. In reading order by book the working sky passes 2/7, 4/7, 3/6, 0/3 and 2/14. For 15 November 2067 the figures are 2/7, 3/7, 5/6, 0/3 and 5/14. None of these scores checks whether a phase is visible from a particular site at the hour in the scene.

**The Thief after the capture (stricter comparison).** On the *Blackbird* at 55° N, 23° E try nights +181 to +205, sampled every six minutes for the first three hours from sunset. Use Mars above the horizon with the Sun at least 9° down. The closest of the 1,438 cases is 46.5° from north. At the grove at 62° N, 12° E sample +230 from eight hours before to eight hours after midnight. Under the same darkness rule eleven cases give both the grove and an early glimpse north of west at sea. Four have a bright rising Moon at the capture, all in 1956. With the Sun only 6° down the four become 61. The time limit at sea and the twilight threshold are interpretations.

**The top of the Moonmaid.** At Shandystone, measure the Moon’s altitude relative to the higher of Porrima and Minelauva. Their separation is 5.97°. For each star the signed lateral angle is arcsin(cos *b* × sin(*A* − *a*)), where *b* and *A* are the Moon’s altitude and azimuth and *a* the star’s azimuth. This is the cross-track angle to the vertical circle through the star. A Moon between the stars in azimuth has zero lateral distance from the span. Otherwise take the smaller absolute lateral angle. The [illustration test](#directions) is separate.

For the comparison near the proposed date, search nights +150 through +190. This wide illustrative bracket begins after [Tywin’s death](https://docs.google.com/spreadsheets/d/1ZsY3lcDDtTdBWp1Gx6mfkdtZT6-Gk0kdTGeSC_Dj7WM/edit?gid=8#gid=8&range=A305:I305) and ends before [Cersei’s news](https://docs.google.com/spreadsheets/d/1ZsY3lcDDtTdBWp1Gx6mfkdtZT6-Gk0kdTGeSC_Dj7WM/edit?gid=8#gid=8&range=A347:I347). It includes no minimum allowance for couriers. Sample backwards in five-minute steps from three hours before geometric sunrise, requiring the Moon below the horizon at evening Sun altitude −6° and above it at departure. The text gives the sequence of events. We supply the time allowance.

| Test in the bracket | Four stellar scenes | Exactly three |
| --- | --- | --- |
| Moon above either visible head star within twice their separation | 45 | 288 |
| Above both visible stars, within twice their separation of the nearer | 28 | 251 |
| Also at least four of seven stars up | 0 | 23 |
| All seven, within one separation and half a separation laterally | 0 | 0 |

Counts represent a combination of calibration and departure night, counted once even if several minutes work. The last line adds both an angular and a visibility requirement. The assumed head stars, horizon, margin and number left visible can all be disputed. These numbers include neither atmospheric refraction nor lunar parallax. One star in the March comparison is less than half a degree up. Its visibility is particularly doubtful.

**Counting back.** With −172° throughout, 15 November 2067 plus 248 nights and 13 February 2068 plus 158 nights both give 20 July 2068 at 00 UT. The observation at 02:15 solar time follows that midnight after correction for the longitude of Shandystone. Test every earlier group shift within ±365 nights while leaving that one instant fixed. Preserve the 56, 81, 98 and 115 nights from the capture within the group. Require the Thief and a rising Moon at least 55% lit on the evening of the capture. The strict comparison gives a 248-night gap. The wider twilight comparison gives 246–248 or 265–276 nights. For 13 February 2068 the Sword alone passes under the wider rule. The Sun never reaches the −8° dusk benchmark for the Stallion, so there is no reference time to shift on that night. No date in the worksheet has been corrected.

### An evening in Santa Fe {#santafe-test}

For [the Santa Fe replay](index.html#santafe), [santafe.py](santafe.py) uses 35.68° N, 105.95° W and 2,100 metres elevation as a representative position in the city. Each observation is at 22:00 Mountain Daylight Time, six hours behind Universal Time. The evening of 12 June therefore uses **13 June 1999 at 04:00 UT**. No shift of date or turn of the orbits enters this calculation. The chart holds the stars fixed to show the motion described in the SkyGlobe manual. Each sample has the same civil hour. A sidereal step would be about four minutes shorter.

The [table](santafe.csv) has one line for each of the 61 evenings of May and June. Use the geocentric apparent direction of Mars in the J2000 frame for the angular distance to Spica and the spherical convex hull of the seven pins. This boundary joins the outermost stars. It can include empty space between them. The painted outline plays no part. The plate coordinates reuse the guide’s gnomonic projection and rotation. The program checks all seven stars against the published drawing. Keep the date fixed and use the actual Earth observer for the apparent, airless altitudes and azimuths. For the stars, rotate the catalogue vectors to the equator and equinox of date. We have not modelled local lights, cloud, the terrain or proper motion since J2000.

For the comparison on 12 June use [NASA JPL Horizons](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27499%27&OBJ_DATA=%27NO%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27coord%40399%27&COORD_TYPE=%27GEODETIC%27&SITE_COORD=%27-105.95%2C35.68%2C2.1%27&START_TIME=%271999-06-13%2004%3A00%27&STOP_TIME=%271999-06-13%2004%3A01%27&STEP_SIZE=%271m%27&QUANTITIES=%271%2C4%2C9%27&CSV_FORMAT=%27YES%27&ANG_FORMAT=%27DEG%27) with target Mars (499), geodetic centre on Earth (399), longitude −105.95°, latitude +35.68°, height 2.1 km, quantity 4 and no atmospheric refraction. Its answer is 196.416569° clockwise from north, 42.648505° above the horizon. Astronomy Engine gives 196.411455° and 42.650969°. The agreement checks the placement of Mars alone. It says nothing about the identity of the Thief.

For a second check compare the [Moon on 31 May](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27301%27&OBJ_DATA=%27NO%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27coord%40399%27&COORD_TYPE=%27GEODETIC%27&SITE_COORD=%27-105.95%2C35.68%2C2.1%27&START_TIME=%271999-06-01%2004%3A00%27&STOP_TIME=%271999-06-01%2006%3A00%27&STEP_SIZE=%271h%27&QUANTITIES=%274%2C10%27&CSV_FORMAT=%27YES%27&ANG_FORMAT=%27DEG%27) at 22:00 and 00:00 local time. At 04:00 and 06:00 UT on 1 June its centre was 4.28° and 22.51° up in Horizons. Its apparent illuminated fraction at 04:00 was about 96.52%. Our corresponding estimate is 96.51%. Compute the fraction from the angle at the Moon between the Sun and the observer, using topocentric vectors. For evenings with the Moon above the horizon the chart reports its altitude at 22:00 and again at midnight, two hours later. The source table includes both readings every night.

The [July 1999 reader index](https://docs.google.com/spreadsheets/d/e/2PACX-1vSQJj1MMr--OsVmCUiIEyWV7jwoBDnFTbA5-1sVbDcZTjUYmKmmuN0ruPApPUEdo98EglqhiKHKRNYJ/pubhtml?gid=189047050&single=true) lists two Jon headings, starting at manuscript pp. 95 and 279, and ends with an Arya heading at p. 456. The Cushing Library lists [pp. 401–500](https://findingaids.library.tamu.edu/index.php/rnw6-9hd6-t5gn) and [501–574](https://findingaids.library.tamu.edu/index.php/f8p3-wshz-fbfn) in box 114, folders 9 and 10 (US TxAM-C C000004-S0001-B0114-F0009 and F0010). The catalogue and index tell us where to look for material missing from the list. We have not examined the manuscript pages. An earlier dated witness to the actual sentence would bear directly on the suggestion of a spring 1999 influence.

In the separate unrotated two-century comparison, the 2,308 dates for the Sword put the reference midnight for the capture between 29 June and 11 July. The midnight Sun at 66° north is only 0.75° to 1.82° below the horizon. At the adopted sunset on +98, all seven stars of the Stallion lose altitude over the following half hour. These results depend on the assigned stars, place and intervals. They do not require a strict reading of “overhead” for Jaime.

## Reproduction {#repeat}

Keep the supplied directory structure. From the directory containing this page run the following commands. No network connection or original books are required for these checks.

```text
python -B moon.py --check
python -B moon.py --mode generous
python -B moon.py --mode shape
python -B moon.py --period 30.4375
python -B bearings.py
python -B sky.py
```

For the shared orbital calculation, install NumPy 1.26.4 and astronomy-engine 2.1.19 in a compatible Python environment, such as Python 3.11. The following calculations then run offline. The last three include the long searches.

```text
python -B stellar.py
python -B comparison.py
python -B santafe.py --check
python -B stellar.py --centuries
python -B comparison.py --all
python -B twilight.py
```

To test an alternative date, copy [passages.csv](passages.csv) under another name and retain the original identifiers. Edit the copy and pass its filename with `python -B moon.py --input alternative.csv`. The built-in checks describe the original readings. A new interpretation may legitimately give other results. The [drawing register](register.html#drawings) and [star table](stars.csv) let you compare each landmark against the charts before trying different stars.

<!-- downloads -->
