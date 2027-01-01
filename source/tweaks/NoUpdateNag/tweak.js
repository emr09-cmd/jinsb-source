// NoUpdateNag - runs in SpringBoard with the rest of your tweaks; nothing to Inject into an app for.
//
// What this can and cannot do:
// The actual checking for and downloading of an iOS update is done by a background system service that is not
// an app and not SpringBoard - nothing hosted in SpringBoard (or any app) can see or stop it. There is no tweak
// fix for that part. The real, reliable way to block an iOS update from ever installing is already built into
// iOS itself:
//   Settings > Screen Time > Content & Privacy Restrictions (turn Restrictions on) > Software Update Installation
//   > Don't Allow
// That is enforced by iOS itself and is the part that actually matters.
//
// What this tweak does do: if SpringBoard itself shows a "Software Update available" alert, it closes it right
// away, so you are not interrupted by it. It looks for the alert by its on-screen text rather than a guessed
// private class name, so it does not depend on knowing SpringBoard's exact internals, and it only ever reads
// what is on screen and calls the ordinary, public "dismiss" method - nothing here can crash SpringBoard even
// if it never finds a match.

function classNameOf(obj) {
  try { return String(obj.class()); } catch (e) { return ""; }
}

function findAlertController(view) {
  let r = view;
  for (let i = 0; i < 15 && r; i++) {
    if (/AlertController/.test(classNameOf(r))) return r;
    try { r = r.nextResponder(); } catch (e) { return null; }
  }
  return null;
}

let lastDismissed = 0;
function sweep() {
  if (!pref("dismiss")) return;
  try {
    for (const label of views("UILabel")) {
      let text = "";
      try { text = String(label.text() || ""); } catch (e) { continue; }
      if (!/Software Update|update.*available|iOS \d/i.test(text)) continue;
      const controller = findAlertController(label);
      if (!controller) continue;
      const now = Date.now();
      if (now - lastDismissed < 2000) continue;          // the same alert's several labels all match; close it once
      lastDismissed = now;
      log('NoUpdateNag: closing an alert ("' + text.slice(0, 60) + '")');
      controller.dismissViewControllerAnimated_completion_(false, null);
    }
  } catch (e) {
    log("NoUpdateNag: sweep failed: " + String(e));
  }
}

every(2, sweep);
onPrefs(sweep);
