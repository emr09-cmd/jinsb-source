// Test App - a "Test" icon on the home screen that opens a Hello World screen.
//
// The icon is a view this script draws, not an installed app: nothing is written to the device. Switching the
// tweak off (or removing it) takes the view away, and after a respring or restart it is simply not there.

let on = true, tile = null, screen = null;

const color = name => cls("UIColor")[name]();
const font = (size, bold) => cls("UIFont")[bold ? "boldSystemFontOfSize_" : "systemFontOfSize_"](size);

function text(frame, string, size, bold, tint) {
  const label = cls("UILabel").alloc().initWithFrame_(frame);
  label.setText_(string);
  label.setFont_(font(size, bold));
  label.setTextColor_(tint);
  label.setTextAlignment_(1);                                 // centred
  return label;
}

// ---- the screen the icon opens ----
function close() {
  if (screen) screen.removeFromSuperview();
  screen = null;
}

function open() {
  if (!on || screen || !tile) return;
  const window = tile.window();
  if (!window) return;
  const [, , w, h] = window.bounds();
  screen = cls("UIView").alloc().initWithFrame_([0, 0, w, h]);
  screen.setBackgroundColor_(color("systemBackgroundColor"));
  screen.setAutoresizingMask_(18);                            // follows the window's size
  screen.addSubview_(text([0, h / 2 - 30, w, 60], "Hello World", 34, true, color("labelColor")));
  const button = cls("UIButton").buttonWithType_(1);
  button.setFrame_([w / 2 - 60, h - 120, 120, 44]);
  button.setTitle_forState_("Close", 0);
  button.addTarget_action_forControlEvents_(tile, "jt_close:", 64);     // touch up inside
  screen.addSubview_(button);
  window.addSubview_(screen);
}

// A class of our own, so that iOS has somebody to tell about taps. Only where the script lives in SpringBoard.
const Tile = typeof newClass === "function" ? newClass("JinsbTestAppTile", "UIView", {
  "jt_open:": ["v24@0:8@16", () => open()],
  "jt_close:": ["v24@0:8@16", () => close()],
}) : null;

// ---- where the icon goes ----
const overlap = (a, b) => a[0] < b[0] + b[2] - 1 && b[0] < a[0] + a[2] - 1 && a[1] < b[1] + b[3] - 1 && b[1] < a[1] + a[3] - 1;

// The home screen pages that are there now, from left to right.
function pages() {
  return views("SBIconListView")
    .filter(list => String(list.iconLocation()).startsWith("SBIconLocationRoot"))
    .sort((a, b) => a.frame()[0] - b.frame()[0]);
}

// What else is on a page: icons, folders, widgets.
function others(list) {
  return list.subviews()
    .filter(v => !v.isHidden() && !(tile && String(v.description()) === String(tile.description())))
    .map(v => v.frame())
    .filter(f => f[2] > 20 && f[3] > 20);
}

// The icon size used on this page: that of its smallest icon (widgets are bigger).
function iconSize(taken) {
  const widths = taken.filter(f => Math.abs(f[2] - f[3]) < 8 && f[2] < 120).map(f => f[2]);
  return widths.length ? Math.min(...widths) : 60;
}

// The first free place of the page's grid, or null if the page is full.
function freeSlot(list) {
  const taken = others(list), size = iconSize(taken), [, , w, h] = list.bounds();
  const count = Number(list.maximumIconCount());
  for (let i = 0; i < count; i++) {
    const [x, y] = list.originForIconAtIndex_(i), frame = [x, y, size, size];
    const inside = x >= 0 && y >= 0 && x + size <= w && y + size <= h;
    if (inside && !taken.some(other => overlap(frame, other))) return frame;
  }
  return null;
}

function makeTile(size) {
  const view = Tile.alloc().initWithFrame_([0, 0, size, size]);

  const face = text([0, 0, size, size], "T", size * 0.55, true, color("whiteColor"));
  face.setBackgroundColor_(color("systemBlueColor"));
  face.layer().setCornerRadius_(size * 0.225);
  face.setClipsToBounds_(true);
  view.addSubview_(face);

  view.addSubview_(text([-10, size + 5, size + 20, 16], "Test", 12, false, color("whiteColor")));
  view.addGestureRecognizer_(cls("UITapGestureRecognizer").alloc().initWithTarget_action_(view, "jt_open:"));
  return view;
}

function remove() {
  close();
  if (tile) tile.removeFromSuperview();
  tile = null;
}

// Writes to jinsb's log, once until something else happens.
let said = "";
function report(message) {
  if (message !== said) log(message);
  said = message;
}

// Whether the page is the one on screen (or was, before an app came up).
function onScreen(list) {
  const window = list.window();
  if (!window) return false;
  const [x, , w] = list.convertRect_toView_(list.bounds(), window), middle = x + w / 2;
  return middle > 0 && middle < window.bounds()[2];
}

function show(parent, frame) {
  if (tile && tile.frame()[2] !== frame[2]) remove();         // another icon size (another display)
  if (!tile) tile = makeTile(frame[2]);
  tile.setFrame_(frame);
  parent.addSubview_(tile);
}

// Puts the icon in a free place of the page on screen. If that page is full, it floats above the dock instead.
function place() {
  if (!on || !Tile) return;
  const all = pages(), list = all.find(onScreen) || all[0];
  if (!list) {
    const seen = [...new Set(views("SBIconListView").map(v => String(v.iconLocation())))];
    report("no home screen page found; icon lists seen: " + (seen.join(", ") || "none"));
    return;
  }
  const parent = tile && tile.superview();
  if (parent && tile.window() && !tile.window().isEqual_(parent)) {     // it has its place on a page
    const frame = tile.frame();
    if (!others(parent).some(other => overlap(frame, other))) return;
  }
  const frame = freeSlot(list);
  if (frame) {
    show(list, frame);
    report("icon placed on page " + (all.indexOf(list) + 1) + " of " + all.length + " at " + Math.round(frame[0]) + ", " + Math.round(frame[1]));
    return;
  }
  const window = list.window(), [, , w, h] = window.bounds(), size = iconSize(others(list));
  show(window, [w - size - 20, h - size - 150, size, size]);
  report("this page is full (" + Number(list.maximumIconCount()) + " places): the icon floats above the dock");
}

function safely() {
  try { place(); } catch (e) { report("could not place the icon: " + String(e)); }
}

if (!Tile) {
  log('turn on "Stay without jinsb" in the settings: the Test icon needs it');
} else {
  safely();
  every(3, safely);
  onSwitch(state => {
    on = state;
    if (on) safely();
    else remove();
  });
}
