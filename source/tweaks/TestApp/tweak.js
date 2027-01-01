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

// For the Containers tweak: which methods decide how an app is launched and where its data is. Read only.
for (const name of ["FBProcessExecutionContext", "FBMutableProcessExecutionContext", "FBProcessManager", "FBApplicationProcess",
  "FBSApplicationInfo", "FBApplicationInfo", "SBApplicationInfo", "SBApplication", "SBMainWorkspace", "RBSLaunchContext", "RBSLaunchRequest"]) {
  try {
    const found = cls(name);
    if (!found) { log("PROBE3 " + name + ": no such class"); continue; }
    const lines = String(found._shortMethodDescription()).split("\n")
      .map(line => line.trim().replace(/\s*\(0x[0-9a-f]+\)\s*$/i, ""))
      .filter(line => /^[-+] /.test(line) && /environment|launch|container|executioncontext|sandbox/i.test(line));
    for (let i = 0; i < lines.length; i += 20) log("PROBE3 " + name + "\n" + lines.slice(i, i + 20).join("\n"));
  } catch (e) {
    log("PROBE3 " + name + " failed: " + String(e));
  }
}
log("PROBE3 done");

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
