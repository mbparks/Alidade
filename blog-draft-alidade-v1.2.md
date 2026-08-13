# Ask a Sensor That Cannot Lie About This

*ALIDADE, FI-225, v1.2.0. Status: draft.*

Limitation 4 has been sitting in the README since the first release, and it is the one I disliked most:

> No hard iron detection. The browser gives a heading, not a field vector, so local distortion is invisible to the instrument.

That is true, and it is also lazy. The browser does not hand over the magnetic field vector, which means I cannot measure distortion directly. It does not follow that I cannot see distortion at all. It only follows that I have to see it through something else.

## The sensor that does not care about metal

A gyroscope measures turn rate. It has no opinion about magnetism whatsoever. Set the phone on a bench, spin it slowly, and you now have two completely independent accounts of the same rotation: how far the gyroscope says you turned, and how far the compass says you turned.

If the field is clean, those two agree. If there is a lump of iron nearby, they do not, and they disagree in a very particular way. A hard iron offset, which is a permanent magnet or magnetised steel adding a fixed field vector, pulls the needle toward one direction, so the error goes positive on one side of the turn and negative on the other. Once per revolution. A soft iron distortion, which is unmagnetised metal reshaping the field, squashes the circle into an ellipse, so the error goes through a full cycle twice per turn.

So the analysis is: integrate the gyroscope, subtract it from the compass, and look at what is left as a function of turn angle. Fit a constant, a linear term, a once per revolution sinusoid and a twice per revolution sinusoid. The two sinusoid amplitudes are your answer.

Two turns, thirty seconds, on a wooden bench. That is the whole procedure.

## The linear term is the honest part

The gyroscope is not perfect either. It has a scale error, typically a few percent, so after a full turn its integral will not land exactly on 360.

That error is linear in turn angle. Hard iron is not. So the fit includes a linear term specifically to absorb the gyroscope's own failing, which stops it being blamed on the magnetometer. There is a test that plants a three percent scale error and no distortion at all and requires the verdict to come back clean.

This is also why the procedure asks for two turns rather than one. Over a single revolution a ramp and a sinusoid are uncomfortably similar. Over two, the ramp keeps going and the sinusoid repeats, and the fit can tell them apart.

One thing I got wrong on the way: I built the fit with turn angle in raw degrees, so the linear column ran from zero to seven hundred while the sinusoid columns ran between plus and minus one. That spread puts a factor of a hundred million across the normal equations and the harmonics came out visibly wrong. Scaling that one column onto zero to one fixed it. The tests caught it, which is the entire point of writing them against planted signals whose answer you already know.

## What it will not do

It tells you the field is bent, roughly how badly, and where in the turn it peaks. It does not give you a field vector and it does not correct anything.

Correcting would mean solving a full ellipsoid fit for hard and soft iron and then applying it, which requires the raw magnetometer readings the browser withholds. Every heading you get has already been through the platform's own fusion and correction. I can see the residue of the distortion. I cannot reach the thing that caused it.

There is also a failure mode I want to name because it is the likely one. If you set the phone down on the tailgate of a truck and spin it there, the spin check will happily report the distortion of that tailgate. If you set it on the workbench with a vice underneath, it reports the vice. A clean result means the spot you spun on was clean. It says nothing about the spot you sight from, which is why the three norths panel is still the primary instrument and the spin check is a spot audit.

## The rest of the release

**Traverse** turns proof 2 from a tapping exercise into a walk. It collects a compass and ground track pair once a second whenever the ground track is valid, and feeds the same judgement. Walk a leg with it running and the declination question answers itself.

**Three point camera solve.** The two point solve recovers focal length and assumes the camera axis lands dead centre in the frame. On a cropped or off centre sensor it does not, and the result is a constant bias across the tape that no amount of care will remove. A third landmark, well to the other side of the frame, makes both recoverable: bisect on the lens centre, solve the focal length at each candidate, and stop where the third bearing lands where it should.

**Calibration profiles.** A solved field of view belongs to one camera at one zoom and nothing else. Profiles are now stored against the camera label, resolution and zoom, applied automatically when that camera comes back, and voided the moment those settings move underneath them. A watchdog checks every two seconds. Pinch to zoom and the tape goes back to dashed and grey without waiting for you to notice.

## Still not outside

Forty seven assertions in the app, seventy eight in the harness, all green, and every one of them still runs on numbers I made up.

The spin check in particular has been proven against planted sinusoids, which proves the fit and proves nothing about a magnetometer. The first real spin is going to be interesting, and my honest expectation is that a phone on an ordinary workbench reads marginal rather than clean.

Make. Hack. Learn. Share. Repeat.
