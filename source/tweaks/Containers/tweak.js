// Containers 0.5 - switching is OFF. This version only reads: it writes to jinsb's log what is in each app's data
// folders, so that data which went missing after a switch can be found. Nothing is moved, changed or deleted.

const STORE = "emr09.containers", STATE = "emr09.containers.state", ROOT = ".emr09-containers";
const PARTS = ["Documents", "Library", "tmp"], MOST = 2500;

const read = key => cls("NSUserDefaults").standardUserDefaults().objectForKey_(key) || {};
const files = () => cls("NSFileManager").defaultManager();
const inside = path => (files().contentsOfDirectoryAtPath_error_(path, null) || []).map(String);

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

const bundles = [...new Set([...Object.keys(read(STORE)), ...Object.keys(read(STATE))])];
for (const bundle of bundles) {
  try { inventory(bundle); } catch (e) { log("INV " + bundle + " failed: " + String(e)); }
}
log("INV done, " + bundles.length + " app(s)");
