import { chromium } from 'playwright';

// Robust UI walkthrough for signup -> switch to lender -> add item
// Usage:
// 1) npm install --save-dev playwright
// 2) npx playwright install --with-deps
// 3) node ./scripts/ui_walkthrough_playwright.mjs

const BASE = process.env.BASE_URL || 'http://localhost:5174';
(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    geolocation: { latitude: -26.2041, longitude: 28.0473 },
    permissions: ['geolocation'],
  });

  const page = await context.newPage();
  page.setDefaultTimeout(10000);

  try {
    console.log('Opening app at', BASE);
    await page.goto(BASE, { waitUntil: 'networkidle' });

    // Click Create Account (if on login screen)
    const createAccount = await page.$('text=Create Account');
    if (createAccount) {
      await createAccount.click();
      await page.waitForLoadState('networkidle');
    }

    // Wait for tiers grid
    await page.waitForSelector('div.grid');

    // Select Free (defensive: try by heading text)
    const freeBtn = await page.$('//h3[normalize-space(text())="Free"]/ancestor::button[1]');
    if (freeBtn) {
      await freeBtn.click();
    } else {
      // fallback: pick first tier button
      const firstTier = await page.$('div.grid button');
      if (!firstTier) throw new Error('No tier buttons found');
      await firstTier.click();
    }

    // Continue → (may be disabled until selection) - wait until enabled
    const continueBtn = await page.waitForSelector('button:has-text("Continue")', { timeout: 5000 });
    await continueBtn.click();

    // Fill details form
    await page.fill('input#displayName', 'Playwright User ' + Date.now());
    await page.fill('input#email', `pw-${Date.now()}@example.com`);
    await page.fill('input#password', 'password123');
    await page.fill('input#confirmPassword', 'password123');

    // Submit create account
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle' }).catch(() => {}),
      page.click('button:has-text("Create Account")')
    ]);

    // On location step, try to click 'Skip — continue' if present
    const skip = await page.$('text=Skip — continue');
    if (skip) {
      await skip.click();
      await page.waitForLoadState('networkidle');
    }

    // Wait for dashboard nav to appear
    await page.waitForSelector('button:has-text("Dashboard")', { timeout: 15000 });

    // Navigate to profile
    await page.click('button:has-text("Profile")');
    await page.waitForSelector('text=Current Mode');

    // Switch to lender
    const switchBtn = await page.$('button:has-text("Switch to Lender")');
    if (switchBtn) {
      await switchBtn.click();
      await page.waitForTimeout(500);
    }

    // Go to dashboard
    await page.click('button:has-text("Dashboard")');
    await page.waitForSelector('text=List a New Item');

    // Click Add Item CTA
    await page.click('button:has-text("Add Item")');
    await page.waitForSelector('input#name');

    // Fill add item form
    await page.fill('input#name', 'Playwright Drill');
    // Pick Tools category (button text)
    await page.click('button:has-text("Tools")');
    await page.fill('textarea#description', 'Automated item added by Playwright');
    await page.fill('input#quantity', '1');
    await page.fill('input#price', '9');

    // Submit
    await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/items') && resp.request().method() === 'POST'),
      page.click('button:has-text("Add Item to Your Collection")')
    ]);

    // Wait for my items to include new item
    await page.waitForSelector('text=Playwright Drill', { timeout: 8000 });
    console.log('SUCCESS: Item added and visible in UI');
  } catch (err) {
    console.error('Walkthrough failed:', err);
    process.exitCode = 2;
  } finally {
    // keep browser open for manual inspection for a short time
    await page.waitForTimeout(2000);
    await context.close();
    await browser.close();
  }
})();
