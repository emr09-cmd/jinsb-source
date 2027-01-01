// Lens - press the power button 4 times: the screen freezes, draw a circle around something, and Google Lens opens
// with that piece of the picture. X closes it. Only the circled part leaves the phone.

const PRESSES = 4;                         // volume presses, either button, in any order
const PAUSE = 2500;                        // the count starts over only after this long without a press
const CANVAS = 1, CLOSE = 2;               // tags of our two kinds of view

let on = true, run = 0;
let presses = [];
let shot = null;                           // { data: JPEG of the screen, at: when }
let ui = null;                             // { window, root, points, path, line, hint }

const C = (...args) => __jinsb.tools.C(...args);      // C functions of iOS
const size = () => { const b = cls("UIScreen").mainScreen().bounds(); return [b[2], b[3]]; };

// ---- the picture ----
let space = 0, context = null;
function jpeg(image) {
  space = space || Number(C("CGColorSpaceCreateDeviceRGB"));
  context = context || cls("CIContext").context();
  const data = context.JPEGRepresentationOfImage_colorSpace_options_(image, space, {});
  if (!data) throw new Error("could not make a JPEG");
  return data;
}

function capture() {
  const surface = cls("UIWindow").createScreenIOSurface();
  if (!surface) throw new Error("no picture of the screen");
  try {
    return { data: jpeg(cls("CIImage").imageWithIOSurface_(surface)), at: Date.now() };
  } finally {
    C("CFRelease", BigInt(surface));       // the caller owns it: a whole screen of memory
  }
}

// ---- the views ----
const Panel = typeof newClass === "function" && newClass("JinsbLensPanel", "UIView", {
  "touchesBegan:withEvent:": ["v32@0:8@16@24", (self, orig, touches) => {
    if (self.tag() === CANVAS) safely("drawing", () => begin(point(touches, self)));
  }],
  "touchesMoved:withEvent:": ["v32@0:8@16@24", (self, orig, touches) => {
    if (self.tag() === CANVAS) safely("drawing", () => move(point(touches, self)));
  }],
  "touchesEnded:withEvent:": ["v32@0:8@16@24", (self, orig) => {
    if (self.tag() === CLOSE) after(0.05, close);
    else if (self.tag() === CANVAS) safely("searching", search);
  }],
});

const point = (touches, view) => touches.anyObject().locationInView_(view);

function safely(what, fn) {
  try { fn(); } catch (e) {
    log(what + " failed: " + String(e));
    close();
    try { notice("Lens: " + what + " failed\n" + String(e).slice(0, 120)); } catch (x) { log("no notice: " + String(x)); }
  }
}

function notice(text) {
  const list = views("SBIconListView")[0];
  if (!list) return;
  const [width] = size();
  const window = cls("UIWindow").alloc().initWithWindowScene_(list.window().windowScene());
  window.setFrame_([20, 60, width - 40, 90]);
  window.setWindowLevel_(100001);
  window.setUserInteractionEnabled_(false);
  const message = label(text, [0, 0, width - 40, 90], 15);
  message.setNumberOfLines_(0);
  message.layer().setCornerRadius_(18);
  window.addSubview_(message);
  window.setHidden_(false);
  after(4, () => window.setHidden_(true));
}

function label(text, frame, fontSize) {
  const l = cls("UILabel").alloc().initWithFrame_(frame);
  l.setText_(text);
  l.setTextAlignment_(1);
  l.setFont_(cls("UIFont").boldSystemFontOfSize_(fontSize));
  l.setTextColor_(cls("UIColor").whiteColor());
  l.setBackgroundColor_(cls("UIColor").blackColor().colorWithAlphaComponent_(0.65));
  l.layer().setCornerRadius_(frame[3] / 2);
  l.setClipsToBounds_(true);
  return l;
}

function addCloseButton() {
  const [width] = size();
  const x = Panel.alloc().initWithFrame_([width - 60, 52, 44, 44]);
  x.setTag_(CLOSE);
  const mark = label("✕", [0, 0, 44, 44], 22);
  mark.setUserInteractionEnabled_(false);
  x.addSubview_(mark);
  ui.root.addSubview_(x);
}

