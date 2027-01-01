// Switch Users - runs in SpringBoard with the rest of your tweaks, no app to Inject into.
//
// Shows a small "Default / <your name>" switcher on the lock screen. Tap one, it's remembered, then you unlock
// the phone exactly as always - this tweak does nothing else and gets out of the way once the chip is tapped.
//
// Important limit: this is a look only. iOS does not let a SpringBoard script create a second, separate user
// account with its own apps and data - that is Apple's own "Shared iPad" feature, and it only exists on
// supervised/MDM devices. So both names point at the exact same phone; only the picked name itself is
// remembered, nothing about the device changes. (setPref does not actually exist in this build of jinsb, so the
// pick is kept in memory here instead - it lasts until the next respring, same as the rest of the tweak.)

const DEFAULT = 1, CUSTOM = 2;
let ui = null;            // { window, chips: { 1: view, 2: view } }
let selectedUser = "Default";

let lockCheck = null;        // "manager" or "view", logged once so a bad log tells us which path to fix

// The real lock state, not a view's own isHidden/alpha (those stayed NO/1 even once its *window* was put away,
// which is why the chips kept showing on the Home Screen). SBLockScreenManager is the standard, long-used API
// for exactly this; CSCoverSheetView's window visibility is the fallback if that's gone on this iOS.
function managerLocked() {
  try {
    const m = cls("SBLockScreenManager");
    if (!m) return null;
    const shared = m.sharedInstance();
    if (!shared) return null;
    return !!shared.isUILocked();
  } catch (e) { return null; }
}

function viewLocked() {
  try {
    for (const v of views("CSCoverSheetView")) {
      const w = v.window();
      if (!w || w.isHidden() || w.alpha() < 0.01) continue;
      return true;
    }
    return false;
  } catch (e) { return false; }
}

function locked() {
  const m = managerLocked();
  if (m !== null) {
    if (lockCheck !== "manager") { lockCheck = "manager"; log("SwitchUsers: using SBLockScreenManager for lock state"); }
    return m;
  }
  if (lockCheck !== "view") { lockCheck = "view"; log("SwitchUsers: SBLockScreenManager unavailable, falling back to CSCoverSheetView's window"); }
  return viewLocked();
}

const Panel = typeof newClass === "function" && newClass("JinsbSwitchUsersChip", "UIView", {
  "touchesEnded:withEvent:": ["v32@0:8@16@24", (self) => {
    try { select(self.tag()); } catch (e) { log("SwitchUsers: tap failed: " + String(e)); }
  }],
});

function chip(tag, frame) {
  const c = Panel.alloc().initWithFrame_(frame);
  c.setTag_(tag);
  c.layer().setCornerRadius_(frame[3] / 2);
  c.setClipsToBounds_(true);
  const label = cls("UILabel").alloc().initWithFrame_([0, 0, frame[2], frame[3]]);
  label.setTextAlignment_(1);
  label.setFont_(cls("UIFont").boldSystemFontOfSize_(14));
  label.setUserInteractionEnabled_(false);
  label.setTag_(99);
  c.addSubview_(label);
  return c;
}

function paint() {
  if (!ui) return;
  for (const [tag, name] of [[DEFAULT, "Default"], [CUSTOM, pref("customName") || "Custom"]]) {
    const c = ui.chips[tag], label = c.subviews()[0];
    label.setText_(name);
    const on = name === selectedUser;
    c.setBackgroundColor_(on ? cls("UIColor").whiteColor() : cls("UIColor").whiteColor().colorWithAlphaComponent_(0.25));
    label.setTextColor_(on ? cls("UIColor").blackColor() : cls("UIColor").whiteColor());
  }
}

function select(tag) {
  selectedUser = tag === CUSTOM ? (pref("customName") || "Custom") : "Default";
  paint();
}

function build() {
  const list = views("SBIconListView")[0] || views("CSCoverSheetView")[0];
  if (!list || !list.window) return;
  const scene = list.window().windowScene();
  if (!scene) return;
  const screen = cls("UIScreen").mainScreen().bounds(), width = screen[2];
  const w = 220, h = 40, x = width / 2 - w / 2, y = 130;

  const window = cls("UIWindow").alloc().initWithWindowScene_(scene);
  window.setFrame_([x, y, w, h]);
  window.setWindowLevel_(100000);          // above the lock screen, like Lens
  window.setBackgroundColor_(cls("UIColor").clearColor());

  const a = chip(DEFAULT, [0, 0, w / 2 - 3, h]);
  const b = chip(CUSTOM, [w / 2 + 3, 0, w / 2 - 3, h]);
  window.addSubview_(a);
  window.addSubview_(b);
  window.setHidden_(false);
  ui = { window, chips: { [DEFAULT]: a, [CUSTOM]: b } };
  paint();
}

function teardown() {
  if (ui) ui.window.setHidden_(true);
  ui = null;
}

function sweep() {
  try {
    const show = pref("enabled") && locked();
    if (show && !ui) build();
    else if (!show && ui) teardown();
    else if (show && ui) paint();
  } catch (e) {
    log("SwitchUsers: sweep failed: " + String(e));
  }
}

if (!Panel) {
  log('Switch Users: turn on "Stay without jinsb" in the settings');
} else {
  every(1, sweep);
  onPrefs(sweep);
}
