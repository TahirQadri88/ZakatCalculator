const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
});

// ── HOME SCREEN ────────────────────────────────────────────────────────────────

test('home screen loads with bismillah and hero card', async ({ page }) => {
  await expect(page.locator('.bismillah')).toBeVisible();
  await expect(page.locator('.calc-hero-card')).toBeVisible();
  await expect(page.locator('.calc-hero-card')).toContainText('Calculate Zakat');
  await expect(page.locator('#home-screen')).toBeVisible();
});

test('all home cards visible', async ({ page }) => {
  await expect(page.locator('.calc-hero-card')).toBeVisible();        // Calculate Zakat hero
  await expect(page.locator('.home-card').filter({ hasText: 'My Zakat Records' })).toBeVisible();
  await expect(page.locator('.home-card').filter({ hasText: 'Zakat FAQs' })).toBeVisible();
  await expect(page.locator('.home-card').filter({ hasText: 'Historical Gold Rates' })).toBeVisible();
});

// ── LANGUAGE TOGGLE ────────────────────────────────────────────────────────────

test('language toggle switches between EN and Urdu', async ({ page }) => {
  // EN is default
  await expect(page.locator('#btnEn')).toHaveClass(/active/);
  await expect(page.locator('.calc-hero-card .card-title-en')).toBeVisible();

  // Switch to Urdu
  await page.locator('#btnUr').click();
  await expect(page.locator('#btnUr')).toHaveClass(/active/);
  await expect(page.locator('.calc-hero-card .card-title-ur')).toBeVisible();
  await expect(page.locator('.calc-hero-card .card-title-en')).not.toBeVisible();

  // Switch back to EN
  await page.locator('#btnEn').click();
  await expect(page.locator('.calc-hero-card .card-title-en')).toBeVisible();
  await expect(page.locator('.calc-hero-card .card-title-ur')).not.toBeVisible();
});

// ── NAVIGATION ─────────────────────────────────────────────────────────────────

test('Calculate Zakat hero navigates to step 1', async ({ page }) => {
  await page.locator('.calc-hero-card').click();
  await expect(page.locator('#home-screen')).not.toBeVisible();
  await expect(page.locator('#step-1')).toBeVisible();
  await expect(page.locator('.progress-bar-wrap')).toBeVisible();
});

test('back button from step 1 returns to home', async ({ page }) => {
  await page.locator('.calc-hero-card').click();
  await expect(page.locator('#step-1')).toBeVisible();
  await page.locator('.top-back-btn').first().click();
  await expect(page.locator('#home-screen')).toBeVisible();
  await expect(page.locator('#step-1')).not.toBeVisible();
});

// ── FAQ ────────────────────────────────────────────────────────────────────────

test('FAQ card opens the FAQ overlay from home, leaving home underneath', async ({ page }) => {
  await page.locator('.home-card.gold-card').click();

  // Overlay is open and shows the FAQ content
  await expect(page.locator('#faqModal')).toBeVisible();
  await expect(page.locator('#faqModal .faq-item')).toHaveCount(10);
  await expect(page.locator('#faqModal .faq-item').first()).toBeVisible();

  // We must NOT have navigated into the calculator
  await expect(page.locator('#step-2')).not.toBeVisible();

  // Overlay covers the viewport, anchored at the top
  const box = await page.locator('#faqModal').boundingBox();
  expect(box.y).toBeLessThanOrEqual(1);
  expect(box.width).toBeGreaterThan(page.viewportSize().width * 0.9);
});

test('FAQ overlay closes on X and returns to home', async ({ page }) => {
  await page.locator('.home-card.gold-card').click();
  await expect(page.locator('#faqModal')).toBeVisible();

  await page.locator('#faqModal .faq-close-btn').click();
  await expect(page.locator('#faqModal')).not.toBeVisible();
  await expect(page.locator('#home-screen')).toBeVisible();
});

test('FAQ overlay closes on backdrop click', async ({ page }) => {
  await page.locator('.home-card.gold-card').click();
  await expect(page.locator('#faqModal')).toBeVisible();

  await page.locator('#faqModal').click({ position: { x: 5, y: 5 } });
  await expect(page.locator('#faqModal')).not.toBeVisible();
});

test('FAQ overlay opens from step 2 and returns there on close', async ({ page }) => {
  // Walk into the calculator: home → step 1 → step 2
  await page.locator('.calc-hero-card').click();
  await page.locator('#s_rate').fill('3000');
  await page.locator('#step-1 .btn-primary').click();
  await expect(page.locator('#step-2')).toBeVisible();

  // Type a value so we can prove form state survives the overlay
  await page.locator('#v_gold').fill('50000');

  await page.locator('.faq-inline-link').click();
  await expect(page.locator('#faqModal')).toBeVisible();

  await page.locator('#faqModal .faq-close-btn').click();
  await expect(page.locator('#faqModal')).not.toBeVisible();

  // Back on step 2 with the entered value intact
  await expect(page.locator('#step-2')).toBeVisible();
  await expect(page.locator('#v_gold')).toHaveValue('50,000');
});

