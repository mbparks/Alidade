# The Test You Cannot Write

*ALIDADE, FI-225, v1.1.0. Status: draft.*

I shipped v1.0 with a self test that runs thirty four assertions and passes all of them, and a README that admitted the whole thing had never been outside.

Both of those statements were true at the same time, and the gap between them is the most interesting thing about this release.

## What a self test actually proves

A self test is the instrument checking its own arithmetic. Mine converts a coordinate to a grid square and back, intersects two rays at a known crossing, recovers a focal length from two synthetic sightings to six decimal places. All green.

None of that touches the world. Every one of those tests runs on numbers I made up, checked against numbers I derived from the same assumptions. If my model of how a phone reports its compass is wrong, the tests will confirm the wrong model beautifully and forever.

The roadmap for v1.1 was five field questions. Does the reading hold in landscape. Does this phone hand me magnetic north or one already corrected to true. Does the field of view solve survive a real lens. Which vertical datum is that altitude. Does the resection land on a target somebody else already surveyed.

I cannot answer any of them at a keyboard. So the question became what a keyboard *can* build that makes the answers cheap to get and hard to fudge.

## Turning a question into a procedure

Station 08 is called PROOF. Five procedures, each one naming the known limitation it addresses, telling you what to do in four steps, judging your reading against a threshold written down before you took it, and filing the verdict with the fix and heading and screen angle that were live at that moment.

That last part matters more than it sounds. A verdict with no context is a rumour. A verdict stapled to the position, the compass source, the orientation frame and the screen angle is evidence, and it exports with everything else.

The threshold being fixed in advance is the other half. It is very easy, standing on a hillside with cold hands, to look at a six degree disagreement and decide that is probably fine. The instrument decided what fine meant before you left the house, and it says FAIL in red.

## The proof that pays for the station on its own

Limitation 5 was the one that worried me. On iOS the compass heading may arrive already corrected to true north, or it may not, and the documentation does not settle it. If it arrives corrected and you also type in a declination, you add the correction twice and end up ten degrees out in Maryland with absolutely no symptom. Every number looks reasonable. The instrument looks confident. You are just wrong.

The GNSS course over ground settles it, because it is derived from where you actually went and knows nothing about magnetism. Walk a straight leg, tap a button three or four times, and the bias between the compass and the ground track lands on one of exactly two places: near zero, meaning the platform already gives you true north, or near the declination, meaning it gives you magnetic and the correction is yours to apply.

The proof measures the bias with a circular mean, so a leg that happens to run near north does not average 359 and 1 into 180 and hand you nonsense. If the scatter is too wide it refuses to call it. If the local declination is under three degrees it refuses too, because the two cases are not separable there and pretending otherwise would be the worst possible outcome: a confident answer with no information in it.

And when it does call it, it offers you a button that sets the switch. It does not set the switch itself. The instrument found the answer, you decide whether it applies.

Proof 4 works the same way on the vertical datum. Stand on a published elevation, type it and the published geoid separation, and the raw altitude either matches the elevation or matches the elevation plus the separation. One of those is orthometric, one is ellipsoidal, and until you do this there is genuinely no way for a web page to know which one your phone is handing over. If both fit inside the vertical uncertainty, it says inconclusive and tells you to let the fix settle. If neither fits, it says so and does not pick the closer one.

## Refusals are features

Four of the five proofs can come back inconclusive, and I spent as much effort on those paths as on the passing ones.

The field of view proof refuses a landmark sitting too near the reticle, because the reticle is right by definition and testing there proves nothing. The resection proof gives you a working fix down to a fifteen degree cut angle but refuses to call it a *proof* below thirty, because a thin cut that happens to land close is luck. The landscape proof, if you do not give it a known bearing, will not award a pass at all: two orientations agreeing with each other while both being wrong is exactly the failure mode a landscape check exists to catch.

An instrument that always produces a verdict is not measuring anything. It is generating output.

## What is honestly still open

Nothing here has been outside. Station 08 is built and tested against synthetic data, which means I have proven that the proof procedure works on numbers I invented. The recursion is not lost on me.

The difference is that the field work is now bounded. Five procedures, an afternoon, a benchmark, a straight leg and a tower somebody already surveyed. The README carries a limitation zero saying every limitation below it stays open until its proof passes on real hardware.

That is the honest state of it. The arithmetic is proven. The instrument is not. There is a station now whose entire job is to close that gap, and it cannot be closed from here.

Make. Hack. Learn. Share. Repeat.
