# My jinsb source

A source of tweaks for [jinsb](https://github.com/34306/jinsb).

| tweak | what it does |
|---|---|
| Test App | a "Test" icon on the home screen that opens a Hello World screen |

## Use it

1. Push this repo to GitHub, then Settings > Pages > deploy from branch `main`, folder `/docs`.
2. In jinsb, open the Sources tab and add `https://<user>.github.io/<repo>/`.
3. Install **Test App** and tap Inject.

The Test icon is drawn by the script; it is not an installed app, so it does not show in the App Library, Spotlight
or Settings. Switching the tweak off or removing it takes the icon away. After a respring or restart it is gone
until the tweak is injected again (jinsb's "Keep the tweaks running" does that by itself, if you turned it on).
It needs "Stay without jinsb", which is on by default.

## Add your own tweak

1. Copy `source/tweaks/TestApp` to `source/tweaks/<Name>`.
2. Edit `package.json` (give it a new `id`) and `tweak.js`. The script functions are described in jinsb's
   [source_template/README.md](https://github.com/34306/jinsb/blob/main/source_template/README.md).
3. Raise `version` when you change a tweak that is already published, then run `./build.sh` and push.

`tools/make_source.py` is taken from jinsb (GPL-3.0).
