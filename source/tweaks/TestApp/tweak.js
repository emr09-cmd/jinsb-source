// Tweaks - a "Tweaks" icon that opens in its own full-screen window, with a card in the app switcher.
//
// It is a full-screen web app: iOS runs hello.html in its own process. For that iOS needs the web clip saved on the
// device, so the icon is still there after a respring. Switching the tweak off, removing it or "Remove from Home
// Screen" deletes the clip again.

const IDENTIFIER = "7E57A99000004000800000000000E001";
const PAGE = "https://emr09-cmd.github.io/jinsb-source/hello.html";
const ICON = "iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAIAAACyr5FlAAABpUlEQVR42u3bUREAAAREQbmVp4ACWPMSmP29iCxpzgsEh+AQHIJDcAgOwSE4BIfgkOAQHIJDcAgOwSE4BIfgEBwSHIJDcAgOwSE4BIfgEByCQ4JDcAgOwSE4BIfgEByCQ3AIDgkOwaGjON4eHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxynzJkmwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwCE4BIfgEBwSHIJDcAgOwSE4BIfgEByCQ4JDcAgOwSE4BIfgEByCQ3BIcAgOwSE4BIfgEByCQ3AIDsEhwSE4BIfgEByCQ3BofQ2/vJoSqem0aAAAAABJRU5ErkJggg==";

let on = true, icon = null, failed = false, hidden = false, step = "";
// The type iOS gives its own "Remove App" item; replaced by what a real app's menu shows, once one was opened.
let removeType = "com.apple.springboardhome.application-shortcut-item.remove-app", learned = false;

const controller = () => cls("SBIconController").sharedInstance();
const model = () => controller().iconModel();
const manager = () => controller().iconManager();

// ---- the icon ----
function makeClip() {
  step = "making the web clip";
  const clip = cls("UIWebClip").alloc().init();
  clip.setIdentifier_(IDENTIFIER);
  clip.setTitle_("Tweaks");
  clip.setPageURL_(cls("NSURL").URLWithString_(PAGE));
  step = "making it full screen";
  clip.setFullScreen_(true);
  step = "setting the picture";
  const data = cls("NSData").alloc().initWithBase64EncodedString_options_(ICON, 0);
  clip.setIconImage_isPrecomposed_(cls("UIImage").imageWithData_(data), false);
  step = "saving the web clip";
  clip.createOnDisk();
  return clip;
}

const ours = other => !!icon && !!other && !!other.isEqual_(icon);

function add() {
  if (!on || hidden || failed) return;
  try {
    step = "looking for the icon";
    if (icon && model().containsIcon_(icon)) return;
    const clip = makeClip();
    step = "adding it to the icon model";
    // after a respring iOS may have loaded it from the saved clip already
    icon = model().bookmarkIconForWebClipIdentifier_(IDENTIFIER);
    if (icon && String(icon.displayName()) !== "Tweaks") {    // loaded under the old name
      model().removeIcon_(icon);
      icon = null;
    }
    if (!icon) {
      icon = model().addBookmarkIconForWebClip_(clip);
      if (!icon) throw new Error("no icon came back");
      step = "placing it on the home screen";
      manager().addNewIconToDesignatedLocation_options_(icon, 0);
    }
    log("Tweaks icon is on the home screen");
  } catch (e) {
    failed = true;                                            // no second try until the tweak is switched again
    log("failed while " + step + ": " + String(e));
  }
}

function remove() {
  try {
    if (icon) model().removeIcon_(icon);
    const clip = cls("UIWebClip").webClipWithIdentifier_(IDENTIFIER);
    if (clip) clip.removeFromDisk();
    log("Tweaks icon removed");
  } catch (e) {
    log("could not remove it (delete the bookmark by hand): " + String(e));
  }
  icon = null;
}

// ---- long press: like an app that cannot be deleted ----
function hide() {
  hidden = true;
  remove();
}

function askToRemove() {
  const list = views("SBIconListView")[0];
  if (!list) return;
  const Alert = cls("UIAlertController"), Action = cls("UIAlertAction");
  const alert = Alert.alertControllerWithTitle_message_preferredStyle_('Remove "Tweaks"?', "Removing from Home Screen hides the app. This app cannot be deleted.", 1);
  alert.addAction_(Action.actionWithTitle_style_handler_("Remove from Home Screen", 0, callback(hide)));
  const erase = Action.actionWithTitle_style_handler_("Delete App", 2, null);
  erase.setEnabled_(false);                                   // greyed out
  alert.addAction_(erase);
  alert.addAction_(Action.actionWithTitle_style_handler_("Cancel", 1, null));
  list.window().rootViewController().presentViewController_animated_completion_(alert, true, null);
}