// ── HISTORY MODAL ──────────────────────────────────────────────────────────────

test('history modal overlays screen (not below content)', async ({ page }) => {
  await page.locator('.home-card').filter({ hasText: 'My Zakat Records' }).click();

  const modal = page.locator('#historyModal');
  await expect(modal).toBeVisible();

  // Modal must cover the full viewport as a fixed overlay
  const modalBox = await modal.boundingBox();
  const viewport = page.viewportSize();

  expect(modalBox.x).toBe(0);
  expect(modalBox.y).toBe(0);
  expect(modalBox.width).toBeCloseTo(viewport.width, 0);
  expect(modalBox.height).toBeCloseTo(viewport.height, 0);

  // Modal content (the white card) must be visible within viewport
  const modalContent = page.locator('.modal-content');
  await expect(modalContent).toBeVisible();
  const contentBox = await modalContent.boundingBox();
  expect(contentBox.y).toBeGreaterThan(0);
  expect(contentBox.y + contentBox.height).toBeLessThanOrEqual(viewport.height + 5);
});

test('history modal closes on X button', async ({ page }) => {
  await page.locator('.home-card').filter({ hasText: 'My Zakat Records' }).click();
  await expect(page.locator('#historyModal')).toBeVisible();
  await page.locator('.close-modal').click();
  await expect(page.locator('#historyModal')).not.toBeVisible();
});

test('history modal closes on backdrop click', async ({ page }) => {
  await page.locator('.home-card').filter({ hasText: 'My Zakat Records' }).click();
  await expect(page.locator('#historyModal')).toBeVisible();
  // Click outside the modal-content (the backdrop area)
  await page.locator('#historyModal').click({ position: { x: 5, y: 5 } });
  await expect(page.locator('#historyModal')).not.toBeVisible();
});

// ── NAME FIELD OPTIONAL ────────────────────────────────────────────────────────

test('can proceed from step 1 without entering name (name is optional)', async ({ page }) => {
  await page.locator('.calc-hero-card').click();
  await expect(page.locator('#step-1')).toBeVisible();

  // Enter silver rate so nisab can be calculated
  await page.locator('#s_rate').fill('2800');
  await page.locator('#s_unit').selectOption('tola');
  // Trigger nisab calculation
  await page.locator('#s_rate').dispatchEvent('input');

  // Navigate without entering name
  await page.locator('button.btn.btn-primary').first().click();

  // Should move to step-2 without an error toast about name
  await expect(page.locator('#step-2')).toBeVisible();
  await expect(page.locator('#step-1')).not.toBeVisible();
});

// ── HISTORICAL RATES MODAL ─────────────────────────────────────────────────────

test('historical rates modal opens and closes', async ({ page }) => {
  await page.locator('.home-card').filter({ hasText: 'Historical Gold Rates' }).click();
  await expect(page.locator('#histRatesModal')).toBeVisible();
  await page.locator('#histRatesModal .hist-close-btn').click();
  await expect(page.locator('#histRatesModal')).not.toBeVisible();
});

test('home has one primary action and no duplicate language control', async ({ page }) => {
  // Language lives in the header; the old home card duplicated it and drifted.
  await expect(page.locator('#lc-en, #lc-ur, .lang-card-inner')).toHaveCount(0);
  await expect(page.locator('#home-screen .calc-hero-card')).toHaveCount(1);
  // Records and FAQ sit side by side as an equal pair.
  const rec = await page.locator('.home-card').filter({ hasText: 'My Zakat Records' }).boundingBox();
  const faq = await page.locator('.home-card.gold-card').boundingBox();
  expect(Math.abs(rec.y - faq.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(rec.height - faq.height)).toBeLessThanOrEqual(1);
});

test('desktop header keeps its controls with the content column', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // The header's controls should line up with the content column's edges.
  const hdr = await page.locator('.header-top-row').boundingBox();
  const col = await page.locator('.container').boundingBox();
  expect(Math.abs(hdr.x - col.x)).toBeLessThanOrEqual(2);
  expect(Math.abs((hdr.x + hdr.width) - (col.x + col.width))).toBeLessThanOrEqual(2);
});

