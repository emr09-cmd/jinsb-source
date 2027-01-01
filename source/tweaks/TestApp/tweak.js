// Test App - adds a "Test" icon to SpringBoard's own icon list. It opens a Hello World screen.
//
// The icon is made in memory: a web clip that is never written to disk, handed to SpringBoard's icon model, which
// places it like any other icon (on a new page if the others are full). Switching the tweak off removes it, and
// after a respring or restart there is nothing left to load it from.

const IDENTIFIER = "JinsbTestApp";
const ICON = "iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAIAAACyr5FlAAABpUlEQVR42u3bUREAAAREQbmVp4ACWPMSmP29iCxpzgsEh+AQHIJDcAgOwSE4BIfgkOAQHIJDcAgOwSE4BIfgEBwSHIJDcAgOwSE4BIfgEByCQ4JDcAgOwSE4BIfgEByCQ3AIDgkOwaGjON4eHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxynzJkmwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwCE4BIfgEBwSHIJDcAgOwSE4BIfgEByCQ4JDcAgOwSE4BIfgEByCQ3BIcAgOwSE4BIfgEByCQ3AIDsEhwSE4BIfgEByCQ3BofQ2/vJoSqem0aAAAAABJRU5ErkJggg==";

let on = true, icon = null, screen = null, failed = false, step = "", hidden = false;

const controller = () => cls("SBIconController").sharedInstance();
const model = () => controller().iconModel();
const manager = () => controller().iconManager();

// ---- the screen the icon opens ----
function close() {
  if (screen) screen.removeFromSuperview();
  screen = null;
}

function open() {
  const list = views("SBIconListView")[0];
  if (screen || !Handler || !list) return;
  const window = list.window(), [, , w, h] = window.bounds();
  screen = cls("UIView").alloc().initWithFrame_([0, 0, w, h]);
  screen.setBackgroundColor_(cls("UIColor").systemBackgroundColor());
  screen.setAutoresizingMask_(18);                            // follows the window's size

  const label = cls("UILabel").alloc().initWithFrame_([0, h / 2 - 30, w, 60]);
  label.setText_("Hello World");
  label.setFont_(cls("UIFont").boldSystemFontOfSize_(34));
  label.setTextAlignment_(1);
  screen.addSubview_(label);

  const button = cls("UIButton").buttonWithType_(1);
  button.setFrame_([w / 2 - 60, h - 120, 120, 44]);
  button.setTitle_forState_("Close", 0);
  button.addTarget_action_forControlEvents_(Handler, "jt_close:", 64);
  screen.addSubview_(button);
  window.addSubview_(screen);
}

const Handler = typeof newClass === "function"
  ? newClass("JinsbTestAppHandler", "UIView", { "jt_close:": ["v24@0:8@16", () => close()] }).alloc().init()
  : null;

// ---- the icon ----
function makeClip() {
  step = "making the web clip";
  const clip = cls("UIWebClip").alloc().init();
  clip.setIdentifier_(IDENTIFIER);
  clip.setTitle_("Test");
  clip.setPageURL_(cls("NSURL").URLWithString_("https://emr09-cmd.github.io/jinsb-source/"));
  step = "setting the picture";
  const data = cls("NSData").alloc().initWithBase64EncodedString_options_(ICON, 0);
  clip.setIconImage_isPrecomposed_(cls("UIImage").imageWithData_(data), false);
  return clip;
}

const ours = other => !!icon && !!other && !!other.isEqual_(icon);

function add() {
  if (!on || hidden || failed || !Handler) return;
  try {
    step = "looking for the icon";
    if (icon && model().containsIcon_(icon)) return;
    const clip = makeClip();
    step = "adding it to the icon model";
    icon = model().addBookmarkIconForWebClip_(clip);
    if (!icon) throw new Error("no icon came back");
    step = "placing it on the home screen";
    manager().addNewIconToDesignatedLocation_options_(icon, 0);
    log("Test icon added to the home screen");
  } catch (e) {
    failed = true;                                            // no second try until the tweak is switched again
    log("failed while " + step + ": " + String(e));
  }
}

function remove() {
  close();
  if (!icon) return;
  try {
    model().removeIcon_(icon);
    log("Test icon removed");
  } catch (e) {
    log("could not remove the icon (a respring does): " + String(e));
  }
  icon = null;
}

// ---- long press: like an app that cannot be deleted ----
let removeType = "com.emr09.testapp.remove";              // replaced by the type of iOS's own delete item

function hide() {
  hidden = true;
  remove();
}

function askToRemove() {
  const list = views("SBIconListView")[0];
  if (!list) return;
  const Alert = cls("UIAlertController"), Action = cls("UIAlertAction");
  const alert = Alert.alertControllerWithTitle_message_preferredStyle_('Remove "Test"?', "Removing from Home Screen hides the app. This app cannot be deleted.", 1);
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
  if (!ours(view.icon())) return;
  const isDelete = item => /bookmark|delete|remove/i.test(String(item.type()) + " " + String(item.localizedTitle()));
  // iOS's own delete item is kept and renamed: its symbol and its red come with it.
  let entry = items.find(isDelete);
  if (entry) {
    removeType = String(entry.type());
  } else {
    entry = cls("SBSApplicationShortcutItem").alloc().init();
    entry.setType_(removeType);
  }
  entry.setLocalizedTitle_("Remove App");
  try {                                                       // the symbol of the original: a minus in a circle
    entry.setIcon_(cls("SBSApplicationShortcutSystemPrivateIcon").alloc().initWithSystemImageName_("minus.circle"));
  } catch (e) {
    log("no symbol for Remove App: " + String(e));
  }
  return [entry, ...items.filter(item => !isDelete(item))];      // first, as on any app
});
hook(MENU, "shouldActivateApplicationShortcutItem:atIndex:forIconView:", (self, orig, item, index, view) => {
  // other bookmarks use the same type: only Test's is taken over
  if (!ours(view.icon()) || String(item.type()) !== removeType) return orig();
  after(0.4, askToRemove);                                    // once the menu has closed
  return false;
});

// For the "-" button of the wiggling home screen: which methods it goes through on this iOS.
for (const name of ["SBIconView", "SBHIconManager", "SBIconController", "SBIcon", "SBBookmarkIcon"]) {
  try {
    const found = cls(name) && String(cls(name)._shortMethodDescription()).split("\n")
      .map(line => line.trim().replace(/\s*\(0x[0-9a-f]+\)\s*$/i, ""))
      .filter(line => /^[-+] /.test(line) && /uninstall|delet|closebox|removal/i.test(line));
    if (found) log("PROBE2 " + name + "\n" + found.slice(0, 40).join("\n"));
  } catch (e) {
    log("PROBE2 " + name + " failed: " + String(e));
  }
}

// ---- taps ----
const tapped = hook("SBHIconManager", "launchFromIconView:withActions:modifierFlags:", (self, orig, view) => {
  if (ours(view.icon())) open();
  else orig();
});
const launched = hook("SBHIconManager", "iconModel:launchIcon:fromLocation:context:", (self, orig, m, other) => {
  if (ours(other)) open();
  else orig();
});

if (!Handler) {
  log('turn on "Stay without jinsb" in the settings: the Test icon needs it');
} else if (!tapped && !launched) {
  log("no way to catch a tap on this version of iOS: no icon added");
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
