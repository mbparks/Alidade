# ALIDADE

**FI-228 &middot; v1.2.3**

A handheld position and bearing instrument for a smartphone. It answers three questions in the field: where am I, how high am I, and what am I looking at.

Single file. No build step, no libraries, no CDN, no network request of any kind. Open `alidade.html` and it runs.

## Stations

| # | Station | What it does |
|---|---------|--------------|
| 01 | FIX | Position in DD, DDM, DMS, UTM, MGRS/USNG and Maidenhead. Accuracy radius, speed, course. Settle mode with running mean, standard deviation and a drift plot. Manual fix entry. |
| 02 | ELEVATION | Raw GNSS altitude kept visually separate from every correction. Typed geoid separation, benchmark calibration against a known point, and a labelled chain showing what was applied. |
| 03 | NORTH | Three independent headings shown together with the disagreement between them stated in degrees, plus the spin check for hard iron and traverse mode for automatic bias sampling. |
| 04 | SIGHT | Rear camera with a heading tape, reticle, artificial horizon and a field of view calibration. |
| 05 | MARKS | Named marks that project into the camera view with bearing, range and vertical angle. Bearing rays and two ray resection. |
| 06 | EVIDENCE | Sightings captured as a frame with the overlay burned in, plus the full record. Export to JSON, GPX and CSV. Validated import. |
| 07 | DIAGNOSTICS | Live capability matrix, self test, log, About. |
| 08 | PROOF | Five field procedures that test the instrument against the world, judge the reading against a stated threshold, and file the verdict. |

## The signature: three norths

The magnetometer, the GNSS course over ground, and the magnetic to true conversion are three independent answers, not three views of one answer. ALIDADE never averages them and never picks one for you.

A phone magnetometer standing next to a truck body, a panel, a gate or a battery reads confidently wrong, and a web page has no way to detect hard iron interference. The only warning you get is that the ground track and the compass stop agreeing. That is why the disagreement is displayed as a reading in its own right, with a warning above eight degrees and a refusal to reassure you above twenty.

## Units

Metric or imperial, from the selector in the header, remembered between visits.

This is a display layer and nothing more. Every measurement, every threshold, every stored value and every export stays SI, because a proof that changes its mind when you change the units is not a proof. Switching to imperial changes what is drawn on the glass and how a number you type is read back, and changes nothing else. A test asserts that the same benchmark and resection readings produce the same verdict under both systems, and that a session exported in imperial is still metres on disk.

Typed length fields follow the selector: the label says which unit it wants, the value is converted into metres on the way in, and switching the selector converts what is already in the box rather than reinterpreting it.

GPX elevations stay in metres because the format requires it. CSV columns stay in metres and say so in their headers.

## Field proof

Station 08 exists because a self test can only prove the arithmetic. Five procedures prove the instrument against the world:

| Proof | Addresses | Passes when |
|-------|-----------|-------------|
| 1, landscape hold | limitation 11 | portrait and landscape agree within 2 degrees, and both sit within 2 degrees of a known bearing |
| 2, declination trap | limitation 5 | the walking bias between compass and ground track resolves cleanly onto either zero or the declination |
| 3, field of view on glass | limitation 9 | a third landmark, not used in the solve, lands within 1.5 degrees of where the tape puts it |
| 4, benchmark tie | limitation 2 | the raw altitude matches either the published elevation or that elevation plus the geoid separation, and not both |
| 5, baseline resection | limitation 12 | the resected point falls within 2 percent of mean range of published coordinates, at a cut angle above 30 degrees |
| 6, hard iron sweep | limitation 4 | a two turn spin shows under 2 degrees of once and twice per revolution distortion. Run from station 03, filed with the rest |

Proofs 2 and 4 do more than judge. Proof 2 offers to set the platform switch that stops declination being counted twice, and proof 4 offers to adopt the datum it identified on station 02. Neither acts on its own.

Every proof files its verdict with the fix, heading, screen angle and orientation source that were live at the time, and travels in the session export.

**The limitations below do not clear until their proof has been run and passed.** The instrument judges the numbers you give it against a stated threshold. It cannot tell whether you really stood on the benchmark.

## Running it

- **From disk.** Double click `alidade.html`. Every station opens, the self test runs, manual fix entry and session import work. Whether the sensors come alive depends on how your browser treats a `file://` origin, which is what station 07 reports.
- **In the field.** Serve the whole folder over HTTPS and install it. Geolocation, absolute orientation and the camera all require a secure context. The service worker refuses to register anywhere else, and a self test asserts that refusal.

