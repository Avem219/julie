# Captures each role's home screen with realistic activity behind it. Run via the runner with a payment secret
# so the admin revenue panels have real (webhook-confirmed) payment records.
import asyncio, json, hmac, hashlib, time
from playwright.async_api import async_playwright
BASE='http://localhost:3111'; PW='sample-password-1234'; H={'X-Requested-With':'julie','Content-Type':'application/json'}; WH='e2e-webhook-secret-123456'
async def login(browser, email, w=1280, h=800):
    ctx = await browser.new_context(viewport={'width':w,'height':h}, reduced_motion='reduce'); await ctx.add_init_script("localStorage.setItem('julie_seen','1')"); pg = await ctx.new_page()
    await pg.goto(BASE); await pg.fill('input[name=email]', email); await pg.fill('input[name=password]', PW); await pg.click('button[type=submit]'); await pg.wait_for_selector('header.top'); return ctx, pg
async def api(ctx, method, path, body=None):
    r = await ctx.request.fetch(BASE+path, method=method, headers=H, data=json.dumps(body) if body is not None else None)
    t = await r.body(); return json.loads(t) if t else None
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        sctx, s = await login(b, 'student@example.test')
        cid = (await api(sctx,'GET','/api/courses'))['items'][0]['id']; await api(sctx,'POST',f'/api/courses/{cid}/enroll')
        detail = await api(sctx,'GET',f'/api/courses/{cid}'); await api(sctx,'POST',f"/api/lessons/{detail['lessons'][0]['id']}/complete")
        q = await api(sctx,'POST',f"/api/quizzes/{detail['quizzes'][0]['id']}/attempts"); qs = q['quiz']['questions']; pick = lambda i, t: next(o['id'] for o in qs[i]['options'] if o['text']==t)
        await api(sctx,'POST',f"/api/attempts/{q['attemptId']}/submit",{'answers':[{'questionId':qs[0]['id'],'selectedOptionIds':[pick(0,'2/4')]},{'questionId':qs[1]['id'],'selectedOptionIds':[pick(1,'True')]},{'questionId':qs[2]['id'],'textAnswer':'numerator'}]})
        g = await api(sctx,'POST','/api/goals',{'title':'Finish Fractions Basics'}); await api(sctx,'POST','/api/tasks',{'title':'Review equivalent fractions','goalId':g['id']}); t2 = await api(sctx,'POST','/api/tasks',{'title':'Read lesson 2','goalId':g['id']}); await api(sctx,'PATCH',f"/api/tasks/{t2['id']}",{'status':'DONE'})
        await api(sctx,'POST','/api/timetable',{'title':'Mathematics','dayOfWeek':__import__('datetime').datetime.now().weekday()+1 if __import__('datetime').datetime.now().weekday()<6 else 0,'startMinute':23*60,'endMinute':23*60+50,'location':'Room 112','courseId':cid})
        # a real, signed payment confirmation (monthly plan)
        chk = await api(sctx,'POST','/api/payments/checkout',{'planCode':'MONTHLY'}); raw = json.dumps({'externalRef':chk['externalRef'],'status':'SUCCEEDED','amountCents':chk['amountCents'],'currency':chk['currency']}); ts = int(time.time())
        sig = hmac.new(WH.encode(), f'{ts}.{raw}'.encode(), hashlib.sha256).hexdigest()
        await sctx.request.fetch(BASE+'/api/payments/webhook', method='POST', headers={'Content-Type':'application/json','x-julie-timestamp':str(ts),'x-julie-signature':sig}, data=raw)
        for sub in ('dashboard','courses','tutor','timetable','progress','profile','plans','settings','news'):
            await s.goto(BASE+f"/#/{'' if sub=='dashboard' else sub}"); await s.reload(); await s.wait_for_selector('main h1, main h2'); await s.wait_for_timeout(700)
            await s.screenshot(path=f'/tmp/shots/stu-{sub}.png')
        # Teacher
        tctx, t = await login(b, 'teacher@example.test'); await t.goto(BASE+'/#/teach'); await t.wait_for_selector('h1:has-text("Teaching")'); await t.wait_for_selector('text=1 student'); await t.wait_for_timeout(300); await t.screenshot(path='/tmp/shots/role-teacher.png')
        # Developer: app, key attached to it, three API calls, a release
        dctx, d = await login(b, 'developer@example.test')
        app = await api(dctx,'POST','/api/developer/apps',{'name':'Julie Reporting API','environment':'PRODUCTION'}); await api(dctx,'POST','/api/developer/apps',{'name':'Julie Mobile Client','environment':'STAGING'})
        k = await api(dctx,'POST','/api/developer/keys',{'name':'Reporting key','scopes':['courses:read'],'appId':app['id']})
        for _ in range(7): await dctx.request.fetch(BASE+'/api/v1/courses', headers={'Authorization':'Bearer '+k['key']})
        await api(dctx,'POST','/api/releases',{'version':'1.0.0','notes':'First release'}); await api(dctx,'POST','/api/releases',{'version':'1.1.0','notes':'Progress and badges'})
        await d.goto(BASE+'/#/developer'); await d.reload(); await d.wait_for_selector('text=My Applications'); await d.wait_for_selector('text=Julie Reporting API'); await d.wait_for_timeout(500); await d.screenshot(path='/tmp/shots/role-developer.png', full_page=True)
        # Admin overview
        actx, a = await login(b, 'admin@example.test'); await a.goto(BASE+'/#/admin'); await a.reload(); await a.wait_for_selector('text=Total Users'); await a.wait_for_selector('text=Recent Activities'); await a.wait_for_timeout(500)
        await a.screenshot(path='/tmp/shots/role-admin.png', full_page=True)
        await b.close(); print('ROLE SHOTS OK')
asyncio.run(main())
