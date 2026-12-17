# Welcome, sign-in, sign-up (desktop + phone), validation states, and the light theme.
import asyncio
from playwright.async_api import async_playwright
BASE='http://localhost:3111'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs=[]
        ctx = await b.new_context(viewport={'width':1200,'height':900}, reduced_motion='reduce'); page = await ctx.new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await page.goto(BASE); await page.wait_for_selector('.welcome')            # first visit lands on the welcome screen
        assert page.url.endswith('#/welcome'), page.url
        await page.screenshot(path='/tmp/shots/auth-welcome.png')
        await page.click('text=Sign in'); await page.wait_for_selector('h1:has-text("Welcome Back!")'); await page.screenshot(path='/tmp/shots/auth-login-desktop.png')
        await page.fill('input[name=email]', 'notanemail'); await page.fill('input[name=password]', 'x'); await page.click('h1'); await page.wait_for_timeout(150); await page.screenshot(path='/tmp/shots/auth-login-invalid.png')
        await page.click('button[aria-label="Show or hide password"]'); assert await page.get_attribute('input[name=password]','type') == 'text'
        await page.click('a[href="#/register"]'); await page.wait_for_selector('h1:has-text("Create your account")'); await page.screenshot(path='/tmp/shots/auth-register-desktop.png')
        m = await b.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce'); await m.add_init_script("localStorage.setItem('julie_seen','1')"); mp = await m.new_page()
        await mp.goto(BASE); await mp.wait_for_selector('.auth'); await mp.screenshot(path='/tmp/shots/auth-login-mobile.png')
        await mp.fill('input[name=email]','student@example.test'); await mp.fill('input[name=password]','sample-password-1234'); await mp.click('button[type=submit]'); await mp.wait_for_selector('h1:has-text("Hello")'); await mp.wait_for_timeout(300)
        await mp.screenshot(path='/tmp/shots/dashboard-mobile.png'); await mp.click('button.hamburger'); await mp.wait_for_timeout(350); await mp.screenshot(path='/tmp/shots/dashboard-mobile-nav-open.png')
        await mp.click('.shell-overlay', position={'x':350,'y':400}); await mp.wait_for_timeout(300)
        sw = await mp.evaluate('document.documentElement.scrollWidth'); assert sw <= 391, f'horizontal overflow {sw}'
        # light theme via the Dark Mode switch (persisted)
        await mp.click('button.hamburger'); await mp.wait_for_timeout(300); await mp.click('button.switch'); await mp.wait_for_timeout(200)
        assert await mp.evaluate("document.documentElement.getAttribute('data-theme')") == 'light'; await mp.click('.shell-overlay', position={'x':350,'y':400}); await mp.wait_for_timeout(300)
        await mp.screenshot(path='/tmp/shots/dashboard-mobile-light.png'); await mp.reload(); await mp.wait_for_selector('h1:has-text("Hello")')
        assert await mp.evaluate("document.documentElement.getAttribute('data-theme')") == 'light'   # choice survives a reload
        await b.close(); print('AUTH SHOTS OK', errs or 'no console errors')
asyncio.run(main())
