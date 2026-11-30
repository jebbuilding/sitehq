// Inviting a trade to the app, end to end on the local backend: the owner fills in "Add a trade" and ticks
// "Invite them to the app"; the server makes the account, stores their profile and "sends" the welcome email
// (server/mail/outbox.mjs keeps it); the new person then signs in on the page as deployed (/app) with the
// emailed code and lands in the app as themselves, without being asked for their name or details again.
// Also: an existing "not on the app" record moves across; a taken address is refused in plain words.
// Run from tests/:  node backend-invite.mjs      (part of `npm run test:backend`)
//   SHOTS=1 also writes invite-*.png here (git-ignored).
import { chromium } from "playwright";
import { startLocalSite } from "../scripts/local.mjs";

const local = await startLocalSite();
const browser = await chromium.launch();
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? "✅" : "❌"} ${what}`); if (!ok) failed++; };
const shot = (page, name) => (process.env.SHOTS ? page.screenshot({ path: `invite-${name}.png`, fullPage: true }) : null);

async function open(path, viewport = { width: 820, height: 1180 }) {
  const ctx = await browser.newContext({ viewport });
  ctx.setDefaultTimeout(6000);
  await ctx.route(/^https?:\/\//, (r) => (r.request().url().startsWith(local.url + "/") ? r.fallback() : r.abort()));
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.goto(local.url + path);
  return page;
}
async function employeesTab(page) {
  await page.waitForSelector(".tab");
  await page.evaluate(() => { const t = document.querySelector('.tab[data-t="people"]'); if (t) t.click(); });
  if (!(await page.$("#pp-add"))) { // not on the tab bar: through the "More" list
    await page.locator('[data-t="people"], [data-k="people"]').first().click().catch(() => {});
  }
  await page.waitForSelector("#pp-add");
}
async function fillTrade(page, { name, email, mobile = "07700 900123" }) {
  await page.fill("#dt-fullName", name);
  await page.fill("#dt-email", email);
  await page.fill("#dt-mobile", mobile);
  await page.selectOption("#dt-role", "employee");
  await page.check("#dt-ok");
}
/** The first toast with words in it, waiting up to 8 s – an empty toast element can already be in the page. */
const toastText = (page) =>
  page.waitForFunction(() => [...document.querySelectorAll("#toast, .toast")].map((t) => t.textContent.trim()).find(Boolean), null, { timeout: 8000 })
    .then((h) => h.jsonValue(), () => "");
const sheets = async () => Object.fromEntries((await local.store.list("sheets")).map((d) => [d.id, d.data]));

try {
  const owner = await open("/owner");
  await employeesTab(owner);
  check((await owner.textContent("#pp-add")).trim() === "+ Add a trade", "the button says “+ Add a trade”");
  await owner.click("#pp-add");
  await owner.waitForSelector("#dt-inv");
  check(await owner.isChecked("#dt-inv"), "the form offers “Invite them to the app”, already ticked for someone new");
  await fillTrade(owner, { name: "Alex Newman", email: "Alex.Newman@Example.TEST" });
  await shot(owner, "form");
  await owner.click("#f-save");
  const t = await toastText(owner);
  check(/Invite emailed to alex\.newman@example\.test/.test(t), "James is told the invite was emailed: " + JSON.stringify(t));

  const mail = local.mail.find((m) => m.to === "alex.newman@example.test");
  check(!!mail, "a welcome email went to the address, in lower case");
  check(mail && /^Hi Alex,/.test(mail.text) && mail.text.includes(local.url + "/app") && /JEB Building Services/.test(mail.subject), "the email greets them, names the firm and has the sign-in link");
  const person = local.cognito.people["alex.newman@example.test"];
  check(person && person.groups.join() === "trade", "they have a sign-in account in the trade group");
  const prof = person && (await sheets())[person.sub];
  check(prof && prof.name === "Alex Newman" && prof.role === "employee" && prof.details.mobile === "07700 900123" && !!prof.details.confirmedAt, "their profile holds the details James entered");
  await owner.waitForFunction(() => document.querySelector("#main").textContent.includes("Alex Newman"));
  check(true, "they show up on the Employees tab straight away");
  await shot(owner, "listed");

  /* the new person signs in with the emailed code */
  const alex = await open("/app", { width: 390, height: 844 });
  await alex.waitForSelector('#sitehq-signin[data-step="email"]:not([hidden])');
  await alex.fill("#signin-email", "alex.newman@example.test");
  await alex.click("#sitehq-signin .signin-go");
  await alex.waitForSelector('#sitehq-signin[data-step="code"]:not([hidden])');
  await alex.fill("#signin-code", local.cognito.codeFor("alex.newman@example.test"));
  await alex.click("#sitehq-signin .signin-go");
  await alex.waitForSelector("#sitehq-signin", { state: "hidden" });
  const meNow = await alex.evaluate(() => window.claude.use("user").then(async (u) => ({ id: await u.id(), owner: await u.isOwner(), name: await u.name() })));
  check(meNow.id === person.sub && !meNow.owner && meNow.name === "Alex Newman", "they sign in as themselves, a trade: " + JSON.stringify(meNow));
  await alex.waitForSelector(".tab");
  await alex.waitForTimeout(500);
  check(!(await alex.$("#nameform")) && !(await alex.$("#dt-start")), "they are not asked for their name or details again");
  check((await alex.textContent("#who").catch(() => "")).includes("Alex Newman"), "the app shows their name");
  await shot(alex, "signed-in");

  /* the same address again */
  await owner.click("#pp-add");
  await owner.waitForSelector("#dt-inv");
  await fillTrade(owner, { name: "Someone Else", email: "alex.newman@example.test" });
  await owner.check("#dt-inv");
  await owner.click("#f-save");
  const err = await owner.waitForSelector(".err:not(:empty), #f-err:not(:empty)").then((e) => e.textContent(), () => "");
  check(/already has an account/.test(err), "an address already on the app is refused in plain words: " + JSON.stringify(err));
  check(local.mail.length === 1, "and no second email goes out");
  await owner.click("#f-cancel");

  /* no email address */
  await owner.click("#pp-add");
  await owner.waitForSelector("#dt-inv");
  await fillTrade(owner, { name: "No Email", email: "" });
  await owner.check("#dt-inv");
  await owner.click("#f-save");
  const err2 = await owner.waitForSelector(".err:not(:empty), #f-err:not(:empty)").then((e) => e.textContent(), () => "");
  check(/Put in their email address/.test(err2) && /untick/.test(err2), "no email address: asked for one, or to untick");
  /* an email but no name (James re-adding Kahn): asked for the name, not told the email is wrong; nothing sent */
  await owner.fill("#dt-fullName", "");
  await owner.fill("#dt-email", "kahn.again@example.test");
  await owner.click("#f-save");
  await owner.waitForTimeout(300);
  const err3 = await owner.textContent("#f-err").catch(() => "");
  check(/full name/.test(err3) && !/doesn't look right/.test(err3) && local.mail.length === 1, "an email but no name: asked for their full name: " + JSON.stringify(err3));
  await owner.fill("#dt-fullName", "No Email");
  await owner.fill("#dt-email", "");
  /* unticked: kept as "not on the app", as before – no account, no email */
  await owner.uncheck("#dt-inv");
  await owner.click("#f-save");
  await owner.waitForSelector("#dt-inv", { state: "detached" }).catch(() => {});
  const offNow = (await local.store.list("offapp")).map((d) => d.data.details.fullName);
  check(offNow.includes("No Email") && local.mail.length === 1, "unticked: saved as “not on the app”, nothing emailed");

  /* someone already listed as "not on the app" is invited later: their record moves across */
  // written through the API, as the owner, so the owner's open page hears about it
  await fetch(local.url + "/api/db/set", { method: "POST", headers: { authorization: "Bearer dev:owner", "content-type": "application/json" },
    body: JSON.stringify({ path: "offapp/t-old", data: { details: { fullName: "Pat Older", email: "pat@example.test", mobile: "07700 900456", confirmedAt: 1 }, role: "employee", roleCompany: "Older Roofing", created: 1, updated: 1 } }) });
  await owner.waitForSelector('.pp-edit[data-w="off:t-old"]', { state: "attached" });
  await owner.evaluate(() => document.querySelector('.pp-edit[data-w="off:t-old"]').click()); // the button sits in a folded row
  await owner.waitForSelector("#dt-inv");
  check(!(await owner.isChecked("#dt-inv")), "editing someone kept “not on the app”: the box starts unticked");
  await owner.check("#dt-ok");
  await owner.check("#dt-inv");
  await owner.click("#f-save");
  await owner.waitForSelector("#dt-inv", { state: "detached" }).catch(() => {});
  const pat = local.cognito.people["pat@example.test"];
  const patProf = pat && (await sheets())[pat.sub];
  check(patProf && patProf.name === "Pat Older" && patProf.role === "employee" && patProf.roleCompany === "Older Roofing", "a “not on the app” trade invited later keeps their details and company");
  check(!(await local.store.get("offapp", "t-old")), "and their “not on the app” record is gone");
  const trash = (await local.store.list("todos")).filter((d) => JSON.stringify(d.data).includes("Pat Older"));
  check(trash.length === 0, "moving them does not put anything in Deleted items");

  /* 🔑 Login on Alex's card: send the sign-in email again, then reset his login */
  const sentBefore = local.mail.length;
  await owner.waitForSelector(`.pp-login[data-w="${person.sub}"]`, { state: "attached" });
  await owner.evaluate((id) => document.querySelector(`.pp-login[data-w="${id}"]`).click(), person.sub);
  await owner.waitForSelector("#lgh-em");
  check((await owner.inputValue("#lgh-em")) === "alex.newman@example.test", "🔑 Login on his card has the address he signs in with");
  await shot(owner, "login");
  await owner.click("#lgh-send");
  await owner.waitForSelector("#lgh-em", { state: "detached" });
  check(local.mail.length === sentBefore + 1 && local.mail[local.mail.length - 1].to === "alex.newman@example.test", "📧 the sign-in email goes to him again");
  await owner.evaluate((id) => document.querySelector(`.pp-login[data-w="${id}"]`).click(), person.sub);
  await owner.waitForSelector("#lgh-em");
  await owner.fill("#lgh-em", "someone.else@example.test");
  await owner.click("#lgh-reset");
  await owner.waitForSelector("#lgh-err:not([hidden])");
  check(/isn't set up to sign in/.test(await owner.textContent("#lgh-err")) && local.mail.length === sentBefore + 1, "an address that isn't his is refused, nothing sent");
  await owner.fill("#lgh-em", "alex.newman@example.test");
  await owner.click("#lgh-reset");
  await owner.waitForSelector("#lgh-em", { state: "detached" });
  check(local.mail.length === sentBefore + 2, "🔄 reset: his login is reset and he's emailed to sign in again");

  check(owner.errors.length === 0 && alex.errors.length === 0, "no page errors: " + JSON.stringify([...owner.errors, ...alex.errors]));
} catch (e) {
  check(false, "the test stopped: " + (e && e.message));
} finally {
  await browser.close();
  await local.close();
}
process.exit(failed ? 1 : 0);
