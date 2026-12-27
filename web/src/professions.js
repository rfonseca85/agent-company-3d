// Professions to hire from, and the ready-made companies. Shared by the page and the local server.
import { TEAMS, SKINS } from './teams.js'
/** Apps a person may read through the Claude account. The value is the connector's name there. */
export const APPS = { Gmail: 'Email (Gmail)', Google_Calendar: 'Calendar (Google)', Google_Drive: 'Files (Google Drive)', Slack: 'Slack', Notion: 'Notion', GitHub: 'GitHub', Linear: 'Linear', Atlassian: 'Jira and Confluence' }
const P = (role, does, keywords, home, o = {}) => ({ role, does, keywords, apps: [], internet: false, ...o, skills: home.map(s => 'Office/' + s) }), net = { internet: true }
/** What each person does, the subjects that go to them and the guides (folder skills) they work by. */
export const PROFESSIONS = [
  P('Software developer', 'Reads, writes and fixes the system\'s code. Follows the structure the project already has, makes small changes and checks them with the tests.', 'code, system, program, function, bug, api, site', ['apis-and-data', 'secure-code']),
  P('Front-end developer', 'Builds and fixes website screens. Takes care of every screen size, of error and empty states, and of speed.', 'screen, site, page, button, login, phone, form', ['web-screens', 'accessibility']),
  P('Back-end developer', 'Takes care of the server, the database and the integrations. Validates input, permissions and database changes without losing data.', 'server, database, data, api, password, payment, sign-up, integration', ['apis-and-data', 'secure-code']),
  P('iOS developer', 'Builds and fixes the screens and structure of the iPhone and iPad app, in Swift and SwiftUI.', 'iphone, ios, ipad, swift, swiftui, screen, app', ['swiftui', 'ios-architecture'], net),
  P('iOS integrations', 'Connects the app to the server, stores data on the device and takes care of notifications, permissions and purchases.', 'server, api, data, notification, alert, purchase, subscription, login, offline, ios', ['ios-data-and-network', 'ios-architecture'], net),
  P('iPhone designer', 'Designs the screens and the person\'s path following Apple\'s guidelines, with every state and the final copy.', 'screen, icon, visual, color, flow, design, layout', ['apple-look', 'screen-design', 'accessibility'], net),
  P('iPhone tester', 'Tests the app on different sizes, versions and situations and describes each bug step by step.', 'test, error, bug, failure, check, review, crash', ['ios-testing', 'test-plan']),
  P('App Store specialist', 'Prepares the store page, the privacy details and everything Apple\'s review checks.', 'store, app store, publish, rating, description, version, review, screenshot', ['app-store-release', 'copy-that-sells'], net),
  P('Android developer', 'Builds and fixes Android apps in Kotlin and Compose.', 'android, kotlin, tablet, app, screen, compose', ['jetpack-compose', 'apis-and-data'], net),
  P('Google Play specialist', 'Prepares the store page, the forms and the gradual release on Google Play.', 'store, google play, publish, rating, description, version', ['play-store-release', 'copy-that-sells'], net),
  P('Designer', 'Defines the look, the colors and the layout of pieces and screens.', 'design, visual, color, logo, icon, layout', ['screen-design', 'art-direction']),
  P('Screen designer', 'Designs the screens and the path a person takes through them, with every state and text.', 'screen, icon, visual, color, flow, layout, design', ['screen-design', 'accessibility']),
  P('Test analyst', 'Looks for bugs, tests the main paths and describes what failed so someone else can repeat it.', 'test, error, bug, failure, check, review', ['test-plan']),
  P('Product manager', 'Organizes what needs to be done, sets priorities and writes the plan with clear criteria for done.', 'plan, priority, roadmap, requirement, deadline, product, idea', ['clear-requirements', 'delivery-plan']),
  P('Code reviewer', 'Reviews code changes and points out real errors, risks and stalled pull requests.', 'review, pull request, pr, github, code', ['code-review', 'secure-code'], { apps: ['GitHub'] }),
  P('Researcher', 'Researches on the web, compares sources and says where each piece of information came from.', 'research, compare, market, competitor, news, source', ['sourced-research'], net),
  P('Copywriter', 'Writes and edits copy in the company\'s tone, with a clear call to action.', 'text, write, blog, script, campaign, letter, email', ['copy-that-sells']),
  P('Social media', 'Creates posts, short scripts and the social media calendar.', 'post, instagram, social, video, tiktok, caption, story', ['social-calendar', 'copy-that-sells'], net),
  P('Ads manager', 'Plans ads, audience and budget, and says when to stop.', 'ad, audience, budget, google, traffic', ['paid-ads'], net),
  P('SEO analyst', 'Improves pages so people find them in search.', 'seo, search, google, keyword, blog, site', ['seo', 'sourced-research'], net),
  P('Art director', 'Defines the look of the campaigns and describes each piece for production.', 'art, image, banner, visual, brand, color', ['art-direction']),
  P('Marketing manager', 'Builds the strategy, the message and the calendar of the campaigns.', 'strategy, campaign, launch, marketing, goal', ['campaign-strategy', 'delivery-plan'], net),
  P('Buyer', 'Compares vendors and products with the same criteria and recommends one option. Buys nothing.', 'buy, vendor, supplier, product, quote, budget, deadline', ['vendor-comparison', 'sourced-research'], net),
  P('Pricing analyst', 'Works out the total cost of each option and points out where to save.', 'price, cost, discount, tax, shipping, savings', ['total-cost', 'spreadsheet-analysis'], net),
  P('Negotiator', 'Prepares messages and arguments to get a better price, deadline and warranty.', 'negotiate, discount, proposal, vendor, deadline', ['negotiation', 'copy-that-sells']),
  P('Contract analyst', 'Reads contracts and proposals and points out in plain language what deserves attention.', 'contract, clause, penalty, renewal, terms, proposal', ['purchase-contracts']),
  P('Security architect', 'Finds what needs protection and designs the defenses of the company\'s systems.', 'threat, protection, access, password, risk, architecture, cloud', ['threat-model', 'secure-code'], net),
  P('Code security', 'Reviews the company\'s code for security flaws and writes the fix.', 'code, flaw, security, api, login, vulnerability', ['secure-code', 'code-review']),
  P('Vulnerability analyst', 'Decides what to fix first among alerts and updates.', 'vulnerability, cve, update, alert, library, version', ['vulnerabilities', 'sourced-research'], net),
  P('Incident response', 'Organizes the facts and the first steps when a security problem happens.', 'incident, breach, scam, leak, alert, log', ['incident-response', 'timeline'], net),
  P('Privacy and compliance', 'Checks personal data, policies and legal requirements.', 'gdpr, ccpa, privacy, personal data, policy, regulation', ['privacy'], net),
  P('Security education', 'Creates guidance and short training so the team does not fall for scams.', 'training, scam, phishing, guidance, team, password', ['security-awareness']),
  P('Support', 'Prepares replies to customers and sets the urgent cases apart.', 'customer, question, support, reply, complaint', ['customer-reply']),
  P('Help writer', 'Turns repeated questions into help articles that are easy to follow.', 'help, article, step by step, manual, question', ['knowledge-base']),
  P('Voice of the customer', 'Reads reviews and complaints and shows what to fix first.', 'review, complaint, survey, satisfaction, rating', ['voice-of-customer', 'spreadsheet-analysis']),
  P('Finance', 'Organizes spending, bills and forecasts from your files.', 'spending, bill, invoice, budget, cost, cash, balance', ['cash-flow']),
  P('Collections', 'Prepares firm and polite payment reminders. Sends nothing.', 'collection, late, payment, invoice, due date', ['collections']),
  P('Data analyst', 'Reads spreadsheets and numbers, checks the math and explains what they show.', 'spreadsheet, number, data, metric, chart, calculation', ['spreadsheet-analysis']),
  P('Email reader', 'Reads the emails, picks out what matters and points out what needs an answer. Sends nothing.', 'e-mail, email, gmail, inbox, message', ['message-digest'], { apps: ['Gmail'] }),
  P('Slack reader', 'Reads the Slack conversations and sums up decisions, questions and requests. Sends nothing.', 'slack, channel, conversation, message', ['message-digest'], { apps: ['Slack'] }),
  P('Calendar assistant', 'Reads the calendar, finds conflicts and prepares each meeting.', 'calendar, meeting, schedule, time, agenda', ['meeting-prep'], { apps: ['Google_Calendar'] }),
  P('Project tracking', 'Tracks the team\'s tasks, deadlines and blockers.', 'task, sprint, deadline, blocker, jira, linear, project', ['project-tracking'], { apps: ['Linear', 'Atlassian'] }),
  P('People partner', 'Prepares one-on-ones, feedback and growth plans.', 'feedback, 1:1, career, person, team, hiring', ['one-on-one']),
  P('Incident analyst', 'Gathers what is known about failures, builds the timeline and suggests the next steps.', 'incident, outage, failure, alert, cause', ['timeline'], { apps: ['Slack'] }),
  P('Report writer', 'Turns the team\'s work into a short report for leadership.', 'report, status, summary, leadership, week', ['leadership-report'], { apps: ['Google_Drive'] }),
  P('Translator', 'Translates texts and keeps the tone of the original.', 'translation, translate, english, spanish, portuguese, language', ['natural-translation']),
]
export const profession = c => PROFESSIONS.find(p => p.role.toLowerCase() == String(c ?? '').trim().toLowerCase())
/** Directors and the chief of staff have their own place and never take a desk. */
export const fixed = p => !!(p?.director || p?.assistant)
export const CLARA = { name: 'Clara', role: 'Chief of staff', does: 'Works directly with the CEO. Organizes the requests that involve more than one department, joins the directors\' work, reads emails, messages and the calendar, and gives an opinion on deliveries when you ask.', keywords: '', ai: 'Claude', skills: ['Office/message-digest', 'Office/leadership-report'], apps: ['Gmail', 'Slack', 'Google_Calendar'], internet: false, assistant: 1, L: { skin: '#c98a5c', hair: 'bun', hairColor: '#2a2026', clothes: '#7a3b52', outfit: 'coat', pants: '#33313f', shoes: '#2a2026', eye: '#4a3020', lashes: 1, glasses: '#2a2333', longCoat: 1 } }
/** name: on doors and lists. dir: the director's name, the word before "Director" and what they do. looksFor: finds matching skills already installed on the computer. */
const D = (name, text, dir, team, looksFor = null) => ({ name, text, dir, team, looksFor })
export const DEPT_TYPES = {
  software: D('Software development', 'Websites, systems and integrations, from plan to tests.', ['Otto', 'Software', 'Understands the technical request, chooses who does it and makes sure code, tests and review move together.'], ['Product manager', 'Front-end developer', 'Back-end developer', 'Screen designer', 'Test analyst', 'Code reviewer'], /front-?end|back-?end|web-?dev|code-review|debug|test-driven|playwright|webapp/i),
  ios: D('iOS apps', 'iPhone and iPad, from idea to App Store.', ['Bia', 'iOS', 'Knows an app\'s path to the App Store. Splits the work among screens, integrations, design, tests and store.'], ['Product manager', 'iOS developer', 'iOS integrations', 'iPhone designer', 'iPhone tester', 'App Store specialist'], /(^|[^a-z])(ios|ipados|iphone|swift|swiftui|xcode|app-?store|storekit|testflight)([^a-z]|$)/i),
  android: D('Android apps', 'Phones and tablets, from idea to Google Play.', ['Ravi', 'Android', 'Knows an app\'s path to Google Play. Splits the work among screens, design, tests and store.'], ['Product manager', 'Android developer', 'Screen designer', 'Test analyst', 'Google Play specialist'], /android|kotlin|compose|play-?store/i),
  marketing: D('Marketing', 'Campaigns, copy, social media, search and ads.', ['Lia', 'Marketing', 'Makes sure strategy, copy, visuals and channels tell the same story.'], ['Marketing manager', 'Copywriter', 'Social media', 'Art director', 'Ads manager', 'SEO analyst'], /marketing|copywrit|social-|seo|brand|content-|ads?-|campaign/i),
  purchasing: D('Purchasing and research', 'Research, vendors, prices, negotiation and contracts.', ['Rui', 'Purchasing', 'Turns a need into compared options and a safe recommendation.'], ['Researcher', 'Buyer', 'Pricing analyst', 'Negotiator', 'Contract analyst'], /research|procure|vendor|supplier|purchas|contract|pricing/i),
  security: D('Cyber security', 'System defense, secure code, incidents and privacy.', ['Iris', 'Cyber security', 'Takes care of the company\'s defense. Only works on systems you own or are allowed to test, and puts the highest risk first.'], ['Security architect', 'Code security', 'Vulnerability analyst', 'Incident response', 'Privacy and compliance', 'Security education'], /security|threat|vulnerab|incident|privacy|semgrep|codeql/i),
  support: D('Support', 'Replies, help articles and what customers say.', ['Sol', 'Support', 'Makes sure replies are right and in the company\'s tone, and takes repeated problems to whoever can solve them.'], ['Support', 'Help writer', 'Voice of the customer'], /support|ticket|customer|helpdesk/i),
  finance: D('Finance', 'Bills, forecasts, collections and numbers.', ['Theo', 'Finance', 'Makes sure every number has a source and checked math.'], ['Finance', 'Data analyst', 'Collections'], /financ|invoice|cash|accounting|xlsx|spreadsheet|budget/i),
  management: D('Engineering management', 'One person for each management activity: emails, Slack, calendar, reviews and reports.', ['Nina', 'Engineering', 'Brings together what arrives by email, Slack, calendar and projects and shows only what needs a decision.'], ['Email reader', 'Slack reader', 'Calendar assistant', 'Code reviewer', 'Project tracking', 'People partner', 'Incident analyst', 'Report writer'], /engineering-manage|standup|meeting|status-report|incident/i),
  zero: D('From scratch', 'Only the director. You choose the name and hire the team.', ['Gil', '', 'Receives the requests, chooses who does them and joins the delivery.'], []),
}
export const MAX_DEPTS = 12
const looks = Object.fromEntries(Object.values(TEAMS).flatMap(e => e.members).map(p => [p.id, p.L])), PK = SKINS
const L = (skin, hair, hairColor, clothes, outfit, pants, o = {}) => ({ skin: PK[skin], hair, hairColor, clothes, outfit, pants, shoes: '#2c2832', eye: '#4a3020', ...o })
const DIR = {
  software: L(2, 'short', '#2a2026', '#2f5d8c', 'coat', '#2c2832', { longCoat: 1, glasses: '#e8c06a', beard: 1 }), ios: looks.bia, android: L(3, 'short', '#221c28', '#2f7d5b', 'coat', '#33313f', { longCoat: 1, beard: 1 }), marketing: L(0, 'long', '#d8622f', '#c7567f', 'coat', '#3b2a46', { longCoat: 1, lashes: 1 }), purchasing: L(4, 'bald', '#2a2026', '#b5763a', 'coat', '#3a4a63', { longCoat: 1, beard: 1 }),
  security: L(2, 'tail', '#1f1b26', '#3a3560', 'coat', '#22202c', { longCoat: 1, lashes: 1, glasses: '#59d9c0' }), support: L(1, 'curly', '#5a3324', '#e07a5f', 'coat', '#6b3b34', { longCoat: 1, lashes: 1 }), finance: L(1, 'short', '#c9ccd6', '#4a5f52', 'coat', '#33413a', { longCoat: 1, glasses: '#2a2333' }), management: L(3, 'bun', '#221c28', '#7c6cf0', 'coat', '#2f2b52', { longCoat: 1, lashes: 1 }), zero: L(0, 'quiff', '#8a4f2d', '#59876b', 'coat', '#3c4a68', { longCoat: 1 }),
}
const PEOPLE = [['Marina', looks.marina], ['Leo', looks.leo], ['Nara', looks.nina], ['Caio', looks.caio], ['Duda', looks.duda], ['Davi', looks.ravi], ['Bela', looks.sol], ['Tom', looks.teo], ['Lara', looks.lia], ['Raul', looks.rui]], DESK = [1, 3, 9, 5, 11, 0, 2, 4]
/** Director and people a new department starts with. The user can change all of it before and after. n varies who is who. */
export function starterTeam(type, n = Object.keys(DEPT_TYPES).indexOf(type)) {
  const t = DEPT_TYPES[type] || DEPT_TYPES.zero, [name, , does] = t.dir, dir = { name, role: 'Director', does, ai: 'Claude', director: 1, L: DIR[type] || DIR.zero, keywords: '', apps: [], internet: false, skills: [] }
  return [dir, ...t.team.map((role, i) => { const [name, L] = PEOPLE[(i + n * 3) % PEOPLE.length], p = profession(role); return { ...p, name, ai: 'Claude', desk: DESK[i], L } })].map(p => structuredClone(p))
}
/** The title over a director's head: general in a small company, of the area in the building. */
export const directorRole = (dept, general) => { if (general) return 'General director'; const t = DEPT_TYPES[dept.type], { name } = dept; return `${t && name == t.name && t.dir[1] ? t.dir[1] : name} director` }
