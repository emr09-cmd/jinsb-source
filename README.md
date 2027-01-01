# My jinsb source

A source of tweaks for [jinsb](https://github.com/34306/jinsb).

| tweak | what it does |
|---|---|
| Lens | press Volume Up/Down 4 times, any order: the screen freezes, circle something, Google Lens opens. X closes it |
| Switch Users | loads with the rest (no app Inject). A Default / custom-name switcher on the lock screen - visual only, see the tweak's note |

## Use it

1. In jinsb, open the Sources tab.
2. Add `https://emr09-cmd.github.io/jinsb-source/`.
3. Install a tweak and tap Inject, with "Stay without jinsb" on.

Note: jinsb cannot inject into apps that come with iOS (App Store, Settings, etc.) - it refuses those outright, so no tweak
here ever targets one.

## Add your own tweak

1. Copy `source/tweaks/Lens` to `source/tweaks/<Name>`.
2. Edit `package.json` (give it a new `id`) and `tweak.js`. The script functions are described in jinsb's
   [source_template/README.md](https://github.com/34306/jinsb/blob/main/source_template/README.md).
3. Raise `version` when you change a tweak that is already published, then run `./build.sh` and push.

`tools/make_source.py` is taken from jinsb (GPL-3.0).
