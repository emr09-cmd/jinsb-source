// Containers - an unofficial take on per-app data containers, not Crane and not made by its developer.
//
// A container is a folder inside the app's own data. Picking one restarts the app with that folder as its home.
// The ordinary icon tap is not touched, so that is always "Default". Keychain items (many logins) are NOT separated.

const ITEM = "com.emr09.containers.menu", STORE = "emr09.containers", FOLDER = "emr09-containers";

const defaults = () => cls("NSUserDefaults").standardUserDefaults();
const files = () => cls("NSFileManager").defaultManager();
const all = () => defaults().objectForKey_(STORE) || {};
const listFor = bundle => all()[bundle] || [];                // [{ id, name }]
function save(bundle, list) {
  const next = all();
  next[bundle] = list;
  defaults().setObject_forKey_(next, STORE);
}

// ---- boxes ----
function present(alert) {
  const list = views("SBIconListView")[0];
  if (list) list.window().rootViewController().presentViewController_animated_completion_(alert, true, null);
}
const box = (title, message, style) => cls("UIAlertController").alertControllerWithTitle_message_preferredStyle_(title, message, style);
function button(alert, title, style, run) {
  const handler = run ? callback(() => after(0.3, () => safely(title, run))) : null;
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

// ---- where a container is ----
function home(bundle, id) {
  const app = cls("SBApplicationController").sharedInstance().applicationWithBundleIdentifier_(bundle);
  const url = app && app.info().dataContainerURL();
  if (!url) throw new Error("no data folder for " + bundle);
  return String(url.path()) + "/Library/" + FOLDER + "/" + id;
}
const count = path => (files().subpathsAtPath_(path) || []).length;

// ---- opening ----
function launch(bundle, container) {
  let environment = null, path = null, before = 0;
  if (container) {
    path = home(bundle, container.id);
    for (const part of ["/Documents", "/Library/Preferences", "/Library/Caches", "/tmp"]) {
      files().createDirectoryAtPath_withIntermediateDirectories_attributes_error_(path + part, true, null, null);
    }
    if (!files().fileExistsAtPath_(path + "/tmp")) throw new Error("could not create the container folder");
    before = count(path);
    environment = { HOME: path, CFFIXED_USER_HOME: path, TMPDIR: path + "/tmp/" };
  }
  const service = cls("FBSSystemService").sharedService();
  service.terminateApplication_forReason_andReport_withDescription_(bundle, 1, false, "Containers");
  after(1, () => safely("opening the app", () => {
    const options = environment ? { __DebugOptions: { __Environment: environment } } : {};
    service.openApplication_options_withResult_(bundle, cls("FBSOpenApplicationOptions").optionsWithDictionary_(options), null);
    log("asked to open " + bundle + " in " + (container ? container.name : "Default"));
    if (container) after(8, () => safely("checking the container", () => {
      const written = count(path) - before;
      log(written > 0 ? "WORKS: the app wrote " + written + " item(s) into the container"
        : before > 5 ? "nothing new in the container this time"
        : "DID NOT WORK: the app wrote nothing into the container, so it is using Default");
    }));
  }));
}

// ---- the lists ----
function create(bundle, appName) {
  const alert = box("New Container", "A name for it:", 1);
  alert.addTextFieldWithConfigurationHandler_(null);
  button(alert, "Create and Open", 0, () => {
    const name = String(alert.textFields()[0].text() || "").trim() || "Container " + (listFor(bundle).length + 1);
    const container = { id: "c" + Date.now(), name };
    save(bundle, [...listFor(bundle), container]);
    launch(bundle, container);
  });
  button(alert, "Cancel", 1);
  present(alert);
}

function erase(bundle, appName) {
  const alert = box("Delete a Container", "Its data for " + appName + " is erased for good.", 0);
  for (const container of listFor(bundle)) {
    button(alert, "Delete " + container.name, 2, () => {
      cls("FBSSystemService").sharedService().terminateApplication_forReason_andReport_withDescription_(bundle, 1, false, "Containers");
      files().removeItemAtPath_error_(home(bundle, container.id), null);
      save(bundle, listFor(bundle).filter(c => c.id !== container.id));
    });
  }
  button(alert, "Cancel", 1);
  present(alert);
}

function choose(bundle, appName) {
  const alert = box(appName + " Containers", "Unofficial custom version. Logins kept in the keychain are shared.", 0);
  button(alert, "Default", 0, () => launch(bundle, null));
  for (const container of listFor(bundle)) button(alert, container.name, 0, () => launch(bundle, container));
  button(alert, "New Container…", 0, () => create(bundle, appName));
  if (listFor(bundle).length) button(alert, "Delete a Container…", 2, () => erase(bundle, appName));
  button(alert, "Cancel", 1);
  present(alert);
}

// ---- the long press menu of apps ----
const MENU = "SBHIconViewApplicationShortcutsContextMenuProvider";
hook(MENU, "effectiveApplicationShortcutItemsForIconView:", (self, orig, view) => {
  const items = orig() || [], icon = view.icon();
  if (!icon || !icon.isApplicationIcon()) return;
  const entry = cls("SBSApplicationShortcutItem").alloc().init();
  entry.setType_(ITEM);
  entry.setLocalizedTitle_("Containers");
  entry.setIcon_(cls("SBSApplicationShortcutSystemPrivateIcon").alloc().initWithSystemImageName_("square.stack"));
  return [...items, entry];
});
hook(MENU, "shouldActivateApplicationShortcutItem:atIndex:forIconView:", (self, orig, item, index, view) => {
  if (String(item.type()) !== ITEM) return orig();
  const icon = view.icon(), bundle = String(icon.applicationBundleID()), name = String(icon.displayName());
  after(0.4, () => safely("showing the containers", () => choose(bundle, name)));
  return false;
});

if (typeof callback !== "function") log('turn on "Stay without jinsb" in the settings: Containers needs it');
