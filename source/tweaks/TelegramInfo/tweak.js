// TelegramInfo - runs inside Telegram (see "app" in package.json).
//
// v0.1 is deliberately read-only: Telegram's chat view is built on AsyncDisplayKit, a custom Swift node system
// that does its layout off the main thread for speed. A hook only fires on the main thread (anything else runs
// the original untouched), so a hook placed on the wrong method can silently do nothing - or, if the guessed
// class/selector happens to be wrong in a different way, raise an exception that ends the app, the same way the
// App Store attempt did. Rather than guess again, this version only reads what is really there with cls() and
// _shortMethodDescription(), and logs it. It never replaces a method and never creates a view, so it cannot
// crash Telegram - the worst it can do is log nothing useful.
//
// Once the real class/selector names are known from this log, the next version adds the actual hooks for:
// exact timestamps, user/chat IDs, and file size + dimensions on media messages.

// The system-level Dark Mode override is plain, public UIKit, proven safe already - kept as-is.
function applyDark() {
  try {
    const windows = cls("UIApplication").sharedApplication().windows();
    for (const w of windows) w.setOverrideUserInterfaceStyle_(pref("dark") ? 2 : 0);
  } catch (e) {
    log("TelegramInfo: Dark Mode failed: " + String(e));
  }
}
after(0.3, applyDark);
every(3, applyDark);
onPrefs(applyDark);

// ---- read-only probe ----
function exists(name) {
  const c = cls(name);
  log("TelegramInfo probe: class " + name + " " + (c ? "exists" : "MISSING"));
  return c;
}

function dump(name, filter) {
  const c = cls(name);
  if (!c) return;
  try {
    const text = String(c._shortMethodDescription() || "");
    const all = text.split("\n");
    const hit = all.filter(l => filter.test(l));
    log("TelegramInfo dump " + name + " (" + hit.length + " of " + all.length + " lines):\n" + hit.join("\n"));
  } catch (e) {
    log("TelegramInfo dump " + name + " failed: " + String(e));
  }
}

let probed = false;
function probeOnce() {
  if (probed) return;
  probed = true;

  // Candidates from the public (GPL) Telegram-iOS source layout; names and availability can still differ by
  // build, which is exactly what this logs.
  for (const name of [
    "ChatMessageDateAndStatusNode", "ChatMessageItemView", "ChatMessageBubbleContentNode",
    "ChatHistoryListNode", "ChatControllerImpl", "ChatMessageActionButtonsNode",
    "ChatMessageFileNode", "ChatMessageMediaNode", "ChatMessageInteractiveFileNode",
    "PeerInfoController", "PeerInfoScreenNode", "UserInfoController", "ContactsController",
    "ASDisplayNode", "ASTableNode", "ASTextNode", "ASTextNode2",
  ]) exists(name);

  // For whichever of those exist, list methods that look like what exact-time / id / size display would use.
  for (const name of ["ChatMessageDateAndStatusNode", "ChatMessageItemView", "ChatMessageInteractiveFileNode", "PeerInfoController"]) {
    dump(name, /date|Date|time|Time|status|Status|id|Id|ID|size|Size|title|Title|text|Text|peer|Peer/);
  }

  log("TelegramInfo: probe done. Send every \"TelegramInfo probe\" and \"TelegramInfo dump\" line back.");
}

after(1, probeOnce);
