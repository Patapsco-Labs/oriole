// Files the tickets in docs/backlog as GitHub issues, one milestone at a time.
//
//   node scripts/file-tickets.mjs 1 2            preview milestones 1 and 2; changes nothing
//   node scripts/file-tickets.mjs 1 2 --create   create them on GitHub
//   node scripts/file-tickets.mjs later          tickets without a milestone
//   node scripts/file-tickets.mjs 1 2 --update   preview issues whose ticket file has changed;
//                                                add --create to rewrite their title and text
//
// Needs the GitHub CLI (gh), signed in. Safe to run again: each issue carries a hidden
// marker with its ticket ID, and tickets that already have an issue are skipped.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const MILESTONES = {
  1: [
    '1. Foundation',
    'A basic Button shows in Storybook with the full colors, fonts and sizes, and a test docs page can show it too.',
  ],
  2: [
    '2. First components',
    'Icon, Panel, Divider, Button, Switch and Collapsible match their design pages.',
  ],
  3: ['3. Docs site', 'The docs site runs, with Button as the first full page.'],
  4: [
    '4. Remaining components',
    'Slider, Tooltip and Menu match their design pages, and each has a docs page.',
  ],
  5: ['5. v0.1.0 release', 'Oriole installs from npm and the docs site is online.'],
}
const LABELS = {
  'size:xs': ['c2e0c6', 'Typo, rename or config'],
  'size:s': ['8fd19e', 'One function or component'],
  'size:m': ['5ebd74', 'A feature in one package'],
  'size:l': ['d4c5f9', 'Crosses packages or has tricky state'],
  'size:xl': ['b60205', 'Split it before anyone builds it'],
  'area:tokens': ['bfd4f2', '@patapsco/tokens'],
  'area:icons': ['bfd4f2', '@patapsco/icons'],
  'area:oriole': ['bfd4f2', '@patapsco/oriole and its docs site'],
  'area:tooling': ['bfd4f2', 'Repo, CI and releases'],
  'ready-for-agent': ['0e8a16', 'Fully specified and ready to build'],
  later: ['ededed', 'Not in a milestone yet'],
}

const fail = (message) => {
  console.error(message)
  process.exit(1)
}
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const run = (command, args, input) =>
  execFileSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    input,
    stdio: ['pipe', 'pipe', 'pipe'],
  })
const gh = (args, input) => run('gh', args, input)

const args = process.argv.slice(2)
const create = args.includes('--create')
const update = args.includes('--update')
const wanted = args.filter((a) => a !== '--create' && a !== '--update')
if (!wanted.length || wanted.some((w) => w !== 'later' && !MILESTONES[w])) {
  fail('Say which milestones to file, for example: node scripts/file-tickets.mjs 1 2')
}

