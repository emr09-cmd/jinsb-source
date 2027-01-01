# My jinsb source

A source of tweaks for [jinsb](https://github.com/34306/jinsb).

| tweak | what it does |
|---|---|
| Test App | a "Test" icon in the home screen grid that opens a Hello World screen. Made in memory only: gone when switched off, and after a respring |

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