## Known limitations

0. **Nothing has been proven against the world yet.** Station 08 is built and tested against synthetic data. No proof has been run outdoors. Until proofs 1 through 5 pass on your hardware, treat every limitation below as open.
1. **No barometer.** No web API exposes one. Every elevation figure comes from the GNSS vertical solution, which is the weakest axis of a consumer fix and commonly two to three times worse than the horizontal radius.
2. **Unknown vertical datum.** The Geolocation specification says altitude is height above the WGS84 ellipsoid. Platforms differ, and some apply a geoid correction before you see it. **Proof 4 settles it** by standing on a published elevation, and the datum selector goes from an assertion to a measurement. Until then it is your assertion.
3. **No magnetic model.** Declination is typed in with the date it was looked up, matching GNOMON. Nothing is interpolated and nothing ages automatically.
4. **Hard iron is detected indirectly, not measured.** The browser gives a heading, not a field vector. The spin check on station 03 uses the gyroscope as an independent angular reference and fits the disagreement against turn angle: distortion that repeats once per revolution is hard iron, twice per revolution is soft iron. It tells you the field is bent and roughly how badly, and it cannot tell you the field vector or correct for it. Needs a device motion sensor, which is a separate permission on iOS.
5. **iOS may already correct to true.** `webkitCompassHeading` is documented inconsistently and may arrive already corrected. Adding a typed declination on top would then double count. **Proof 2 settles this**, and offers to set the platform switch on station 03 that suppresses the second correction. Until you run it, the switch stays off and the true column assumes a magnetic platform.
6. **Gimbal lock at ninety degrees of pitch.** Held dead vertical, alpha and gamma stop being separable and only their sum is observable. The camera axis reading stays correct because it comes from the full matrix, but the raw alpha on station 03 will look wrong. This is asserted in the self test so the behaviour is documented rather than surprising.
7. **No satellite count, DOP or fix type.** Not exposed to a web page on any platform. ALIDADE shows the one accuracy radius it is given and does not estimate the rest.
8. **Averaging is not accuracy.** Settle mode reduces random scatter. Multipath off a building, a vehicle or a hillside is a systematic bias and will survive any amount of averaging with a beautifully tight standard deviation.
9. **Camera field of view is not machine readable.** No browser exposes it. Until you type it or solve it from two known bearings, the tape is drawn in the uncalibrated style and any bearing read away from the reticle is a guess. The solved figure belongs to that camera at that zoom and is void if the zoom changes. **Proof 3 checks the solve against a landmark it never saw.**
10. **The two point solve still assumes a centred lens.** Use the three point solve, which recovers the lens centre as well. Two point remains available and is fine on a camera whose axis really is centred, but there is no way to know that in advance except by solving for it.
11. **Screen rotation is handled by using the camera axis, not by a compensation term.** Believed correct on both platforms, unchecked on hardware. **Proof 1 checks it.**
12. **Resection is planar.** Rays are intersected on a local spherical plane. Good to well under a metre over a few kilometres, wrong for long baselines, and refused outright below a fifteen degree cut angle. **Proof 5 checks it against a published target.**
13. **Range and bearing are spherical, not ellipsoidal.** Roughly 0.15 percent scale error, which is far smaller than the compass error feeding it.
14. **Consumer GNSS under canopy and near buildings.** The accuracy radius is the receiver's own optimism, not a measurement of truth.
15. **Sighting images live for the session only.** They are not written into the session file, which would balloon it. Download the PNG before you close the tab.
16. **The MGRS implementation is WGS84 AA scheme only.** Correct for modern receivers, wrong for older Bessel and Clarke based grids.
17. **No maps.** No tiles, no basemap, no geocoding, because none of that can be done offline from a single file.
18. **Wake lock is best effort.** If the platform refuses it, the screen sleeps mid sighting.
19. **The spin check needs a level, steady, two turn sweep.** A wobbling or hurried spin shows up as scatter and an inconclusive verdict. It also assumes the surface you set the phone on is not itself the source of the distortion, which is the most common way to get a clean result that means nothing.
20. **Gyroscope scale error is absorbed, not corrected.** The fit removes a term linear in turn angle so a few percent of scale error is not blamed on the magnetometer. A single turn makes that term and a hard iron signature harder to separate, which is why two turns are asked for.
21. **Calibration profiles are keyed on what the browser will tell us.** Camera label, resolution and zoom. Two different physical cameras that report identically would share a profile, and a lens or sensor swap under the same label would go unnoticed.
22. **Proofs are self reported.** Station 08 judges the numbers you hand it. It has no way to know whether the landmark bearing you typed was right, or whether the benchmark you stood on was the one you think it was.
23. **Units are display only, including in the proof record.** A proof filed while imperial was selected has its detail text written in feet. The judgement behind it was made in metres and would be identical either way, but the wording is frozen at the moment it was filed.
24. **Coordinates and angles have no imperial form.** Degrees, grids and bearings are unaffected by the selector.
25. **Proof 2 needs a real walk.** Below 0.8 m/s the ground track is refused, and a curved leg shows up as scatter and an inconclusive verdict rather than a wrong answer.