const MENU = "SBHIconViewApplicationShortcutsContextMenuProvider";
hook(MENU, "effectiveApplicationShortcutItemsForIconView:", (self, orig, view) => {
  const items = orig() || [];
  const names = () => items.map(item => String(item.localizedTitle()) + " (" + String(item.type()) + ")").join(", ");
  if (!ours(view.icon())) {
    const real = !learned && items.find(item => String(item.localizedTitle()) === "Remove App");
    if (real) {
      removeType = String(real.type());
      learned = true;
      log("a real app's menu: " + names());
    }
    return;
  }
  log("menu had: " + names());
  const isDelete = item => /bookmark|delete|remove/i.test(String(item.type()) + " " + String(item.localizedTitle()));
  let entry = items.find(isDelete);
  if (!entry) entry = cls("SBSApplicationShortcutItem").alloc().init();
  entry.setType_(removeType);
  entry.setLocalizedTitle_("Remove App");
  try {                                                       // the symbol of the original: a minus in a circle
    entry.setIcon_(cls("SBSApplicationShortcutSystemPrivateIcon").alloc().initWithSystemImageName_("minus.circle"));
  } catch (e) {
    log("no symbol for Remove App: " + String(e));
  }
  return [entry, ...items.filter(item => !isDelete(item))];   // first, as on any app
});
hook(MENU, "shouldActivateApplicationShortcutItem:atIndex:forIconView:", (self, orig, item, index, view) => {
  // real apps use the same type: only this icon's is taken over
  if (!ours(view.icon()) || String(item.type()) !== removeType) return orig();
  after(0.4, askToRemove);                                    // once the menu has closed
  return false;
});

if (typeof callback !== "function") {
  log('turn on "Stay without jinsb" in the settings: the Tweaks icon needs it');
} else {
  add();
  every(5, add);
  onSwitch(state => {
    on = state;
    failed = false;
    hidden = false;                                           // off and on again brings a hidden icon back
    if (on) add();
    else remove();
  });
}