test('dark mode is off by default, toggles, and survives a reload', async ({ page }) => {
  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-theme', 'dark');
  await page.locator('#themeToggle').click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#themeToggle')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#themeToggle')).toContainText('Light mode');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  // Surfaces follow the theme; text on the green header stays white.
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(12, 21, 23)');
  await page.locator('#btnUr').click();
  const title = await page.locator('.header-urdu-title').evaluate(e => getComputedStyle(e).color);
  expect(title).toBe('rgb(255, 255, 255)');
  await page.locator('#themeToggle').click();
  await expect(html).not.toHaveAttribute('data-theme', 'dark');
});

test('Bismillah is calligraphy art with its text kept for screen readers, and credited', async ({ page, request }) => {
  const b = page.locator('.home-greeting .bismillah');
  await expect(b).toHaveAttribute('role', 'img');
  await expect(b).toHaveAttribute('aria-label', /بِسْمِ/);
  const mask = await b.evaluate(e => getComputedStyle(e).webkitMaskImage || getComputedStyle(e).maskImage);
  expect(mask).toContain('bismillah.svg');
  const box = await b.boundingBox();
  expect(box.width).toBeGreaterThan(150);
  expect(box.height).toBeGreaterThan(25);
  const res = await request.get('/bismillah.svg');
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain('<svg');
  await expect(page.locator('.footer-license')).toContainText('CC BY-SA 3.0');
});

for (const width of [320, 360]) {
  test(`header title clears the language switch at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.reload();
    for (const sel of ['#btnEn', '#btnUr']) {
      await page.locator(sel).click();
      const t = await page.locator('header .header-content').boundingBox();
      const pill = await page.locator('.lang-pill').boundingBox();
      const overlap = t.x < pill.x + pill.width && pill.x < t.x + t.width && t.y < pill.y + pill.height && pill.y < t.y + t.height;
      // Measure the visible title text, not its box.
      const ink = await page.locator(sel === '#btnEn' ? 'header h1.lbl-en' : 'header .header-urdu-title').evaluate(e => {
        const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect();
      });
      const hit = ink.left < pill.x + pill.width && pill.x < ink.right && ink.top < pill.y + pill.height && pill.y < ink.bottom;
      expect(hit, `${sel} title ink overlaps the switch`).toBe(false);
    }
  });
}

test('rosette emblem sits faintly on the header only (no repeating tile)', async ({ page }) => {
  const hdr = await page.locator('header').evaluate(e => getComputedStyle(e).backgroundImage);
  expect(hdr).toContain('data:image/svg+xml');
  expect(hdr).toContain("stroke-opacity='.08'");
  const rep = await page.locator('header').evaluate(e => getComputedStyle(e).backgroundRepeat);
  expect(rep.split(',')[0].trim()).toBe('no-repeat');
  const card = await page.locator('.home-card').first().evaluate(e => getComputedStyle(e).backgroundImage);
  expect(card).not.toContain('svg');
});

// ── MOTION ─────────────────────────────────────────────────────────────────────
// Soft, opacity-only motion (layout never moves), and none at all for people who
// ask their device to reduce motion.

test('switching theme cross-fades instead of flipping', async ({ page }) => {
  const html = page.locator('html');
  await page.locator('#themeToggle').click();
  await expect(html).toHaveAttribute('data-theme', 'dark');       // state changes at once
  await expect(html).toHaveClass(/theme-fade/);                    // while the fade runs
  await expect(html).not.toHaveClass(/theme-fade/, { timeout: 3000 }); // and then cleans up
  await expect(html).toHaveAttribute('data-theme', 'dark');
});

test('screens and open sections fade in, with opacity only', async ({ page }) => {
  await page.locator('.calc-hero-card').click();
  const anim = await page.locator('#step-1').evaluate(e => {
    const cs = getComputedStyle(e);
    return { name: cs.animationName, dur: cs.animationDuration };
  });
  expect(anim.name).not.toBe('none');
  expect(parseFloat(anim.dur)).toBeGreaterThan(0);
  expect(parseFloat(anim.dur)).toBeLessThanOrEqual(0.4);
  // The keyframes may only touch opacity: a transform would shift boxes mid-fade.
  const props = await page.evaluate(name => {
    const out = new Set();
    for (const sh of document.styleSheets) {
      let rules; try { rules = sh.cssRules; } catch (e) { continue; } // cross-origin sheets (fonts) are unreadable
      for (const r of rules)
        if (r.type === CSSRule.KEYFRAMES_RULE && r.name === name)
          for (const k of r.cssRules) for (const p of k.style) out.add(p);
    }
    return [...out];
  }, anim.name);
  expect(props).toEqual(['opacity']);
});

test('reduced-motion: no theme fade, no screen fade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.locator('#themeToggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).not.toHaveClass(/theme-fade/);
  await page.locator('.calc-hero-card').click();
  const name = await page.locator('#step-1').evaluate(e => getComputedStyle(e).animationName);
  expect(name).toBe('none');
});
