// Disposable prototype checks only. One browser launch, all flows, no application API.
import { chromium, expect } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../..', import.meta.url))
const sha = execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()
const target = process.argv.indexOf('--out')
const out = target>=0 ? resolve(process.argv[target+1]) : `/Users/administrator/.local/state/starter-ui-evidence/identity-prototype-${sha}`
const browserPath = process.env.PROTOTYPE_CHROMIUM || '/Users/administrator/Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell'
const base = 'http://127.0.0.1:28186'
const shots=[],results=[],errors=[],requests=[]
await mkdir(out,{recursive:true,mode:0o700})
const browser = await chromium.launch({executablePath:browserPath})
const context = await browser.newContext({viewport:{width:1440,height:1000},locale:'zh-CN',permissions:['clipboard-read','clipboard-write'],reducedMotion:'reduce'})
await context.route('**/*',route=>{
 const url=route.request().url()
 if(!url.startsWith(base+'/')){errors.push(`unexpected network: ${url}`);return route.abort()}
 if(new URL(url).pathname.startsWith('/api'))errors.push(`unexpected API: ${url}`)
 return route.continue()
})
const page=await context.newPage()
page.setDefaultTimeout(6000)
page.on('pageerror',e=>errors.push(`pageerror: ${e.message}`))
page.on('console',m=>{if(m.type()==='error'||(m.type()==='warning'&&m.text().includes('[Vue warn]')))errors.push(`${m.type()}: ${m.text()}`)})
page.on('response',r=>{if(r.status()>=400)errors.push(`HTTP ${r.status()} ${r.url()}`)})
page.on('request',r=>requests.push({method:r.method(),url:r.url()}))
const button=(name,scope=page)=>scope.getByRole('button',{name,exact:true})
const dialog=()=>page.getByRole('dialog').last()
const field=(name,scope=dialog())=>scope.getByLabel(name,{exact:true})
const nav=async name=>page.getByRole('navigation',{name:'主导航'}).getByRole('button',{name,exact:true}).click()
async function fresh(persona='platform',mode='mixed'){
 await page.setViewportSize({width:1440,height:1000})
 await page.goto(base)
 await expect(page.getByRole('heading',{name:'租户',exact:true})).toBeVisible();await expect(page.locator('[data-prototype-revision="slug-drawer-v2"]')).toHaveCount(1)
 if(mode!=='mixed')await page.getByLabel('认证模式',{exact:true}).selectOption(mode)
 if(persona!=='platform')await page.getByLabel('切换身份',{exact:true}).selectOption(persona)
}
async function shot(flow,label,width=1440){
 await page.setViewportSize({width,height:width===390?844:1000})
 await page.waitForTimeout(180)
 const overflow=await page.evaluate(()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth}))
 expect(overflow.scroll,`document overflow at ${label}`).toBeLessThanOrEqual(overflow.client+1)
 expect(overflow.body,`body overflow at ${label}`).toBeLessThanOrEqual(overflow.client+1)
 const file=`${String(shots.length+1).padStart(2,'0')}-${flow}-${label}-${width}.png`
 await page.screenshot({path:join(out,file),fullPage:!(await page.getByRole('dialog').count()),animations:'disabled'})
 shots.push({flow,label,width,file})
}
async function close(){await dialog().getByRole('button',{name:/^(取消|关闭)$/,exact:true}).click();await expect(dialog()).toBeHidden()}
async function saveAssignments(){await button('预览角色分配',dialog()).click();await expect(dialog().getByRole('region',{name:'角色分配影响预览'})).toBeVisible();await button('确认保存分配',dialog()).click()}
async function confirm(){await page.locator('.el-message-box').getByRole('button',{name:'确认',exact:true}).click()}
async function check(name,fn){try{await fn();results.push({name,status:'passed'});console.log(`PASS ${name}`)}catch(e){results.push({name,status:'failed',error:e.message});console.log(`FAIL ${name}: ${e.message}`);await page.screenshot({path:join(out,`failure-${results.length}.png`),fullPage:true}).catch(()=>{})}}
try {
 await check('01 平台与租户切换、显式加入、非管理员无平台入口',async()=>{
  await fresh();await shot('01','platform')
  const t=page.locator('article').filter({has:page.getByRole('heading',{name:'星河工作室',exact:true})})
  await button('指派自己为所有者',t).click();await field('指派原因').fill('协助租户排查，显式进入并保留审计')
  await button('确认指派所有者',dialog()).click();await expect(page.getByRole('status')).toContainText('显式指派')
  await page.getByLabel('当前空间',{exact:true}).selectOption('alpha');await nav('成员');await expect(page.getByText('由平台指派',{exact:true}).first()).toBeVisible();await shot('01','tenant-platform-source')
  await page.getByLabel('当前空间',{exact:true}).selectOption('platform');await expect(page.getByRole('heading',{name:'租户',exact:true})).toBeVisible()
  await page.getByLabel('切换身份',{exact:true}).selectOption('owner');await expect(page.getByLabel('当前空间',{exact:true}).locator('option[value="platform"]')).toHaveCount(0)
  await shot('01','owner-no-platform')
 })
 await check('02 裸账号、复制、刷新空状态、加入后变化及手机',async()=>{
  await fresh('bare','oidc');await expect(page.getByRole('heading',{name:'尚未加入任何租户，请联系管理员'})).toBeVisible()
  await button('复制账号 ID').click();await expect(page.getByRole('status')).toContainText('已复制');expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('00000000-0000-4000-8000-000000000005')
  await button('刷新成员资格').click();await expect(page.getByRole('status')).toContainText('仍未加入')
  await shot('02','bare');await shot('02','bare-mobile',390);await page.setViewportSize({width:1440,height:1000})
  await button('模拟管理员已添加我').click();await expect(page.getByRole('heading',{name:'尚未加入任何租户，请联系管理员'})).toBeVisible();await button('刷新成员资格').click();await expect(page.getByRole('heading',{name:'星河工作室',exact:true})).toBeVisible();await shot('02','joined')
  await fresh('bare','oidc');await button('模拟管理员已添加我').click();await expect(page.getByTestId('membership-checks')).toContainText('0');await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'))});await expect(page.getByTestId('membership-checks')).toContainText('0');await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'))});await expect(page.getByRole('heading',{name:'星河工作室',exact:true})).toBeVisible();await shot('02','joined-on-visible')
 })
 await check('03 开租户slug生成/手改/字符约束/冲突建议、详情复制及内联开户',async()=>{
  await fresh();await expect(page.locator('main article code')).toHaveCount(0);await button('开租户').click();await button('创建租户',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('请填写')
  await field('租户显示名').fill('星河工作室');await expect(field('租户 ID')).toHaveValue(/^tenant-[a-f0-9]{6}$/)
  await field('租户显示名').fill('North Star Studio');await expect(field('租户 ID')).toHaveValue('north-star-studio');await expect(field('租户 ID')).toBeEditable()
  await field('租户 ID').fill('North_Star-Team');await field('租户显示名').fill('新月设计团队');await expect(field('租户 ID')).toHaveValue('North_Star-Team')
  await field('搜索首位所有者').fill('lin@');await button('选择',dialog()).click();await field('租户 ID').fill('bad id');await button('创建租户',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('1–100')
  await field('租户 ID').fill('alpha');await button('创建租户',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('409');await expect(field('租户显示名')).toHaveValue('新月设计团队');await expect(dialog()).toContainText('已选：林澄');await shot('03','slug-conflict-suggestion')
  await button('采用建议 ID',dialog()).click();const slug=await field('租户 ID').inputValue();expect(slug).toMatch(/^alpha-[a-f0-9]{6}$/);await button('创建租户',dialog()).click();await expect(page.getByRole('status')).toContainText('首位所有者')
  const created=page.locator('article').filter({has:page.getByRole('heading',{name:'新月设计团队',exact:true})});await expect(created).not.toContainText(slug);await button('租户详情',created).click();await expect(field('租户 ID')).toHaveAttribute('readonly','');await expect(field('租户 ID')).toHaveValue(slug);await button('复制租户 ID',dialog()).click();expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(slug);await shot('03','tenant-detail-slug');await close()
  await button('开租户').click();await field('租户显示名').fill('本地开户团队');await field('租户 ID').fill('Local_Team-2');await button('当场新建本地账号',dialog()).click()
  await field('显示名').fill('新同事');await field('邮箱（可选）').fill('new@example.test');await field('本地用户名').fill('newcolleague');await field('临时密码').fill('prototype-password-123');await button('创建账号并继续',dialog()).click();await expect(page.getByTestId('temporary-password')).toHaveText('prototype-password-123');await shot('03','created-password-once');await button('继续开租户',dialog()).click()
  await expect(field('租户 ID')).toHaveValue('Local_Team-2');await expect(dialog()).toContainText('新同事');await button('创建租户',dialog()).click();await expect(page.getByRole('status')).toContainText('本地开户团队')
  await page.getByLabel('认证模式',{exact:true}).selectOption('oidc');await button('开租户').click();await expect(button('当场新建本地账号',dialog())).toHaveCount(0);await shot('03','tenant-oidc');await close()
 })
 await check('04 添加成员、全站搜索、已加入、空结果、受限角色、本地开户及手机',async()=>{
  await fresh('owner');await nav('成员');await button('添加成员').click();await button('添加并分配',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('先选择')
  await field('搜索全站账号').fill('wang@');await expect(button('已是成员',dialog())).toBeDisabled()
  await field('搜索全站账号').fill('nobody@');await expect(dialog()).toContainText('没有匹配账号');await shot('04','member-empty')
  await field('搜索全站账号').fill('xu@');await button('选择',dialog()).click();await dialog().getByLabel('只读成员',{exact:true}).check();await shot('04','add-member');await shot('04','add-member-mobile',390)
  await button('添加并分配',dialog()).click();await expect(page.getByRole('status')).toContainText('已添加 许禾')
  await page.setViewportSize({width:1440,height:1000});await button('添加成员').click();await field('搜索全站账号').fill('song@');await button('选择',dialog()).click();await button('添加并分配',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('409');await shot('04','member-unavailable');await close()
  await button('添加成员').click();await button('当场新建本地账号',dialog()).click();await field('显示名').fill('本地团队成员');await field('本地用户名').fill('chenmin');await field('临时密码').fill('prototype-password-123');await button('创建账号并继续',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('用户名已存在')
  await field('本地用户名').fill('localteam');await button('创建账号并继续',dialog()).click();await button('继续添加成员',dialog()).click();await dialog().getByLabel('项目协作者',{exact:true}).check();await button('添加并分配',dialog()).click();await expect(page.getByRole('status')).toContainText('本地团队成员')
  await page.getByLabel('切换身份',{exact:true}).selectOption('admin');await nav('成员');await button('添加成员').click();await expect(dialog().getByLabel('只读成员',{exact:false})).toBeDisabled();await expect(dialog().getByLabel('租户所有者',{exact:false})).toBeDisabled();await shot('04','limited-member-roles');await close()
 })
 await check('05 角色矩阵、依赖提示、影响预览、禁止自身间接提权及手机',async()=>{
  await fresh('owner');await nav('角色与授权');const r=page.locator('article').filter({has:page.getByRole('heading',{name:'项目协作者',exact:true})});await button('编辑矩阵',r).click()
  const y=await Promise.all(['read','create','update','delete'].map(a=>field(`projects.${a}`).boundingBox()));expect(Math.max(...y.map(b=>b.y))-Math.min(...y.map(b=>b.y))).toBeLessThan(2);await field('projects.read').selectOption('none');await expect(dialog().getByRole('status')).toContainText('缺少读取权限');await shot('05','matrix-dependency')
  await field('projects.read').selectOption('own');await field('projects.update').selectOption('tenant');await button('预览影响',dialog()).click();await expect(dialog()).toContainText('顾遥');await expect(dialog()).toContainText('分配暂停');await shot('05','impact-preview');await button('确认保存角色',dialog()).click();await expect(page.getByRole('status')).toContainText('角色已保存')
  await page.getByLabel('切换身份',{exact:true}).selectOption('admin');await nav('角色与授权');await button('新建角色').click();await field('角色名称').fill('有限协作者');const opts=field('projects.read').locator('option[value="tenant"]');await expect(opts).toBeDisabled();await expect(field('projects.create').locator('option[value="tenant"]')).toBeDisabled();await expect(dialog().getByText('可授上限：本矩阵所有业务动作均为「仅自己的」。',{exact:true})).toHaveCount(1);await expect(dialog().locator('.scope-hint')).toHaveCount(0);await expect(dialog().getByText('管理成员',{exact:true})).toBeVisible();const ys=await Promise.all(['read','create','update','delete'].map(a=>field(`projects.${a}`).boundingBox()));expect(Math.max(...ys.map(b=>b.y))-Math.min(...ys.map(b=>b.y))).toBeLessThan(2);await shot('05','matrix-limited');await shot('05','matrix-mobile',390);await dialog().getByText('租户管理权限（范围固定为本租户）',{exact:true}).scrollIntoViewIfNeeded();await shot('05','matrix-mobile-management',390)
  await field('projects.read').selectOption('own');await button('预览影响',dialog()).click();await expect(dialog()).toContainText('影响 0 位成员');await button('确认保存角色',dialog()).click()
  await page.setViewportSize({width:1440,height:1000});const self=page.locator('article').filter({has:page.getByRole('heading',{name:'租户管理员',exact:true})});await button('编辑矩阵',self).click();await expect(field('projects.read')).toBeDisabled();await expect(dialog()).toContainText('你持有此角色');await close()
 })
 await check('06 成员详情、多角色、停启恢复、移除、自身保护、来源与409',async()=>{
  await fresh('owner');await nav('成员');const row=name=>page.locator('article').filter({has:page.getByRole('heading',{name:new RegExp('^'+name)})})
  await button('成员详情',row('林澄')).click();await expect(button('预览角色分配',dialog())).toBeDisabled();await expect(button('移除成员',dialog())).toBeDisabled();await expect(dialog()).toHaveClass(/starter-member-drawer/);await expect(dialog()).toContainText('首次开通');await shot('06','self-and-platform-source');await close()
  await button('成员详情',row('唐岚')).click();await dialog().locator('.prototype-fixture select').selectOption('last-owner');await dialog().getByLabel('租户所有者',{exact:true}).uncheck();await saveAssignments();await expect(dialog().getByRole('alert')).toContainText('409');await shot('06','last-owner-conflict');await close()
  await button('成员详情',row('陈敏')).click();await dialog().getByLabel('项目协作者',{exact:true}).check();await button('预览角色分配',dialog()).click();await expect(dialog().getByRole('region',{name:'角色分配影响预览'})).toContainText('保存后');await shot('06','assignment-drawer-preview');await shot('06','assignment-drawer-mobile',390);await page.setViewportSize({width:1440,height:1000});await button('返回选择',dialog()).click();await expect(dialog().getByLabel('项目协作者',{exact:true})).toBeChecked();await saveAssignments();await expect(page.getByRole('status')).toContainText('角色分配已保存')
  await button('成员详情',row('陈敏')).click();await button('停用成员',dialog()).click();await confirm();await expect(row('陈敏')).toContainText('分配已暂停')
  await button('成员详情',row('陈敏')).click();await expect(dialog().getByLabel('项目协作者',{exact:true})).toBeChecked();await button('启用成员',dialog()).click();await confirm();await expect(page.getByRole('status')).toContainText('保留分配已恢复')
  await button('成员详情',row('王悦')).click();await button('移除成员',dialog()).click();await shot('06','remove-confirmation');await confirm();await expect(row('王悦')).toHaveCount(0)
  await page.getByLabel('切换身份',{exact:true}).selectOption('admin');await nav('成员');await button('成员详情',row('唐岚')).click();await button('停用成员',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('403');await close()
 })
 await check('07 身份提供方、只写secret、测试全状态、热保存、禁改issuer、停用保护',async()=>{
  await fresh();await nav('身份提供方');await expect(button('删除')).toHaveCount(0);await shot('07','provider-list')
  const row=page.locator('article').filter({has:page.getByRole('heading',{name:/企业统一身份/})});await button('编辑',row).click();await expect(field('issuer')).toHaveAttribute('readonly','');await expect(field('client secret')).toHaveValue('');await expect(button('保存',dialog())).toBeEnabled();await field('名称').fill('企业统一身份（名称更新）');await field('变更原因').fill('仅改显示名称');await expect(button('保存',dialog())).toBeEnabled();await shot('07','provider-metadata-no-retest');await button('保存',dialog()).click();await expect(page.getByRole('heading',{name:/企业统一身份（名称更新）/})).toBeVisible()
  await button('新增身份提供方').click();await field('名称').fill('研发统一身份');await field('issuer').fill('https://identity.example.test');await field('client ID').fill('starter-rd');await field('client secret').fill('fake-secret-not-real');await field('变更原因').fill('接入研发团队认证')
  await dialog().getByLabel('原型连接结果',{exact:true}).selectOption('discovery');await button('测试连接',dialog()).click();await expect(dialog().getByRole('status')).toContainText('正在获取');await shot('07','connection-loading');await expect(dialog().getByRole('alert')).toContainText('discovery');await shot('07','discovery-failed');await expect(button('保存',dialog())).toBeDisabled()
  await dialog().getByLabel('原型连接结果',{exact:true}).selectOption('ssrf');await button('测试连接',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('SSRF');await shot('07','ssrf-blocked')
  await dialog().getByLabel('原型连接结果',{exact:true}).selectOption('success');await button('测试连接',dialog()).click();await expect(button('保存',dialog())).toBeEnabled();await shot('07','connection-success')
  await field('名称').fill('研发身份（改名）');await field('变更原因').fill('测试后修改名称与审计原因');await field('显示名声明字段').fill('display_name');await expect(button('保存',dialog())).toBeEnabled();await shot('07','tested-name-change-valid');await field('client ID').fill('starter-rd-v2');await expect(button('保存',dialog())).toBeDisabled();await expect(dialog().getByRole('status')).toContainText('已修改');await button('测试连接',dialog()).click();await expect(button('保存',dialog())).toBeEnabled();await button('保存',dialog()).click();await expect(page.getByRole('status')).toContainText('即时生效');await expect(page.getByRole('heading',{name:/研发身份/})).toBeVisible()
  await button('停用',row).click();await field('停用原因').fill('停用前验证最后登录路径');await dialog().getByLabel('模拟：这是平台管理员最后一种可登录方式',{exact:true}).check();await button('确认停用',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('409');await shot('07','provider-lockout')
  await dialog().getByLabel('模拟：这是平台管理员最后一种可登录方式',{exact:true}).uncheck();await button('确认停用',dialog()).click();await expect(row).toContainText('停用');await expect(page.getByRole('status')).toContainText('绑定保留');await button('测试并启用',row).click();await field('变更原因').fill('恢复服务');await button('测试连接',dialog()).click();await expect(button('保存并启用',dialog())).toBeEnabled();await button('保存并启用',dialog()).click();await expect(row).toContainText('启用')
 })
 await check('08 我的账号、密码校验、mixed关联回调成功/失败/冲突与双provider',async()=>{
  await fresh('admin');await nav('我的账号');await shot('08','my-account-empty');await button('修改密码').click();await field('当前密码').fill('wrong');await button('修改密码并重新登录',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('不正确');await field('当前密码').fill('prototype-old-password');await field('新密码').fill('prototype-new-password');await expect(field('新密码')).toHaveAttribute('type','password');await button('显示新密码',dialog()).click();await expect(field('新密码')).toHaveAttribute('type','text');await button('隐藏新密码',dialog()).click();await expect(field('新密码')).toHaveAttribute('type','password');await field('确认新密码').fill('mismatch');await button('修改密码并重新登录',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('不一致');await field('确认新密码').fill('prototype-new-password');await button('修改密码并重新登录',dialog()).click();await expect(page.getByRole('status')).toContainText('密码已修改')
  await button('添加外部登录').click();await expect(field('选择身份提供方').locator('option')).toHaveCount(2);await field('重新输入本地密码').fill('prototype-password');await field('模拟外部回调').selectOption('failed');await button('验证并模拟外部登录',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('外部验证失败');await shot('08','link-failed')
  await field('模拟外部回调').selectOption('conflict');await button('验证并模拟外部登录',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('409');await shot('08','link-conflict')
  await field('模拟外部回调').selectOption('success');await field('选择身份提供方').selectOption('cloud');await button('验证并模拟外部登录',dialog()).click();await expect(dialog().getByRole('heading',{name:'已添加外部登录'})).toBeVisible();await shot('08','link-success');await button('关闭',dialog()).click();await expect(page.getByText('来源快照：陈敏',{exact:false})).toBeVisible();await shot('08','my-account-bound')
  await page.getByLabel('当前登录方式',{exact:true}).selectOption('external');await expect(button('添加外部登录')).toHaveCount(0);await page.getByLabel('认证模式',{exact:true}).selectOption('oidc');await expect(button('修改密码')).toHaveCount(0)
  await button('退出登录').click();await expect(button('使用 企业统一身份 登录')).toBeVisible();await expect(button('使用 云端账号 登录')).toBeVisible();await shot('08','multi-provider-login')
 })
 await check('08b 首次强改受限状态、错误、成功及普通成员导航',async()=>{
  await fresh('first','local');await expect(page.getByRole('heading',{name:'首次登录，请修改临时密码'})).toBeVisible();await expect(page.getByRole('navigation')).toHaveCount(0);await expect(button('我的账号')).toHaveCount(0);await button('修改密码并重新登录').click();await expect(page.getByRole('alert')).toContainText('当前密码');await shot('08','forced-password')
  await page.getByLabel('当前临时密码',{exact:true}).fill('temporary-password');await page.getByLabel('新密码',{exact:true}).fill('prototype-new-password');await page.getByLabel('确认新密码',{exact:true}).fill('prototype-new-password');await button('修改密码并重新登录').click();await expect(page.getByRole('heading',{name:'我的账号',exact:true})).toBeVisible()
  await page.getByLabel('切换身份',{exact:true}).selectOption('member');await expect(page.getByRole('navigation').getByRole('button',{name:'成员',exact:true})).toHaveCount(0);await expect(page.getByRole('navigation').getByRole('button',{name:'角色与授权',exact:true})).toHaveCount(0);await shot('08','ordinary-member')
 })
 await check('09 平台账号、裸账号搜索、跨租户所有者409、临时密码、解绑与零角色加入',async()=>{
  await fresh();await nav('账号');await shot('09','all-accounts');await page.getByLabel('搜索账号',{exact:true}).fill('nobody@');await expect(page.getByRole('heading',{name:'没有匹配的账号'})).toBeVisible();await shot('09','account-empty')
  await page.getByLabel('搜索账号',{exact:true}).fill('gu@');await button('查看账号').click();await button('停用账号',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('远山研究所');await shot('09','account-owner-handover');await button('关闭',dialog()).click()
  await page.getByLabel('搜索账号',{exact:true}).fill('chen@');await button('查看账号').click();await button('设置临时密码',dialog()).click();await field('临时密码').fill('short');await button('设置临时密码',dialog()).click();await expect(dialog().getByRole('alert')).toContainText('12–72');await field('临时密码').fill('prototype-temporary-password');await shot('09','set-temporary-password');await button('设置临时密码',dialog()).click();await expect(page.getByTestId('temporary-password')).toHaveText('prototype-temporary-password');await button('复制临时密码',dialog()).click();expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('prototype-temporary-password');await shot('09','temporary-password-once');await button('完成',dialog()).click();await expect(page.getByTestId('temporary-password')).toHaveCount(0);await button('查看账号').click();await expect(dialog()).not.toContainText('prototype-temporary-password');await button('设置临时密码',dialog()).click();await expect(field('临时密码')).toHaveValue('');await close()
  await page.getByLabel('搜索账号',{exact:true}).fill('xu@');await button('查看账号').click();await button('解绑',dialog()).click();await confirm();await expect(dialog()).toContainText('Starter 访问已暂停');await expect(page.getByRole('status')).toContainText('已解绑');await shot('09','bare-unlinked');await button('关闭',dialog()).click()
  await page.getByLabel('搜索账号',{exact:true}).fill('zhao@');await button('加入租户').click();await field('指派原因').fill('团队安排，先加入等待租户授权');await button('确认加入',dialog()).click();await expect(page.getByRole('status')).toContainText('未分配角色');await shot('09','platform-add-zero-role')
  await page.getByLabel('认证模式',{exact:true}).selectOption('oidc');await expect(button('新建本地账号')).toHaveCount(0);await button('查看账号').click();await expect(button('设置临时密码',dialog())).toHaveCount(0);await button('关闭',dialog()).click()
 })
 await check('11 内联开户取消保留裸账号、一次密码关闭清空与显示按钮',async()=>{
  await fresh('owner');await nav('成员');await button('添加成员').click();await button('当场新建本地账号',dialog()).click();await field('显示名').fill('取消加入的同事');await field('本地用户名').fill('cancelledjoin');await field('临时密码').fill('prototype-cancel-password');await expect(field('临时密码')).toHaveAttribute('type','password');await button('显示临时密码',dialog()).click();await expect(field('临时密码')).toHaveAttribute('type','text');await button('隐藏临时密码',dialog()).click();await button('创建账号并继续',dialog()).click();await expect(page.getByTestId('temporary-password')).toHaveText('prototype-cancel-password');await close();await expect(page.getByRole('status')).toContainText('保留为裸账号');await expect(page.getByTestId('temporary-password')).toHaveCount(0)
  await button('添加成员').click();await field('搜索全站账号').fill('取消加入');await expect(dialog()).toContainText('尚未加入本租户');await close();await page.getByLabel('切换身份',{exact:true}).selectOption('platform');await nav('账号');await page.getByLabel('搜索账号',{exact:true}).fill('取消加入');const row=page.locator('article').filter({hasText:'取消加入的同事'});await expect(row).toContainText('裸账号');await button('查看账号',row).click();await expect(dialog()).not.toContainText('prototype-cancel-password');await shot('11','cancelled-account-retained');await close()
 })
 await check('10 local/mixed/OIDC入口和纯原型网络边界',async()=>{
  await fresh('owner','local');await nav('我的账号');await expect(button('添加外部登录')).toHaveCount(0);await expect(button('修改密码')).toBeVisible();await button('退出登录').click();await expect(button('模拟本地密码登录')).toBeVisible();await expect(button('使用 企业统一身份 登录')).toHaveCount(0)
  expect(requests.some(r=>new URL(r.url).pathname.startsWith('/api'))).toBe(false)
  await button('重置假数据').click();await page.getByLabel('切换身份',{exact:true}).selectOption('owner');await nav('角色与授权');const editor=page.locator('article').filter({has:page.getByRole('heading',{name:'项目协作者',exact:true})});await button('编辑矩阵',editor).click();await expect(field('projects.update')).toHaveValue('own');await close();expect(errors,'browser console / page / network errors').toEqual([])
 })
} finally {
 await browser.close()
 const summary={sha,prototypeRevision:'slug-drawer-v2',url:base,browserPath,browserVersion:browser.version(),date:new Date().toISOString(),results,screenshots:shots,errors,requestCount:requests.length,apiRequests:requests.filter(r=>new URL(r.url).pathname.startsWith('/api'))}
 await writeFile(join(out,'summary.json'),JSON.stringify(summary,null,2))
 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 await writeFile(join(out,'index.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>身份原型 · 点击证据</title><style>body{font:16px/1.6 system-ui;margin:32px auto;max-width:1200px;padding:0 16px;color:#202e43;background:#f5f7fb}img{max-width:100%;border:1px solid #dfe5ee;border-radius:8px}figure{margin:24px 0;padding:20px;background:white}a{color:#175dc5}nav{display:flex;flex-wrap:wrap;gap:12px}code{overflow-wrap:anywhere}.failed{color:#a32c35}</style><h1>Starter 身份交互原型</h1><p>源码：<code>${sha}</code> · ${escape(summary.date)} · 全部假数据</p><p>${results.filter(r=>r.status==='passed').length}/${results.length} 组通过 · ${shots.length} 张截图 · 浏览器错误 ${errors.length} · <a href="summary.json">完整结果 JSON</a></p><ul>${results.map(r=>`<li class="${r.status}">${escape(r.status+' · '+r.name)} ${r.error?escape(r.error):''}</li>`).join('')}</ul><nav>${[...new Set(shots.map(s=>s.flow))].map(f=>`<a href="#flow-${f}">流程 ${f}</a>`).join('')}</nav>${shots.map((s,i)=>`${i===0||shots[i-1].flow!==s.flow?`<h2 id="flow-${s.flow}">流程 ${s.flow}</h2>`:''}<figure><figcaption>${escape(s.label)} · ${s.width}px · <a href="${s.file}">原图</a></figcaption><a href="${s.file}"><img loading="lazy" src="${s.file}" alt="${escape(s.label)}"></a></figure>`).join('')}</html>`)
 console.log(JSON.stringify({passed:results.filter(r=>r.status==='passed').length,total:results.length,screenshots:shots.length,errors,out,sha},null,2))
 if(results.some(r=>r.status==='failed')||errors.length)process.exitCode=1
}
