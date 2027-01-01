# My jinsb source

A source of tweaks for [jinsb](https://github.com/34306/jinsb).

| tweak | what it does |
|---|---|
| test | press the power button 4 times, fast or slow (up to 3 seconds between presses), for a little animation |

Stop at 4: with **Settings > Emergency SOS > Call with 5 Button Presses** on, one press more starts an
emergency call. Turning it off while testing is safest.

## Use it

1. In jinsb, open the Sources tab.
2. Add `https://emr09-cmd.github.io/jinsb-source/`.
3. Install **test** and tap Inject.

## Add your own tweak

1. Copy `source/tweaks/Test` to `source/tweaks/<Name>`.
2. Edit `package.json` (give it a new `id`) and `tweak.js`. The script functions are described in jinsb's
   [source_template/README.md](https://github.com/34306/jinsb/blob/main/source_template/README.md).
3. Raise `version` when you change a tweak that is already published, then run `./build.sh` and push.

`tools/make_source.py` is taken from jinsb (GPL-3.0).