// Read every ticket. IDs look like "v0.1/08"; a bare number in blocked_by means the same folder.
const backlog = 'docs/backlog'
const tickets = new Map()
for (const folder of ['v0.1', 'docs-site']) {
  for (const file of readdirSync(join(root, backlog, folder)).filter((f) =>
    /^\d\d-.*\.md$/.test(f),
  )) {
    const path = `${backlog}/${folder}/${file}`
    const [, head, body] =
      readFileSync(join(root, path), 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ??
      fail(`${path} has no front matter`)
    const field = (name) => head.match(new RegExp(`^${name}:(.*)$`, 'm'))?.[1].trim() ?? ''
    const id = `${folder}/${file.slice(0, 2)}`
    tickets.set(id, {
      id,
      folder,
      path,
      body: body.trim(),
      title: field('title'),
      labels: field('labels').split(',').filter(Boolean),
      milestone: field('milestone'),
      blockers: field('blocked_by')
        .split(/\s+/)
        .filter(Boolean)
        .map((b) => (b.includes('/') ? b : `${folder}/${b}`)),
    })
  }
}
for (const t of tickets.values()) {
  if (t.milestone !== 'later' && !MILESTONES[t.milestone]) fail(`${t.path} has no valid milestone`)
  for (const label of t.labels)
    if (!LABELS[label]) fail(`${t.path} uses an unknown label: ${label}`)
  for (const b of t.blockers) {
    const blocker = tickets.get(b)
    if (!blocker) continue // Its file was deleted after filing. Checked against GitHub below.
    if (blocker.milestone === 'later' ? t.milestone !== 'later' : blocker.milestone > t.milestone) {
      fail(`${t.path} is blocked by ${b}, which comes in a later milestone`)
    }
  }
}

// Order the tickets so that every blocker is filed first.
const order = []
const visit = (id, trail = []) => {
  if (order.includes(id)) return
  if (trail.includes(id)) fail(`Tickets block each other: ${[...trail, id].join(' > ')}`)
  for (const b of tickets.get(id).blockers) if (tickets.has(b)) visit(b, [...trail, id])
  order.push(id)
}
for (const id of tickets.keys()) visit(id)
const selected = order.filter((id) => wanted.includes(tickets.get(id).milestone))

const remote = run('git', ['remote', 'get-url', 'origin']).trim()
const repo =
  remote.match(/github\.com[:/]([^/]+\/[^/]+?)(\.git)?$/)?.[1] ??
  fail(`origin isn't a GitHub repository: ${remote}`)
const issues = new Map()
const filed = new Map()
const milestones = new Set()
const labels = new Set()
let online = true
try {
  for (const issue of JSON.parse(
    gh([
      'issue',
      'list',
      '--repo',
      repo,
      '--state',
      'all',
      '--limit',
      '1000',
      '--json',
      'number,title,body,state',
    ]),
  )) {
    const id = issue.body.match(/<!-- ticket: (\S+) -->/)?.[1]
    if (!id) continue
    issues.set(id, issue.number)
    filed.set(id, issue)
  }
  for (const m of JSON.parse(gh(['api', `repos/${repo}/milestones?state=all&per_page=100`])))
    milestones.add(m.title)
  for (const l of JSON.parse(
    gh(['label', 'list', '--repo', repo, '--limit', '500', '--json', 'name']),
  ))
    labels.add(l.name)
} catch (error) {
  if (create)
    fail(
      `Couldn't read ${repo} with gh. Run "gh auth status" to check you're signed in.\n${error.stderr || error.message}`,
    )
  online = false
}

const blob = (path) => `https://github.com/${repo}/blob/main/${path}`
const nativeBlocking = online && gh(['issue', 'create', '--help']).includes('--blocked-by')
const reference = (id) =>
  issues.has(id) ? `#${issues.get(id)}` : `the ticket “${tickets.get(id)?.title ?? id}”`
const bodyFor = (t, writeBlockers = !nativeBlocking) => {
  let body = t.body
    .replace(
      /^Spec: (.*?) \((docs\/specs\/\S+?\.md)\): \{\{spec:[\w-]+\}\}$/gm,
      (_, name, path) => `Spec: [${name}](${blob(path)})`,
    )
    // Links in a file are relative to it. In an issue they have to be full addresses.
    .replace(
      /\]\((\.\.?\/[^)]+)\)/g,
      (_, link) => `](${blob(normalize(join(dirname(t.path), link)))})`,
    )
    .replace(
      / · Picture: \[[^\]]*\]\((\S+?\.png)\)(.*)$/gm,
      (_, src, rest) => `${rest}\n\n![Design](${src}?raw=true)`,
    )
    // Ticket numbers mean nothing on GitHub, so point at the issue instead.
    .replace(/(v0\.1 )?\b([Tt])ickets? (\d\d)(?: and (\d\d))?/g, (_, other, initial, a, b) => {
      const folder = other ? 'v0.1' : t.folder
      const text = [a, b]
        .filter(Boolean)
        .map((n) =>
          tickets.has(`${folder}/${n}`) || issues.has(`${folder}/${n}`)
            ? reference(`${folder}/${n}`)
            : `ticket ${n}`,
        )
      const joined = text.join(' and ')
      return initial === 'T' ? joined[0].toUpperCase() + joined.slice(1) : joined
    })
  // A bare @name would notify whoever owns it on GitHub. Package names go in code marks.
  body = body
    .split(/(`[^`\n]*`)/)
    .map((part, i) => (i % 2 ? part : part.replace(/@[\w-]+(\/[\w-]+)?/g, '`$&`')))
    .join('')
  if (writeBlockers && t.blockers.length)
    body = `Blocked by: ${t.blockers.map(reference).join(', ')}\n\n${body}`
  return `${body}\n\n<!-- ticket: ${t.id} -->\n`
}

console.log(
  `Repository: ${repo}${online ? '' : ' (not signed in to gh, so this preview can’t see existing issues)'}\n`,
)
for (const id of selected) {
  const t = tickets.get(id)
  if (issues.has(id)) continue
  const outside = t.blockers.filter((b) => !issues.has(b) && !selected.includes(b))
  if (!outside.length) continue
  const message = `${id} is blocked by ${outside.join(', ')}, which has no issue yet. File that milestone first, or add it to this command.`
  if (online) fail(message)
  console.log(`Check: ${message}`)
}

if (create) {
  try {
    gh(['api', `repos/${repo}/contents/docs/design/README.md?ref=main`])
  } catch {
    fail(
      'docs/ isn’t on GitHub’s main branch yet, so links in the issues wouldn’t open. Push first.',
    )
  }
  const needed = new Set(
    selected
      .filter((id) => !issues.has(id))
      .flatMap((id) => [
        ...tickets.get(id).labels,
        ...(tickets.get(id).milestone === 'later' ? ['later'] : []),
      ]),
  )
  for (const name of needed) {
    if (!labels.has(name))
      gh([
        'label',
        'create',
        name,
        '--repo',
        repo,
        '--color',
        LABELS[name][0],
        '--description',
        LABELS[name][1],
      ])
  }
}

let last
for (const id of selected.sort((a, b) =>
  tickets.get(a).milestone.localeCompare(tickets.get(b).milestone),
)) {
  const t = tickets.get(id)
  const [milestone, description] = MILESTONES[t.milestone] ?? []
  if (t.milestone !== last)
    console.log(milestone ? `${milestone}: ${description}` : 'Later: no milestone')
  last = t.milestone
  if (issues.has(id)) {
    const issue = filed.get(id)
    // Keep the blockers written in the text if that is how the issue was first filed.
    const body = bodyFor(t, issue?.body.startsWith('Blocked by:'))
    const clean = (text) => text.replaceAll('\r\n', '\n').trim()
    const same = !issue || (clean(issue.body) === clean(body) && issue.title === t.title)
    if (!update || same || issue.state !== 'OPEN') {
      const why =
        issue?.state === 'OPEN' ? (same ? '' : ', but the ticket file has changed') : ' (closed)'
      console.log(`  skip    ${id}  already #${issues.get(id)}${why}`)
      continue
    }
    if (create) {
      const number = String(issue.number)
      gh(['issue', 'edit', number, '--repo', repo, '--title', t.title, '--body-file', '-'], body)
    }
    console.log(`  ${create ? 'updated' : 'update '} ${id}  #${issue.number}  ${t.title}`)
    continue
  }
  const names = [...t.labels, ...(milestone ? [] : ['later'])]
  if (!create) {
    const by = t.blockers.map((b) => (issues.has(b) ? `#${issues.get(b)}` : b)).join(', ')
    console.log(
      `  create  ${id}  ${t.title}  [${names.join(', ')}]${by ? `  blocked by ${by}` : ''}`,
    )
    continue
  }
  if (milestone && !milestones.has(milestone)) {
    gh([
      'api',
      `repos/${repo}/milestones`,
      '-f',
      `title=${milestone}`,
      '-f',
      `description=${description}`,
    ])
    milestones.add(milestone)
  }
  const command = [
    'issue',
    'create',
    '--repo',
    repo,
    '--title',
    t.title,
    '--body-file',
    '-',
    ...names.flatMap((n) => ['--label', n]),
  ]
  if (milestone) command.push('--milestone', milestone)
  if (nativeBlocking && t.blockers.length)
    command.push('--blocked-by', t.blockers.map((b) => issues.get(b)).join(','))
  let number
  try {
    number = gh(command, bodyFor(t)).match(/\/issues\/(\d+)/)?.[1]
  } catch (error) {
    fail(
      `Stopped at ${id}: ${error.stderr || error.message}\nRun the same command again to carry on from here.`,
    )
  }
  issues.set(id, Number(number))
  console.log(`  created ${id}  #${number}  ${t.title}`)
}
if (!create) console.log('\nThis was a preview. Add --create to make these changes.')
