// test - press the power button 5 times for a little animation.
//
// Two ways of counting, each on its own, so that one of them works on any iOS:
//   the button itself (methods of SpringBoard's lock button), and the screen going off / on.

const PRESSES = 5, WINDOW = 3000;        // 5 presses within 3 seconds
let on = true, busy = false, shown = null;
let button = [], screen = [];

onSwitch(state => {
  on = state;
  button = [];
  screen = [];
});

function count(list, gap) {
  const now = Date.now();
  if (list.length && now - list[list.length - 1] < gap) return list;   // the same press, reported twice
  return [...list.filter(t => now - t < WINDOW), now];
}

function fire(how) {
  button = [];
  screen = [];
  if (busy) return;
  busy = true;
  log("5 presses (" + how + ")");
  after(0.5, () => {
    try { wake(); } catch (e) { log("could not wake the screen: " + String(e)); }
    after(0.4, () => {
      try { animate(); } catch (e) { log("animation failed: " + String(e)); busy = false; }
    });
  });
}

// ---- counting ----
function pressed() {
  if (!on || busy) return;
  button = count(button, 80);
  if (button.length >= PRESSES) fire("button");
}

let hooked = 0;
for (const [name, selector] of [
  ["SBLockHardwareButton", "initialButtonDown:"],
  ["SBLockHardwareButtonActions", "performInitialButtonDownActions"],
]) {
  const ok = hook(name, selector, (self, orig) => {
    const result = orig();
    pressed();
    return result;
  });
  if (ok) hooked++;
}
log("button methods hooked: " + hooked);

if (typeof onPost === "function") {
  onPost("com.apple.springboard.hasBlankedScreen", () => {
    if (!on || busy) return;
    screen = count(screen, 80);
    if (screen.length >= PRESSES) fire("screen");
  });
}

// ---- the animation ----
function wake() {
  const backlight = cls("SBBacklightController");
  if (backlight) backlight.sharedInstance().turnOnScreenFullyWithBacklightSource_(1);
}

function keyframes(layer, path, values, times, seconds) {
  const a = cls("CAKeyframeAnimation").animationWithKeyPath_(path);
  a.setValues_(values);
  a.setKeyTimes_(times);
  a.setDuration_(seconds);
  layer.addAnimation_forKey_(a, path);
}

function animate() {
  const list = views("SBIconListView")[0];
  if (!list) throw new Error("no window to draw in");
  const bounds = cls("UIScreen").mainScreen().bounds();
  const width = bounds[2], height = bounds[3];
  const View = cls("UIView"), Color = cls("UIColor");

  const window = cls("UIWindow").alloc().initWithWindowScene_(list.window().windowScene());
  window.setFrame_(bounds);
  window.setWindowLevel_(100000);                    // above the lock screen
  window.setUserInteractionEnabled_(false);          // touches go through
  window.setRootViewController_(cls("UIViewController").alloc().init());
  window.setHidden_(false);
  shown = window;
  const root = window.rootViewController().view();

  // confetti flying out of the middle
  const colors = [Color.systemPinkColor(), Color.systemYellowColor(), Color.systemTealColor(), Color.systemPurpleColor()];
  for (let i = 0; i < 16; i++) {
    const dot = View.alloc().initWithFrame_([width / 2 - 7, height / 2 - 7, 14, 14]);
    dot.setBackgroundColor_(colors[i % colors.length]);
    dot.layer().setCornerRadius_(7);
    dot.setAlpha_(0);
    root.addSubview_(dot);
    const angle = i / 16 * Math.PI * 2, far = i % 2 ? 150 : 190;
    const x = Math.cos(angle) * far, y = Math.sin(angle) * far;
    keyframes(dot.layer(), "transform.translation.x", [0, x, x * 1.15], [0, 0.6, 1], 1.4);
    keyframes(dot.layer(), "transform.translation.y", [0, y, y + 60], [0, 0.6, 1], 1.4);
    keyframes(dot.layer(), "opacity", [1, 1, 0], [0, 0.6, 1], 1.4);
  }

  // the card that pops in, wiggles and fades
  const card = cls("UILabel").alloc().initWithFrame_([width / 2 - 100, height / 2 - 55, 200, 110]);
  card.setText_("test 🎉");
  card.setFont_(cls("UIFont").boldSystemFontOfSize_(44));
  card.setTextAlignment_(1);
  card.setTextColor_(Color.whiteColor());
  card.setBackgroundColor_(Color.systemIndigoColor());
  card.layer().setCornerRadius_(28);
  card.setClipsToBounds_(true);
  card.setAlpha_(0);
  root.addSubview_(card);
  keyframes(card.layer(), "transform.scale", [0.1, 1.25, 0.92, 1, 1, 0.6], [0, 0.18, 0.28, 0.38, 0.85, 1], 2.4);
  keyframes(card.layer(), "transform.rotation.z", [0, -0.14, 0.14, -0.08, 0.08, 0, 0], [0, 0.2, 0.3, 0.4, 0.5, 0.6, 1], 2.4);
  keyframes(card.layer(), "opacity", [0, 1, 1, 0], [0, 0.1, 0.85, 1], 2.4);

  after(2.5, () => {
    window.setHidden_(true);
    shown = null;
    busy = false;
  });
}
