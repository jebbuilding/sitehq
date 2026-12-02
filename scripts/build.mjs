// Builds dist/index.html = src/shell.html with src/styles/ inlined + <script> + the app assembled from src/app/ + </script> (see bundle.mjs)
// This is exactly the file published to the claude.ai artifact (the platform wraps it in its own <html> skeleton).
import fs from "node:fs";
import path from "node:path";
// Also builds dist/web/index.html: the same app as a complete page for our own hosting, with the platform adapter
// (src/platform/aws-adapter.js) ahead of it. dist/index.html is not affected by the adapter in any way.
import { bundleApp, pageFragment, root, webPage } from "./bundle.mjs";
import { writeEstimatorSrc } from "./estimator-src.mjs";

writeEstimatorSrc(); // src/app/sales/estimator-src.js from src/estimator/estimator.html
let out, web;
try {
  const app = bundleApp();
  /* a "</script" anywhere in the app would end its <script> early and the page would not start */
  const cut = app.search(/<\/script/i);
  if (cut >= 0) throw new Error("The app's code contains \"</script\" (write it as \"<\" + \"/script>\"): " + JSON.stringify(app.slice(Math.max(0, cut - 80), cut + 20)));
  out = pageFragment(app); web = webPage(app);
} catch (e) { console.error(e.message); process.exit(1); }
fs.mkdirSync(path.join(root, "dist/web"), { recursive: true });
fs.writeFileSync(path.join(root, "dist/index.html"), out);
fs.copyFileSync(path.join(root, "dist/index.html"), path.join(root, "tests/timesheets.html")); // the test harness loads ./timesheets.html
fs.writeFileSync(path.join(root, "dist/web/index.html"), web);
const mb = (s) => (s.length / 1024 / 1024).toFixed(2);
console.log(`dist/index.html ${mb(out)} MB`);
console.log(`dist/web/index.html ${mb(web)} MB`);