function open() {
  const list = views("SBIconListView")[0];
  if (!list) throw new Error("no window to draw in");
  const picture = shot && Date.now() - shot.at < 20000 ? shot : capture();
  shot = null;
  close();
  const [width, height] = size(), full = [0, 0, width, height];

  const window = cls("UIWindow").alloc().initWithWindowScene_(list.window().windowScene());
  window.setFrame_(full);
  window.setWindowLevel_(100000);          // above apps and the lock screen
  window.setRootViewController_(cls("UIViewController").alloc().init());
  const root = window.rootViewController().view();
  ui = { window, root, data: picture.data, points: [], path: null, line: null };

  const frozen = cls("UIImageView").alloc().initWithFrame_(full);
  frozen.setImage_(cls("UIImage").imageWithData_(picture.data));
  root.addSubview_(frozen);

  const canvas = Panel.alloc().initWithFrame_(full);
  canvas.setTag_(CANVAS);
  canvas.setBackgroundColor_(cls("UIColor").blackColor().colorWithAlphaComponent_(0.15));
  root.addSubview_(canvas);

  const line = cls("CAShapeLayer").layer();
  line.setStrokeColor_(cls("UIColor").whiteColor().CGColor());
  line.setFillColor_(cls("UIColor").clearColor().CGColor());
  line.setLineWidth_(6);
  line.setLineCap_("round");
  line.setLineJoin_("round");
  canvas.layer().addSublayer_(line);
  ui.line = line;

  const hint = label("Circle something", [width / 2 - 95, 56, 190, 36], 16);
  hint.setUserInteractionEnabled_(false);
  root.addSubview_(hint);

  addCloseButton();
  window.setHidden_(false);
}

function close() {
  if (ui) ui.window.setHidden_(true);
  ui = null;
}

// ---- the circle ----
function begin(p) {
  if (!ui) return;
  ui.points = [p];
  ui.path = cls("UIBezierPath").bezierPath();
  ui.path.moveToPoint_(p);
}

function move(p) {
  if (!ui || !ui.path) return;
  ui.points.push(p);
  ui.path.addLineToPoint_(p);
  ui.line.setPath_(ui.path.CGPath());
}

function search() {
  if (!ui || ui.points.length < 3) return;
  const [width, height] = size(), pad = 8;
  const xs = ui.points.map(p => p[0]), ys = ui.points.map(p => p[1]);
  const left = Math.max(0, Math.min(...xs) - pad), top = Math.max(0, Math.min(...ys) - pad);
  const w = Math.min(width, Math.max(...xs) + pad) - left, h = Math.min(height, Math.max(...ys) + pad) - top;
  ui.points = [];
  ui.path = null;
  if (w < 40 || h < 40) return;            // a tap, not a circle

  const image = cls("CIImage").imageWithData_(ui.data);
  const extent = image.extent(), k = extent[2] / width;
  // Core Image counts from the bottom
  const piece = image.imageByCroppingToRect_([left * k, extent[3] - (top + h) * k, w * k, h * k]);
  showPage(String(jpeg(piece).base64EncodedStringWithOptions_(0)));
}