// ================ Containers, loaded and managed from the Tweaks app ================
(function containers() {
  // Containers - an unofficial take on per-app data containers, not Crane and not made by its developer.
  //
  // The app is closed and what is in its Documents, Library and tmp folders changes places with what the chosen
  // container holds. Only moves, never a delete (except "Delete a Container"). The app then keeps that data, also when
  // opened from its icon, until another one is chosen. Keychain items and app group folders are NOT swapped.

  const ITEM = "com.emr09.containers.menu", STORE = "emr09.containers", STATE = "emr09.containers.state";
  const ROOT = ".emr09-containers", PARTS = ["Documents", "Library", "tmp"], OLD = "emr09-containers";
  let busy = false;

  const defaults = () => cls("NSUserDefaults").standardUserDefaults();
  const files = () => cls("NSFileManager").defaultManager();
  const read = key => defaults().objectForKey_(key) || {};
  function write(key, bundle, value) {
    const next = read(key);
    next[bundle] = value;
    defaults().setObject_forKey_(next, key);
    defaults().synchronize();
  }
  const listFor = bundle => read(STORE)[bundle] || [];          // [{ id, name }]
  const save = (bundle, list) => write(STORE, bundle, list);
  // { active: the container whose data is in place, from, to, phase: of a swap that has not finished }
  const stateFor = bundle => read(STATE)[bundle] || { active: "default" };
  const setState = (bundle, state) => write(STATE, bundle, state);

  // ---- boxes ----
  // Asked for from the Tweaks app, boxes need a window of their own to show above it (`over`).
  let over = false, host = null;
  function hideHost() {
    if (host) host.setHidden_(true);
    host = null;
  }
  function present(alert) {
    const list = views("SBIconListView")[0];
    if (!list) return;
    let window = list.window();
    if (over) {
      hideHost();
      host = cls("UIWindow").alloc().initWithWindowScene_(window.windowScene());
      host.setWindowLevel_(1100);
      host.setRootViewController_(cls("UIViewController").alloc().init());
      host.setHidden_(false);
      window = host;
    }
    window.rootViewController().presentViewController_animated_completion_(alert, true, null);
  }
  const box = (title, message, style) => cls("UIAlertController").alertControllerWithTitle_message_preferredStyle_(title, message, style);
  function button(alert, title, style, run) {
    const handler = callback(() => {
      hideHost();                                               // an empty window would swallow every touch
      if (run) after(0.3, () => safely(title, run));
    });
    alert.addAction_(cls("UIAlertAction").actionWithTitle_style_handler_(title, style, handler));
  }
  function safely(what, fn) {
    try { fn(); } catch (e) {
      log(what + " failed: " + String(e));
      const alert = box("Containers", "That did not work. The jinsb log says why.", 1);
      button(alert, "OK", 1);
      present(alert);
    }
  }

  // ---- where things are ----
  function dataFolder(bundle) {
    const app = cls("SBApplicationController").sharedInstance().applicationWithBundleIdentifier_(bundle);
    const url = app && app.info().dataContainerURL();
    if (!url) throw new Error("no data folder for " + bundle);
    return String(url.path());
  }
  const exists = path => !!files().fileExistsAtPath_(path);
  function makeFolder(path) {
    files().createDirectoryAtPath_withIntermediateDirectories_attributes_error_(path, true, null, null);
    if (!exists(path)) throw new Error("could not create " + path);
  }
  function inside(path) {
    const found = files().contentsOfDirectoryAtPath_error_(path, null);
    if (!found && exists(path)) throw new Error("could not list " + path);
    return (found || []).map(String);
  }

  // ---- the swap ----
  function move(from, to, done) {
    if (!files().moveItemAtPath_toPath_error_(from, to, null)) throw new Error("could not move " + from + " to " + to);
    done.push([from, to]);
  }
  // Everything in the parts of `source` goes to those of `target`. What is in the way is set aside, never overwritten.
  function moveAll(data, source, target, done) {
    for (const part of PARTS) {
      makeFolder(target + "/" + part);
      for (const name of inside(source + "/" + part)) {
        if (part === "Library" && name === OLD) continue;
        const to = target + "/" + part + "/" + name;
        if (exists(to)) {
          log("already there again, set aside: " + part + "/" + name);
          const aside = data + "/" + ROOT + "/set-aside/" + Date.now() + "-" + done.length;
          makeFolder(aside);
          move(to, aside + "/" + name, done);
        }
        move(source + "/" + part + "/" + name, to, done);
      }
    }
  }
  const kept = (data, id) => data + "/" + ROOT + "/" + id;

  // Carries out, or finishes, the swap that the state describes. A failure puts back what this call has moved.
  function finishSwap(bundle) {
    const state = stateFor(bundle);
    if (!state.phase) return;
    const data = dataFolder(bundle), done = [];
    try {
      if (state.phase === "out") {
        moveAll(data, data, kept(data, state.from), done);
        setState(bundle, { active: state.active, from: state.from, to: state.to, phase: "in" });
      }
      moveAll(data, kept(data, state.to), data, done);
      for (const part of ["Documents", "Library/Preferences", "Library/Caches", "tmp"]) makeFolder(data + "/" + part);
      setState(bundle, { active: state.to });
    } catch (e) {
      let stuck = 0;
      for (const [from, to] of done.reverse()) if (!files().moveItemAtPath_toPath_error_(to, from, null)) stuck++;
      if (!stuck) setState(bundle, state.phase === "out" ? { active: state.active } : state);
      throw new Error(String(e) + (stuck ? " (" + stuck + " item(s) could not be moved back; choose a container again to finish)" : " (put back as it was)"));
    }
  }

  function close(bundle) {
    cls("FBSSystemService").sharedService().terminateApplication_forReason_andReport_withDescription_(bundle, 1, false, "Containers");
  }

  // Whether the app's process is still there; null if this iOS does not say.
  function running(bundle) {
    try {
      const state = cls("SBApplicationController").sharedInstance().applicationWithBundleIdentifier_(bundle).processState();
      return !!state && !!state.isRunning();
    } catch (e) {
      return null;
    }
  }
  // Calls `then` once the app has quit. An app that is still running would write its data into the other container.
  function whenClosed(bundle, then, done, tries = 0) {
    after(0.5, () => {
      const state = running(bundle);
      if (tries >= 3 && state !== true) {                       // at least 2 seconds, for its last writes
        log(bundle + (state === null ? ": cannot tell if it has quit, waited" : " has quit"));
        then();
      } else if (tries >= 20) {
        busy = false;
        done(() => safely("switching containers", () => { throw new Error(bundle + " did not quit: nothing was moved"); }));
      } else whenClosed(bundle, then, done, tries + 1);
    });
  }

  function launch(bundle, id) {
    if (busy) return;
    busy = true;
    // on screen until the swap is through, so that the wait is not taken for something gone wrong
    const wait = box("Switching…", "Please wait. The app opens by itself and may be slow to load.", 1);
    present(wait);
    const done = then => {
      wait.dismissViewControllerAnimated_completion_(false, null);
      hideHost();
      after(0.4, then);
    };
    close(bundle);
    whenClosed(bundle, () => done(() => {
      safely("switching containers", () => {
        finishSwap(bundle);                                     // one that was interrupted comes first
        const active = stateFor(bundle).active;
        if (active !== id) {
          const data = dataFolder(bundle);
          for (const part of PARTS) makeFolder(kept(data, active) + "/" + part);
          setState(bundle, { active, from: active, to: id, phase: "out" });
          finishSwap(bundle);
          log("switched " + bundle + " from " + active + " to " + id);
        }
        cls("FBSSystemService").sharedService().openApplication_options_withResult_(bundle, {}, null);
      });
      busy = false;
    }), done);
  }

  // ---- the lists ----
  function create(bundle) {
    const alert = box("New Container", "A name for it:", 1);
    alert.addTextFieldWithConfigurationHandler_(null);
    button(alert, "Create and Open", 0, () => {
      const name = String(alert.textFields()[0].text() || "").trim() || "Container " + (listFor(bundle).length + 1);
      const container = { id: "c" + Date.now(), name };
      save(bundle, [...listFor(bundle), container]);
      launch(bundle, container.id);
    });
    button(alert, "Cancel", 1);
    present(alert);
  }

  function erase(bundle, appName) {
    const alert = box("Delete a Container", "Its data for " + appName + " is erased for good. The one in use is not listed.", 0);
    const state = stateFor(bundle);
    for (const container of listFor(bundle)) {
      if (container.id === state.active || (state.phase && (container.id === state.from || container.id === state.to))) continue;
      button(alert, "Delete " + container.name, 2, () => {
        const path = kept(dataFolder(bundle), container.id);
        if (exists(path) && !files().removeItemAtPath_error_(path, null)) throw new Error("could not delete " + path);
        save(bundle, listFor(bundle).filter(c => c.id !== container.id));
      });
    }
    button(alert, "Cancel", 1);
    present(alert);
  }

  function choose(bundle, appName) {
    const active = stateFor(bundle).active, mark = id => id === active ? "✓ " : "";
    const alert = box(appName + " Containers", "Unofficial custom version. The app stays in the one you pick. Keychain logins are shared.", 0);
    button(alert, mark("default") + "Default", 0, () => launch(bundle, "default"));
    for (const container of listFor(bundle)) button(alert, mark(container.id) + container.name, 0, () => launch(bundle, container.id));
    button(alert, "New Container…", 0, () => create(bundle));
    if (listFor(bundle).some(c => c.id !== active)) button(alert, "Delete a Container…", 2, () => erase(bundle, appName));
    button(alert, "Cancel", 1);
    present(alert);
  }

  // ---- from the Tweaks app ----
  // Its page can do one thing that reaches here: copy a text. Only these three are acted on, and none of them
  // changes any data without a further tap.
  const LOADED = "emr09.containers.loaded", COMMAND = "emr09tweaks:containers";
  const enabled = () => !!defaults().boolForKey_(LOADED);     // not until loaded in the Tweaks app

  function pickApp() {
    const mine = Object.keys(read(STORE));
    const apps = cls("SBApplicationController").sharedInstance().allApplications()
      .map(app => ({ bundle: String(app.bundleIdentifier()), name: String(app.displayName()) }))
      .filter(app => !app.bundle.startsWith("com.apple."))
      .sort((a, b) => mine.includes(b.bundle) - mine.includes(a.bundle) || a.name.localeCompare(b.name));
    const alert = box("Containers", "Choose an app. Unofficial custom version.", 0);
    for (const app of apps) button(alert, (mine.includes(app.bundle) ? "● " : "") + app.name, 0, () => choose(app.bundle, app.name));
    button(alert, "Cancel", 1);
    present(alert);
  }

  function setEnabled(value) {
    defaults().setBool_forKey_(value, LOADED);
    defaults().synchronize();
    const alert = box("Containers " + (value ? "loaded" : "unloaded"), value ? "Long press an app to use it." : "Apps stay on the data they have now.", 1);
    button(alert, "OK", 1);
    present(alert);
  }

  function command() {
    const text = String(cls("UIPasteboard").generalPasteboard().string() || "");
    if (!text.startsWith(COMMAND)) return;                      // anything else is not ours to look at
    const what = text.slice(COMMAND.length + 1).split(":")[0];
    over = true;
    safely("the request of the Tweaks app", () => {
      if (what === "on" || what === "off") setEnabled(what === "on");
      else if (what === "manage" && enabled()) pickApp();
      else if (what === "manage") setEnabled(false);
    });
  }
  if (typeof onPost === "function") onPost("com.apple.pasteboard.notify.changed", command);

  // ---- the long press menu of apps ----
  const MENU = "SBHIconViewApplicationShortcutsContextMenuProvider";
  hook(MENU, "effectiveApplicationShortcutItemsForIconView:", (self, orig, view) => {
    const items = orig() || [], icon = view.icon();
    if (!enabled() || !icon || !icon.isApplicationIcon()) return;
    const entry = cls("SBSApplicationShortcutItem").alloc().init();
    entry.setType_(ITEM);
    entry.setLocalizedTitle_("Containers");
    entry.setIcon_(cls("SBSApplicationShortcutSystemPrivateIcon").alloc().initWithSystemImageName_("square.stack"));
    return [...items, entry];
  });
  hook(MENU, "shouldActivateApplicationShortcutItem:atIndex:forIconView:", (self, orig, item, index, view) => {
    if (String(item.type()) !== ITEM) return orig();
    const icon = view.icon(), bundle = String(icon.applicationBundleID()), name = String(icon.displayName());
    after(0.4, () => safely("showing the containers", () => { over = false; choose(bundle, name); }));
    return false;
  });

  // ---- what is where, written to the log at each start (read only) ----
  const MOST = 2500;
  // How much is in a folder, and its settings files: those say most about whose data it is.
  function describe(title, path) {
    if (!files().fileExistsAtPath_(path)) return title + ": not there";
    const all = (files().subpathsAtPath_(path) || []).map(String);
    let size = 0;
    const notes = [];
    for (const name of all.slice(0, MOST)) {
      const info = files().attributesOfItemAtPath_error_(path + "/" + name, null);
      if (!info || String(info.NSFileType) !== "NSFileTypeRegular") continue;
      size += Number(info.NSFileSize);
      if (/Preferences\/.*\.plist$|Cookies\/|\.sqlite$/.test(name)) {
        notes.push("  " + name + " " + info.NSFileSize + " bytes, changed " + String(info.NSFileModificationDate));
      }
    }
    return title + ": " + all.length + " item(s), " + Math.round(size / 1024) + " KB" + (all.length > MOST ? " (first " + MOST + " measured)" : "") +
      (notes.length ? "\n" + notes.slice(0, 25).join("\n") : "");
  }

  function inventory(bundle) {
    const app = cls("SBApplicationController").sharedInstance().applicationWithBundleIdentifier_(bundle);
    const url = app && app.info().dataContainerURL();
    if (!url) { log("INV " + bundle + ": no data folder"); return; }
    const data = String(url.path()), root = data + "/" + ROOT;
    log("INV " + bundle + " state " + JSON.stringify(read(STATE)[bundle] || null) + " containers " + JSON.stringify(read(STORE)[bundle] || []));
    log("INV " + bundle + " data folder " + data + "\nholds: " + inside(data).join(", ") + "\nstored: " + inside(root).join(", "));
    for (const part of PARTS) log("INV " + bundle + " " + describe("in use " + part, data + "/" + part));
    for (const id of inside(root)) {
      if (id === "set-aside") {
        for (const when of inside(root + "/set-aside")) log("INV " + bundle + " " + describe("set-aside " + when, root + "/set-aside/" + when));
      } else log("INV " + bundle + " " + describe("stored " + id, root + "/" + id));
    }
  }

  after(3, () => {
  const bundles = [...new Set([...Object.keys(read(STORE)), ...Object.keys(read(STATE))])];
  for (const bundle of bundles) {
    try { inventory(bundle); } catch (e) { log("INV " + bundle + " failed: " + String(e)); }
  }
  log("INV done, " + bundles.length + " app(s)");
  });
})();
