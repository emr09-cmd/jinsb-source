// AppStoreTheme - runs inside the App Store app (see "app" in package.json).
//
// The App Store has been mostly SwiftUI since its iOS 13 redesign, so only what still goes through UIKit can be
// reached from here safely: the window itself, and the tab bar's items. Nothing here adds a button or recolours
// UIColor class methods any more - both of those risked an uncaught exception, which ends the app, not just the
// tweak (the crashes).

function probeOnce() {
  try {
    log("AppStoreTheme: windows " + cls("UIApplication").sharedApplication().windows().length +
        ", UITabBar views " + views("UITabBar").length + ", UITabBarController exists " + !!cls("UITabBarController"));
  } catch (e) {
    log("AppStoreTheme: probe failed: " + String(e));
  }
}

// ---- window: Dark Mode ----
function applyWindows() {
  try {
    const windows = cls("UIApplication").sharedApplication().windows();
    for (const w of windows) w.setOverrideUserInterfaceStyle_(pref("dark") ? 2 : 0);
  } catch (e) {
    log("AppStoreTheme: window style failed: " + String(e));
  }
}

// ---- hiding the Arcade tab: greys it out rather than removing it, which is less likely to upset whatever
// controller is managing the tab bar on this version ----
function hideArcade() {
  if (!pref("hideArcade")) return;
  try {
    for (const bar of views("UITabBar")) {
      for (const item of bar.items() || []) {
        if (String(item.title()) === "Arcade") item.setEnabled_(false);
      }
    }
  } catch (e) {
    log("AppStoreTheme: tab hiding failed: " + String(e));
  }
}

let ran = false;
function applyAll() {
  if (!ran) { ran = true; probeOnce(); }
  applyWindows();
  hideArcade();
}

after(0.3, applyAll);
every(2, applyAll);
onPrefs(applyAll);
