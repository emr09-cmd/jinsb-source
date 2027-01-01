// GraySoftwareUpdate - runs inside Settings (com.apple.Preferences), needs its own Inject.
//
// Grays out and disables the "Software Update" row and the red-badge "Software Update Available" row, so they
// look inactive. This does not block the update itself (see NoUpdateNag's note for the real, reliable block:
// Settings > Screen Time > Content & Privacy Restrictions > Software Update Installation > Don't Allow).
//
// Everything used here is ordinary public UIKit (UITableViewCell, UILabel, UIColor) - no guessed private class
// names - each call is wrapped so one miss just skips that row instead of stopping the sweep.

function gray() {
  if (!pref("enabled")) return;
  const grayColor = cls("UIColor").grayColor();
  for (const cell of views("UITableViewCell")) {
    let label, text;
    try { label = cell.textLabel(); text = String(label.text() || ""); } catch (e) { continue; }
    if (!/Software Update/i.test(text)) continue;

    try { label.setTextColor_(grayColor); } catch (e) {}
    try { cell.setUserInteractionEnabled_(false); } catch (e) {}
    try { cell.setSelectionStyle_(0); } catch (e) {}
    try { const dt = cell.detailTextLabel(); if (dt) dt.setTextColor_(grayColor); } catch (e) {}

    // the red number badge is its own small subview; gray/hide anything that's just a number
    try {
      for (const sub of cell.contentView().subviews()) {
        let t = "";
        try { t = String(sub.text()); } catch (e) { continue; }
        if (/^\d+$/.test(t)) { try { sub.setHidden_(true); } catch (e) {} }
      }
    } catch (e) {}
  }
}

function sweep() {
  try { gray(); } catch (e) { log("GraySoftwareUpdate: sweep failed: " + String(e)); }
}

every(1.5, sweep);
onPrefs(sweep);
