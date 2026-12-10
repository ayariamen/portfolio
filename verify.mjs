import assert from "node:assert/strict";
import { chromium, firefox } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
const server = createServer(async (req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  if (!p.startsWith("/portfolio/")) {
    res.writeHead(404).end();
    return;
  }
  const f = path.join("dist", p.slice(11) || "index.html");
  try {
    const data = await readFile(f);
    res.setHeader(
      "content-type",
      {
        ".html": "text/html",
        ".css": "text/css",
        ".js": "application/javascript",
        ".woff2": "font/woff2",
        ".webp": "image/webp",
        ".mp4": "video/mp4",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".svg": "image/svg+xml",
      }[path.extname(f)] || "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port + "/portfolio/";
const launches = {
  chrome: () =>
    chromium.launch({
      channel: "chrome",
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    }),
  firefox: () => firefox.launch(),
};

async function verify(browser, name) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url() + " " + r.status());
  });
  await page.goto(url);
  const q = (s) => page.locator(s),
    click = (s) => q(s).click(),
    value = (s) => q(s).innerText();
  const supportsWebGL = await page.evaluate(() => {
    const gl = document
      .createElement("canvas")
      .getContext("webgl2", { alpha: true, antialias: true });
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  });
  if (supportsWebGL) {
    await q("#sculpture canvas").waitFor();
    const canvas = await q("#sculpture canvas").elementHandle();
    await q("#sculpture").focus();
    await page.keyboard.press("ArrowLeft");
    await q("#hardware").scrollIntoViewIfNeeded();
    await q("#hardware canvas").waitFor();
    assert.ok(
      await q("#hardware canvas").evaluate((el, hero) => el === hero, canvas),
    );
    await q("#hardware canvas").click({ position: { x: 142, y: 99 } });
    await q("#atlas-lens").scrollIntoViewIfNeeded();
    await q("#atlas-lens canvas").waitFor();
    assert.ok(
      await q("#atlas-lens canvas").evaluate((el, hero) => el === hero, canvas),
    );
    await canvas.dispose();
  } else {
    assert.ok(await q("#sculpture .model-fallback").isVisible());
  }
  for (const b of await q("#parts button").all()) {
    await b.click();
    assert.equal(await b.getAttribute("aria-pressed"), "true");
  }
  for (const [lens, category] of [
    ["Systems", "Programming"],
    ["Security", "Cybersecurity"],
    ["AI", "Local AI"],
  ]) {
    await q("#lenses").getByRole("button", { name: lens, exact: true }).click();
    assert.match(await value("#lens-name"), new RegExp(category));
    await click("#lens-name");
    assert.equal(new URL(page.url()).hash, "#skills");
    assert.equal(
      await q("#nodes")
        .getByRole("button", { name: category, exact: true })
        .getAttribute("aria-pressed"),
      "true",
    );
  }
  for (const details of await q(".project-notes").all()) {
    await details.locator("summary").click();
    assert.equal(await details.evaluate((el) => el.open), true);
    assert.ok(await details.locator("p").isVisible());
    await details.locator("summary").click();
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(crypto, "getRandomValues", {
      value(arr) {
        arr.set([1, 1, 2, 3]);
        return arr;
      },
    });
  });
  await page.reload();
  await q("#keypad button").first().waitFor();
  const press = async (s) => {
    for (const k of s)
      await page
        .locator("#keypad")
        .getByRole("button", { name: k, exact: true })
        .click();
  };
  await press("4#");
  assert.match(await value("#lcd"), /all four/);
  await press("*");
  await press("1111#");
  assert.match(await value("#lcd"), /HOT 2 · COLD 0/);
  await press("3211#");
  assert.match(await value("#lcd"), /COLD 4/);
  await press("0000#");
  assert.match(await value("#lcd"), /LOCKED/);
  assert.equal(await q("#hardware").getAttribute("data-state"), "locked");
  await press("1");
  assert.match(await value("#lcd"), /LOCKED/);
  await page.waitForFunction(
    () => document.querySelector("#lcd").textContent.startsWith("Unlocked"),
    null,
    { timeout: 35000 },
  );
  await press("1123#");
  assert.match(await value("#lcd"), /GRANTED/);
  assert.equal(await q("#hardware").getAttribute("data-state"), "granted");
  await click("#tamper");
  await press("1");
  assert.match(await value("#lcd"), /TAMPER/);
  assert.equal(await q("#hardware").getAttribute("data-state"), "alarm");
  await click("#restart");
  assert.match(await value("#lcd"), /Enter four/);
  assert.equal(await q("#hardware").getAttribute("data-state"), "idle");
  await click("#trace");
  await page.waitForFunction(() =>
    document.querySelector("#trace-status").textContent.startsWith("4 / 4"),
  );
  for (const b of await q(".flow button").all()) {
    await b.click();
    assert.match(await value("#trace-status"), /\/ 4/);
  }
  for (const b of await q("#tutor-modes button").all()) {
    await b.click();
    await page.waitForFunction(
      () => document.querySelector("#tutor-view img")?.naturalWidth > 0,
    );
  }
  const experiment = (name) =>
    q("#labs").getByRole("button", { name, exact: true }).click();
  await experiment("Base converter");
  await q("#lab-view input").fill("255");
  assert.match(await value("#lab-view output"), /HEX  FF/);
  await q("#lab-view select").selectOption("2");
  assert.match(await value("#lab-view output"), /valid/);
  await q("#lab-view input").fill("1010");
  assert.match(await value("#lab-view output"), /DEC  10/);
  await experiment("Hash avalanche");
  await q("#lab-view input").nth(1).fill("system");
  await page.waitForFunction(() =>
    document
      .querySelector("#lab-view output")
      .textContent.includes("\n0 / 256"),
  );
  await q("#lab-view input").nth(1).fill("SYSTEM");
  await page.waitForFunction(
    () =>
      !document
        .querySelector("#lab-view output")
        .textContent.includes("\n0 / 256"),
  );
  await experiment("CTF practice");
  for (const s of await q("#lab-view summary").all()) await s.click();
  await experiment("Call stack");
  for (let i = 0; i < 6; i++) await q("#lab-view button").last().click();
  assert.match(await value("#lab-view output"), /complete/);
  await q("#lab-view button").first().click();
  assert.match(await value("#lab-view output"), /received/);
  await experiment("Instruction trace");
  for (let i = 0; i < 4; i++) await q("#lab-view button").first().click();
  assert.match(await value("#lab-view output"), /13 · Finished/);
  await q("#lab-view button").last().click();
  assert.match(await value("#lab-view output"), /R0 = 0/);
  for (const b of await q("#nodes button").all()) {
    await b.click();
    assert.equal(await b.getAttribute("aria-pressed"), "true");
    for (const skill of await q("#skill-detail button").all()) {
      await skill.click();
      assert.equal(await skill.getAttribute("aria-pressed"), "true");
      assert.ok((await value(".skill-note")).length > 35);
    }
  }
  await click("#certifications summary");
  await q("#certifications img").waitFor({ state: "visible" });
  assert.ok(await q("#certifications details").evaluate((d) => d.open));
  await click("#arduino-transcript summary");
  await page.keyboard.press("Control+k");
  await q("#filter").fill("zzzz");
  assert.ok(await q("#no-results").isVisible());
  await q("#filter").fill("TutorFlow");
  await page.keyboard.press("Enter");
  assert.equal(new URL(page.url()).hash, "#tutor");
  await click("#commands");
  await page.keyboard.press("Escape");
  assert.equal(await q("#palette").isVisible(), false);
  await page.evaluate(async () => {
    const v = document.querySelector("video");
    v.muted = true;
    await v.play();
    v.pause();
  });
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll('a[href^="#"]')]
      .map((a) => a.hash.slice(1))
      .filter((id) => !document.getElementById(id)),
  );
  assert.deepEqual(bad, []);
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Horizontal overflow at " + width,
    );
    assert.equal(await q("#sculpture canvas").count(), 0);
    assert.ok(await q("#sculpture .model-fallback").isVisible());
    if (width === 390 && process.env.PORTFOLIO_SCREENSHOT)
      await page.screenshot({ path: process.env.PORTFOLIO_SCREENSHOT });
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl") ? null : orig.call(this, type, ...args);
    };
  });
  await page.reload();
  await q("#keypad button").first().waitFor();
  await page.waitForFunction(() => document.readyState === "complete");
  assert.ok(await q("#sculpture .model-fallback").isVisible());
  assert.deepEqual(errors, []);
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    deviceScaleFactor: 2,
    reducedMotion: "no-preference",
  });
  try {
    await phone.goto(url);
    await phone.waitForFunction(
      () => document.querySelector("#sculpture img")?.naturalWidth > 0,
    );
    assert.ok(await phone.locator("#sculpture .model-fallback").isVisible());
    assert.equal(await phone.locator("#sculpture canvas").count(), 0);
    assert.ok(
      await phone.evaluate(
        () =>
          !performance
            .getEntriesByType("resource")
            .some((r) => r.name.includes("chunk-scenes")),
      ),
    );
    await phone.locator("#commands").tap();
    await phone.locator("#filter").fill("TutorFlow");
    await phone.locator("#destinations a:visible").first().tap();
    assert.equal(new URL(phone.url()).hash, "#tutor");
    await phone.locator("#tutor-modes button").last().tap();
    await phone.waitForFunction(
      () => document.querySelector("#tutor-view img")?.naturalWidth > 0,
    );
    assert.ok(
      await phone.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  } finally {
    await phone.close();
  }
  console.log(
    name,
    browser.version(),
    "passed production interactions, responsive layouts, video and graphics fallbacks.",
    supportsWebGL
      ? "Shared WebGL canvas verified."
      : "Native WebGL unavailable in this headless browser.",
  );
}

try {
  const names = process.env.PORTFOLIO_BROWSER
    ? [process.env.PORTFOLIO_BROWSER]
    : Object.keys(launches);
  for (const name of names) {
    assert.ok(Object.hasOwn(launches, name), "Choose chrome or firefox.");
    const browser = await launches[name]();
    try {
      await verify(browser, name);
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
