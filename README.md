# My jinsb source

A source of tweaks for [jinsb](https://github.com/34306/jinsb).

| tweak | what it does |
|---|---|
| Lens | press Volume Up/Down 4 times, any order: the screen freezes, circle something, Google Lens opens. X closes it |

## Use it

1. In jinsb, open the Sources tab.
2. Add `https://emr09-cmd.github.io/jinsb-source/`.
3. Install **Lens** and tap Inject, with "Stay without jinsb" on.

## Add your own tweak

1. Copy `source/tweaks/Lens` to `source/tweaks/<Name>`.
2. Edit `package.json` (give it a new `id`) and `tweak.js`. The script functions are described in jinsb's
   [source_template/README.md](https://github.com/34306/jinsb/blob/main/source_template/README.md).
3. Raise `version` when you change a tweak that is already published, then run `./build.sh` and push.

`tools/make_source.py` is taken from jinsb (GPL-3.0).

| NoUpdateNag | loads with the rest of your tweaks (no per-app Inject). Auto-closes any Software Update alert SpringBoard shows. The real block is a native iOS setting - see the tweak's note |
