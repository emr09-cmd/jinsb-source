# My jinsb source

A source of tweaks for [jinsb](https://github.com/34306/jinsb).

| tweak | what it does |
|---|---|
| Containers (experimental) | long press an app > Containers: swaps the app's data folders. The app stays in the chosen one until you pick another. Unofficial, inspired by Crane Lite; keychain and app group data are not swapped |
| Tweaks | a "Tweaks" icon that opens Hello World full screen, as a web app. Long press offers Remove App, with Delete App greyed out. Saved on the device, so it stays after a respring until the tweak removes it |

## Use it

1. In jinsb, open the Sources tab.
2. Add `https://emr09-cmd.github.io/jinsb-source/`.
3. Install **Test App** and tap Inject.

## Add your own tweak

1. Copy `source/tweaks/TestApp` to `source/tweaks/<Name>`.
2. Edit `package.json` (give it a new `id`) and `tweak.js`. The script functions are described in jinsb's
   [source_template/README.md](https://github.com/34306/jinsb/blob/main/source_template/README.md).
3. Raise `version` when you change a tweak that is already published, then run `./build.sh` and push.

`tools/make_source.py` is taken from jinsb (GPL-3.0).