## Test state

- 52 in-app assertions, available from the SELF TEST button on station 07.
- 91 harness checks in `harness.js` covering the static audit, WCAG contrast in all four themes, layout overflow guards, the DOM, and the in-app run.
- All green at v1.2.3.

Run the harness with:

```
npm install jsdom
node harness.js
```

## Files

```
alidade.html            the instrument
harness.js              node and jsdom test harness
manifest.webmanifest    PWA manifest
sw.js                   service worker, version stamped cache
icon.svg                source artwork
icon-180.png            iOS home screen
icon-192.png            Android
icon-512.png            splash and store
icon-512-maskable.png   Android maskable
README.md               this file
blog-draft-alidade.md   Gears of Resistance draft, v1.0
blog-draft-alidade-v1.1.md  Gears of Resistance draft, v1.1
blog-draft-alidade-v1.2.md  Gears of Resistance draft, v1.2
```

## Changelog

**v1.2.3** &middot; the sight station works, and the instrument is catalogued as FI-228 (the proposed 225 went elsewhere). The camera placeholder carried `display:flex` from its class, which outranks the `hidden` attribute, so the "camera not started" notice stayed on screen over a running stream and made the station look dead. A global hidden guard fixes it and a harness check keeps it fixed. Station 04 gained its own ENABLE COMPASS button, a compass status row and a camera stream row, so it no longer depends on the operator knowing to visit station 03 first. Refusals from SHOOT BEARING and CAPTURE SIGHTING are now shown on the station instead of only in the log, and they say what to do about it. The camera start calls play explicitly and reports if the video will not run. The render loop is wrapped so one thrown frame can no longer freeze every live readout in the instrument.

**v1.2.2** &middot; header layout fix. The brand row was a single non wrapping flex line, and the theme select sized itself to its longest option, which pushed the whole document wider than a phone screen and clipped every station on the right. The row now wraps, the two selectors are grouped so they drop to their own line together under 400 px, the selects are width capped, and the document carries a horizontal overflow guard. Tables are fixed layout with wrapping cells, the footer wraps, and the long theme option is shortened. Three harness checks added so the overflow cannot come back unnoticed.

**v1.2.1** &middot; metric and imperial toggle in the header, remembered between visits. Distances, elevations, accuracy radii, speeds, drift plot rings, mark ranges and the camera overlay all follow it. Typed length fields are labelled in the selected unit, converted into metres on input, and converted in place when the selector moves. Storage, thresholds, proof judgements and every export stay SI, asserted both ways. 52 in-app assertions, 83 harness checks.

**v1.2.0** &middot; the compass earns its place. Spin check on station 03: the gyroscope integrates turn rate, the compass is compared against it, and a six term least squares fit separates hard iron (once per revolution), soft iron (twice per revolution) and gyroscope scale error (linear in angle). The verdict files as proof 6. Traverse mode collects proof 2 pairs automatically once a second whenever the ground track is valid. Three point camera solve recovers the lens centre alongside the focal length, and proof 3 honours it. Calibration profiles stored per camera and per zoom, applied on reconnect and voided the moment the track settings move underneath them. 47 in-app assertions, 78 harness checks.

**v1.1.0** &middot; station 08, FIELD PROOF. Five procedures that test the instrument against the world and file a judged verdict: landscape hold, declination trap, field of view on glass, benchmark tie, baseline resection. Platform-reports-true switch on station 03, set only by proof 2, so declination cannot be counted twice. Datum adoption from proof 4. Screen angle and the platform switch recorded in every sighting. Session schema carries proofs and still accepts v1.0 files. 34 in-app assertions, 73 harness checks.

**v1.0.0** &middot; first build. Seven stations, four themes, three norths, camera sighting with field of view calibration, marks and resection, evidence capture, session JSON, GPX and CSV export with validated import, capability matrix, PWA layer. MVP stop for review.

## Licence

GPL-3.0
