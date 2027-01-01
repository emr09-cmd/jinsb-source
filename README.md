# My jinsb source

A source of tweaks for [jinsb](https://github.com/34306/jinsb).

| tweak | what it does |
|---|---|
| Lens | press the power button 4 times: the screen freezes, circle something, Google Lens searches it. X closes |

The circled part of the screen is sent to Google. Lens needs "Stay without jinsb".

## Use it

1. In jinsb, open the Sources tab.
2. Add `https://emr09-cmd.github.io/jinsb-source/`.
3. Install **Lens** and tap Inject.

## Add your own tweak

1. Copy `source/tweaks/Lens` to `source/tweaks/<Name>`.
2. Edit `package.json` (give it a new `id`) and `tweak.js`. The script functions are described in jinsb's
   [source_template/README.md](https://github.com/34306/jinsb/blob/main/source_template/README.md).
3. Raise `version` when you change a tweak that is already published, then run `./build.sh` and push.

`tools/make_source.py` is taken from jinsb (GPL-3.0).

| AppStoreTheme | a theme for the App Store app (Dark Mode, accent colour) plus a hidden Arcade tab and a quick-jump-to-Search button. Install it under the Apps tab, choose App Store, tap Inject |
