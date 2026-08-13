# Three Norths and a Liar

*ALIDADE, FI-225, v1.0.0. Status: draft.*

There is a moment every surveyor, every ham with a beam, and every kid with a Cub Scout compass eventually has. You hold the needle out, it settles, it points somewhere with total conviction, and it is wrong. Not noisy. Not drifting. Wrong, and steady about it.

A magnetometer never tells you it is lying. That is the whole problem, and it is the reason this instrument exists in the shape it does.

## What I wanted

Something simple. Stand somewhere, see the latitude and longitude, see how high I am, hold the phone up and have the camera tell me what I am looking at. A pocket alidade, which is the old name for the sighting rule you swing across a plane table to draw a line toward a thing you can see but cannot walk to.

That is a two hour app if you believe the sensors.

## What the sensors actually give you

They give you less than the marketing does, and the gap is where all the engineering lives.

The browser hands over one accuracy radius and nothing else. No satellite count, no dilution of precision, no fix type. Every phone app that draws you a little constellation of satellites is using a native API a web page does not get. So ALIDADE shows the one number it is given and says plainly, on the screen, that the rest is not available. I would rather have an empty row labelled honestly than a number I made up to fill it.

Altitude is worse. The specification says it is height above the WGS84 ellipsoid. Platforms disagree, and some quietly apply a geoid correction before you see it, which around here is about a hundred feet of difference between two numbers that look equally confident. The browser will not tell you which one you have. So station 02 shows the raw value and every correction as separate lines, never merged, with a label that says what you have asserted rather than what the phone knows. You can type a geoid separation, or stand on a benchmark of known elevation and let the instrument capture the offset. A self test asserts the correction is applied exactly once, because the classic way to be a hundred feet off is to apply the same fix twice.

And then there is north.

## The disagreement is the reading

I built the compass three times.

The magnetometer, read out of the full orientation matrix so it survives tilt. The course over ground from the GNSS solution, which knows nothing about magnetism but only works when you are actually walking. And the true bearing, which is the magnetometer plus a declination you looked up and typed in, with the date you looked it up, because no magnetic model is going in a single file and declination drifts.

The obvious move is to fuse them. Weight them, average them, hand the user one confident arrow. I did not do that, and I do not think it is a close call.

Fusing them destroys the only diagnostic you have. A phone next to a truck body, a panel enclosure, a steel gate, a bike frame, a magnetic phone mount, will read wrong by twenty or thirty degrees and nothing in the API will flag it. But the ground track will not lie, because it is derived from where you actually went. When those two stop agreeing, something is bending the field, and that disagreement is the entire warning system.

So all three sit side by side, the gap between them is displayed in degrees, and past twenty degrees the instrument stops reassuring you and says so. Agreement, incidentally, is still not accuracy. Two instruments can agree and both be wrong. The panel says that too.

## The camera and the field of view nobody exposes

Overlaying a heading tape on a camera image seems easy until you ask what angle each pixel represents. No browser exposes the camera field of view. Not through the track settings, not through the capabilities, nowhere.

Without that number the tape is decorative. The reticle at the centre is right, because the centre is the camera axis by definition, but the marks either side are pure invention.

So the tape is drawn dashed and grey and labelled UNCALIBRATED until you fix it, either by typing the field of view if you know your phone, or by sighting two landmarks of known bearing and letting the instrument solve the focal length from the two screen positions. It is a bisection on a pinhole model, twenty lines of code, and it recovers the field of view to six decimal places in the test. Then the tape turns brass and starts telling the truth, right up until you pinch to zoom, at which point it is void again and the instrument says so.

## Two rays and a thing you cannot stand on

The part I enjoyed most is the oldest trick in the book. Shoot a bearing at something from here. Walk a hundred metres. Shoot it again. The two rays cross on the object, and now you have coordinates for a transformer on the far side of a fence, a chimney, a tower, a tree you are not going to climb.

The catch is the cut angle. As the two rays approach parallel, the crossing point smears out along the line and the error goes to infinity like one over the sine. So the resection reports the cut angle and a quality figure, and below fifteen degrees it refuses to give you a point at all and tells you to move further along the baseline. A refusal with a reason is worth more than a number with a hidden error bar.

## The rule I had to bend, and how

The standing rule for every Field Instrument is that it runs from disk. Double click the file, no server, no localhost, no build step.

Geolocation, absolute orientation and camera access all require a secure context, and mobile browsers treat a file origin inconsistently. There is no clever way around that, so I did not invent one. Station 07 carries a live capability matrix that reports what this browser actually granted, with the reason for each refusal where the API supplies one. Every station falls back: manual position entry, session replay, the overlay still drawing from whatever heading exists. The file opens from disk, the self test runs from disk, and the instrument does honest work at the bench with no sensors at all. For the field you serve it over HTTPS and install it, and the service worker refuses to register anywhere else, which is itself one of the assertions.

That is not a workaround. That is the constraint written down where the user can see it, which is the only version of a constraint that is any use.

## Where it stands

Seven stations, four themes including a red one for after dark, twenty five assertions in the app and sixty six in the harness, all green. Nothing has been walked into a field yet. Everything here has been proven against synthetic orientation and position data, which proves the arithmetic and proves nothing about a hillside in November.

The real v1.1 list comes from taking it outside, standing on a benchmark, and finding out which of the three norths was lying.

Make. Hack. Learn. Share. Repeat.