// The page puts the picture into a form and sends it to Google Lens, which answers with the results.
function showPage(base64) {
  const webKit = cls("NSBundle").bundleWithPath_("/System/Library/Frameworks/WebKit.framework");
  if (webKit) webKit.load();
  const [width, height] = size();
  const web = cls("WKWebView").alloc().initWithFrame_configuration_([0, 104, width, height - 104], cls("WKWebViewConfiguration").alloc().init());
  const html = `<!DOCTYPE html><meta name="viewport" content="width=device-width, initial-scale=1">
<body style="font:17px -apple-system;text-align:center;padding-top:40px">Searching with Google Lens…
<form method="POST" enctype="multipart/form-data" action="https://lens.google.com/v3/upload?ep=ccm&st=${Date.now()}">
<input type="file" name="encoded_image" hidden></form>
<script>
  const bytes = Uint8Array.from(atob("${base64}"), c => c.charCodeAt(0));
  const files = new DataTransfer();
  files.items.add(new File([bytes], "image.jpg", { type: "image/jpeg" }));
  document.querySelector("input").files = files.files;
  document.querySelector("form").submit();
</script>`;
  const back = cls("UIView").alloc().initWithFrame_([0, 0, width, height]);
  back.setBackgroundColor_(cls("UIColor").systemBackgroundColor());
  ui.root.addSubview_(back);
  ui.root.addSubview_(web);
  web.loadHTMLString_baseURL_(html, cls("NSURL").URLWithString_("https://www.google.com/"));
  const title = label("Google Lens", [width / 2 - 70, 56, 140, 36], 16);
  ui.root.addSubview_(title);
  addCloseButton();
}

// ---- counting the presses ----
// A press can be seen twice: by the button, and by the screen going off or on. Both go into one count, so a press
// that one of them misses is still counted by the other.
function reset() {
  presses = [];
}

function note() {
  const now = Date.now();
  if (presses.length && now - presses[presses.length - 1] > PAUSE) reset();
  if (presses.length && now - presses[presses.length - 1] < 120) return false;    // one press reported twice
  presses.push(now);
  log("volume press " + presses.length);
  return true;
}

function fire() {
  reset();
  log(PRESSES + " volume presses");
  const me = ++run;
  after(0.05, () => { if (me === run) safely("opening Lens", open); });
}

function pressed() {
  if (!on) return;
  if (!note()) return;
  // The screen is already on (volume buttons do not lock or wake it): capture right away, on the first press of a row.
  if (presses.length === 1 && !ui) {
    try { shot = capture(); } catch (e) { log("picture failed: " + String(e)); }
  }
  if (presses.length >= PRESSES) fire();
}

if (!Panel || typeof __jinsb === "undefined") {
  log('turn on "Stay without jinsb" in the settings: Lens needs it');
} else {
  // Which of these exist at all on this iOS (as a class), so the log says what is really there instead of guessing.
  for (const name of [
    "VolumeControl", "SBVolumeUpHardwareButton", "SBVolumeDownHardwareButton",
    "SBVolumeUpHardwareButtonActions", "SBVolumeDownHardwareButtonActions",
    "SBHardwareButton", "SBHardwareButtonSystem", "AVSystemController",
    "SBLockHardwareButton", "SBLockHardwareButtonActions",
  ]) {
    log("Lens probe: class " + name + " " + (cls(name) ? "exists" : "MISSING"));
  }

  let hooked = 0, tried = [];
  for (const [name, selector] of [
    ["VolumeControl", "increaseVolume"],
    ["VolumeControl", "decreaseVolume"],
    ["SBVolumeUpHardwareButton", "initialButtonDown:"],
    ["SBVolumeDownHardwareButton", "initialButtonDown:"],
    ["SBVolumeUpHardwareButtonActions", "performInitialButtonDownActions"],
    ["SBVolumeDownHardwareButtonActions", "performInitialButtonDownActions"],
    ["SBVolumeUpHardwareButtonActions", "performButtonDownActions"],
    ["SBVolumeDownHardwareButtonActions", "performButtonDownActions"],
    ["SBHardwareButton", "buttonDown:"],
    ["SBHardwareButton", "_buttonDown:"],
  ]) {
    const ok = hook(name, selector, (self, orig) => { pressed(); return orig(); });
    tried.push(name + " " + selector + ": " + (ok ? "hooked" : "failed"));
    if (ok) hooked++;
  }
  log("Lens: volume button methods hooked: " + hooked + "\n" + tried.join("\n"));
  if (!hooked) {
    try { notice("Lens: could not find a volume button method on this iOS.\nCheck the jinsb log for \"Lens probe\"."); } catch (e) { }
  }

  onSwitch(state => {
    on = state;
    run++;
    reset();
    shot = null;
    close();
  });
}
