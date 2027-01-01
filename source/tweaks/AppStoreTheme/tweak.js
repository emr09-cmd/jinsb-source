// AppStoreTheme - runs inside the App Store app (see "app" in package.json). A theme (forced Dark Mode, an accent
// colour) and two small features (hide the Arcade tab, a floating button that jumps straight to Search).
//
// The App Store has been mostly SwiftUI since its iOS 13 redesign, so only what still goes through UIKit can be
// reached from here: the window itself, the tab bar, and anything that still asks UIColor for systemBlueColor.
// That is tried first, and a view-label fallback backs up the tab bar hiding in case the tab bar is not a plain
// UITabBarController on this version.

let probed = false;
function probeOnce() {
  if (probed) return;
  probed = true;
  log("AppStoreTheme: windows " + cls("UIApplication").sharedApplication().windows().length +
      ", UITabBar views " + views("UITabBar").length + ", UITabBarController exists " + !!cls("UITabBarController"));
}

function colorFor(name) {
  const C = cls("UIColor");
  switch (String(name)) {
    case "Pink": return C.systemPinkColor();
    case "Purple": return C.systemPurpleColor();
    case "Teal": return C.systemTealColor();
    case "Orange": return C.systemOrangeColor();
    default: return null;                      // "Default": leave the system colour alone
  }
}

// ---- window: Dark Mode and a tint ----
function applyWindows() {
  try {
    const windows = cls("UIApplication").sharedApplication().windows();
    const accent = colorFor(pref("accent"));
    for (const w of windows) {
      w.setOverrideUserInterfaceStyle_(pref("dark") ? 2 : 0);
      if (accent) w.setTintColor_(accent);
    }
    log("AppStoreTheme: styled " + windows.length + " window(s)");
  } catch (e) {
    log("AppStoreTheme: window style failed: " + String(e));
  }
}

// ---- the accent colour, for buttons/badges that still ask for systemBlueColor ----
hook("+UIColor", "systemBlueColor", (self, orig) => colorFor(pref("accent")) || orig());

// ---- hiding the Arcade tab ----
const arcadeOff = filter("UITabBarController", "setViewControllers:animated:", 0, 'NOT (SELF.tabBarItem.title == "Arcade")');
if (!arcadeOff) log("AppStoreTheme: no UITabBarController to filter; the Arcade tab will be hidden by its label instead");

// Backup: hide whatever view is labelled "Arcade" in the tab bar, in case the filter above had nothing to catch.
function hideArcadeByLabel() {
  if (!pref("hideArcade")) return;
  try {
    for (const bar of views("UITabBar")) {
      for (const item of bar.items() || []) {
        if (String(item.title()) === "Arcade") item.setEnabled_(false);   // greys it out; the safe option from outside SwiftUI
      }
    }
  } catch (e) {
    log("AppStoreTheme: tab label pass failed: " + String(e));
  }
}

// ---- a floating button that jumps to the Search tab ----
let button = null;
function placeButton() {
  if (!pref("quickSearch")) { if (button) button.setHidden_(true); return; }
  const bar = views("UITabBar")[0];
  if (!bar) return;
  if (!button) {
    const frame = bar.window().bounds();
    button = cls("UIButton").alloc().initWithFrame_([frame[2] - 64, frame[3] - 160, 48, 48]);
    button.setBackgroundColor_(cls("UIColor").systemBackgroundColor().colorWithAlphaComponent_(0.9));
    button.layer().setCornerRadius_(24);
    button.layer().setShadowOpacity_(0.3);
    button.setTitle_forState_("🔍", 0);
    button.addTarget_action_forControlEvents_(callback(jumpToSearch), "handle", 64);   // 64 = UIControlEventTouchUpInside
    bar.window().addSubview_(button);
  }
  button.setHidden_(false);
}

function jumpToSearch() {
  try {
    const bar = views("UITabBar")[0];
    if (!bar) throw new Error("no tab bar");
    const items = bar.items() || [];
    const controller = bar.delegate();
    if (controller && items.length) controller.setSelectedIndex_(items.length - 1);
    else throw new Error("no tab bar controller");
  } catch (e) {
    log("AppStoreTheme: jump to Search failed: " + String(e));
  }
}

function applyAll() {
  probeOnce();
  applyWindows();
  hideArcadeByLabel();
  placeButton();
}

after(0.3, applyAll);
every(2, applyAll);        // the App Store swaps in new windows/tab bars as it loads; keep re-applying
onPrefs(applyAll);
onSwitch(on => {
  if (!on && button) { button.setHidden_(true); }
});
