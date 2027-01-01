// Test App, step 1: a probe. It only reads: it writes to jinsb's log how this version of iOS makes and opens
// home screen icons, which is needed to add a "Test" icon that lives in SpringBoard's memory alone.

const names = ["SBIcon", "SBLeafIcon", "SBBookmarkIcon", "UIWebClip", "SBHIconModel", "SBIconModel",
  "SBFolder", "SBRootFolder", "SBHIconManager", "SBIconController"];
const wanted = /icon|datasource|launch|webclip|displayname|image|leaf/i;

for (const name of names) {
  try {
    const found = cls(name);
    if (!found) { log("PROBE " + name + ": no such class"); continue; }
    const lines = String(found._shortMethodDescription()).split("\n")
      .filter(line => /^\s*(in |[-+] )/.test(line) && (/^\s*in /.test(line) || wanted.test(line)))
      .map(line => line.trim().replace(/\s*\(0x[0-9a-f]+\)\s*$/i, ""));
    for (let i = 0; i < lines.length; i += 20) log("PROBE " + name + "\n" + lines.slice(i, i + 20).join("\n"));
  } catch (e) {
    log("PROBE " + name + " failed: " + String(e));
  }
}
log("PROBE done");
