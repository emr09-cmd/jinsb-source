// TelegramDark - runs inside Telegram (see "app" in package.json). Forces Dark Mode at the UIWindow level, which
// is a plain, public, supported API: it cannot crash the app the way a private-API hook could.
//
// The actual custom theme (accent colour, chat background) belongs in Telegram's own Settings > Appearance, where
// its in-app colour-wheel editor reaches the chat bubbles and backgrounds this tweak cannot safely touch.

function apply() {
  try {
    const windows = cls("UIApplication").sharedApplication().windows();
    for (const w of windows) w.setOverrideUserInterfaceStyle_(pref("dark") ? 2 : 0);
    log("TelegramDark: styled " + windows.length + " window(s)");
  } catch (e) {
    log("TelegramDark: failed: " + String(e));
  }
}

after(0.3, apply);
every(3, apply);      // new windows (sheets, the photo viewer, etc.) appear as you navigate
onPrefs(apply);
