const owner = 'princecherry9905';
const profile = 'https://github.com/' + owner;
const api = 'https://api.github.com';
const $ = id => document.getElementById(id);
const date = value => new Intl.DateTimeFormat('en', {year:'numeric', month:'short', day:'numeric', timeZone:'UTC'}).format(new Date(value));
const number = value => value.toLocaleString();
const featured = new Map();
let repos = [], snapshot, shown = 6, source = '';

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function external(label, url) {
  const a = el('a', label);
  if (!/^https?:\/\//i.test(url || '')) return a;
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
async function json(url) {
  const r = await fetch(url, {signal:AbortSignal.timeout(12000)});
  if (!r.ok) throw Error('Unavailable: ' + r.status);
  return r.json();
}
function box(title, wide = false) {
  const node = el('div', undefined, wide ? 'box wide' : 'box');
  node.append(el('h3', title));
  return node;
}
function demo(repo) {
  // Fork homepages commonly identify an upstream product or its documentation.
  return !repo.fork && /^https?:\/\//i.test(repo.homepage || '') ? repo.homepage : null;
}
function tags(repo) {
  return [...new Set([...Object.keys(repo.languages || {}), repo.language, ...(repo.topics || []), ...(featured.get(repo.name)?.stack || [])].filter(Boolean))];
}
let detailRequest = 0;
async function details(repo) {
  const request = ++detailRequest;
  const body = $('detail-body'), info = featured.get(repo.name);
  const dl = el('dl');
  for (const [key, value] of [
    ['Repository',repo.full_name], ['Created',date(repo.created_at)], ['Last updated',date(repo.updated_at)],
    ['Languages',Object.keys(repo.languages || {}).join(', ') || repo.language || 'No language data'],
    ['Topics',repo.topics?.join(', ') || 'No topics listed'], ['Stars / Forks',repo.stargazers_count+' / '+repo.forks_count]
  ]) dl.append(el('dt', key),el('dd', value));
  body.replaceChildren(el('h3',info?.name || repo.name),el('p',info?.long || repo.description || 'No repository description provided.'),dl,external('GitHub Source Code ↗',repo.html_url));
  if (demo(repo)) body.append(' · ', external('Live Demo ↗',demo(repo)));
  else if (repo.fork && repo.homepage) body.append(' · ',external('Upstream website ↗',repo.homepage));
  $('detail').showModal();
  // Opening a project fetches its latest complete language breakdown.
  const languageRow = dl.querySelectorAll('dd')[3];
  try {
    const breakdown = await json(api + '/repos/' + repo.full_name + '/languages');
    if (request !== detailRequest) return;
    repo.languages = breakdown;
    languageRow.textContent = Object.keys(breakdown).join(', ') || 'No language data reported';
  } catch {
    languageRow.title = 'Live language data unavailable. Showing the last available information.';
  }
}
function card(repo) {
  const info = featured.get(repo.name), node = el('article',undefined,'card');
  const label = repo.fork ? 'Fork' : info?.tag || 'Original repository';
  const pills = el('div',undefined,'tags');
  for (const tag of tags(repo)) pills.append(el('span',tag,'tag'));
  const meta = el('div',undefined,'meta');
  meta.append(el('span','★ '+repo.stargazers_count+' stars'),el('span',repo.forks_count+' forks'));
  const actions = el('div',undefined,'card-foot'), view = el('button','View Project');
  view.onclick = () => details(repo);
  actions.append(view,external('GitHub Source Code ↗',repo.html_url));
  if (demo(repo)) actions.append(external('Live Demo ↗',demo(repo)));
  node.append(el('small',label),el('h3',info?.name || repo.name));
  if (info && info.name !== repo.name) node.append(el('small',repo.name));
  node.append(el('p',repo.description || info?.desc || 'No description on GitHub.'), pills, meta,
    el('small','Created '+date(repo.created_at)+' · Updated '+date(repo.updated_at)),actions);
  return node;
}
function renderProjects() {
  const query = $('search').value.trim().toLowerCase(), scope = $('scope').value;
  const matches = repos.filter(r => (scope === 'all' || r.fork === (scope === 'fork')) &&
    [r.name, r.description, featured.get(r.name)?.name, ...tags(r)].join(' ').toLowerCase().includes(query));
  $('cards').replaceChildren(...matches.slice(0,shown).map(card));
  $('project-status').textContent = matches.length+' matching repositories · '+source;
  if (!matches.length) $('cards').append(el('p','No matching repositories.'));
  $('more').hidden = matches.length <= shown;
}
function setRepos(list, label) {
  source = label;
  const order = [...featured.keys()];
  function rank(r) { return featured.has(r.name) ? order.indexOf(r.name) : order.length; }
  repos = list.sort((a,b) => rank(a)-rank(b) || b.updated_at.localeCompare(a.updated_at));
  renderProjects();
  const measures = [[repos.length,'Public repositories'],[repos.reduce((n,r)=>n+r.stargazers_count,0),'Stars across repositories'],[repos.reduce((n,r)=>n+r.forks_count,0),'Forks across repositories']];
  $('metrics').replaceChildren(...measures.map(([n,label]) => {
    const item=el('div');item.append(el('strong',number(n)),el('small',label));return item;
  }));
}
async function refreshRepos() {
  let all = [];
  for (let page=1;;page++) {
    const rows = await json(api+'/users/'+owner+'/repos?type=owner&per_page=100&page='+page);
    all.push(...rows);
    if (rows.length < 100) break;
  }
  const cached = new Map((snapshot?.repos || []).map(r=>[r.name,r]));
  setRepos(all.map(r=>({...r,languages:cached.get(r.name)?.languages})), 'Live GitHub repository data');
}
function calendarPanel(calendar) {
  const panel = box('Contribution calendar',true);
  const days = calendar.weeks.flatMap(w=>w.contributionDays);
  const grid = el('div',undefined,'heat'), scroll = el('div',undefined,'scroll');
  grid.setAttribute('role','img');
  grid.setAttribute('aria-label',number(calendar.totalContributions)+' contributions from '+days[0].date+' to '+days.at(-1).date);
  const months = new Map();
  for (const d of days) {
    const n = d.contributionCount, tone = n>=10?4:n>=5?3:n>=2?2:n?1:0;
    const cell = el('span',undefined,'day tone'+tone);
    if (d===days[0]) cell.style.gridRowStart = String(1+new Date(d.date+'T12:00:00Z').getUTCDay());
    cell.title = d.date+' · '+n+' contributions';
    grid.append(cell);
    const month = d.date.slice(0,7);
    months.set(month,(months.get(month)||0)+n);
  }
  scroll.append(grid);
  panel.append(el('p',number(calendar.totalContributions)+' GitHub contributions · '+date(days[0].date)+' – '+date(days.at(-1).date)),scroll,
    el('small','Daily contributions · darker to lighter: 0, 1, 2–4, 5–9, 10+'));
  const summary=el('details'),bars=el('div',undefined,'bars');
  const peak=Math.max(1,...months.values());
  for (const [month,n] of months) {
    const bar=el('span');bar.style.height=(n/peak*100)+'%';bar.title=month+' · '+n;bars.append(bar);
  }
  summary.append(el('summary','Monthly contribution totals'),el('p',[...months].map(([m,n])=>m+': '+n).join(' · ')));
  const axis=el('div',undefined,'axis');
  axis.append(el('small',[...months.keys()][0]),el('small',[...months.keys()].at(-1)));
  panel.append(el('p','Contributions by month'),bars,axis,summary);
  return panel;
}
function analytics(data) {
  const languages = box('Most-used languages'), bytes = new Map();
  for (const r of data.repos.filter(r=>!r.fork)) for (const [lang,n] of Object.entries(r.languages)) bytes.set(lang,(bytes.get(lang)||0)+n);
  const total = [...bytes.values()].reduce((n,v)=>n+v,0), list = el('ul',undefined,'rows');
  for (const [lang,n] of [...bytes].sort((a,b)=>b[1]-a[1]).slice(0,6)) list.append(el('li',lang+' · '+(100*n/total).toFixed(1)+'%'));
  languages.append(el('p','Share of code bytes in original public repositories.'),list);
  const feed=box('Recent public activity'), rows=el('ul',undefined,'rows');
  for (const e of data.activity.slice(0,6)) {
    const row=el('li'), action=e.type.replace(/Event$/,'').replace(/([a-z])([A-Z])/g,'$1 $2');
    row.append(external(e.repo,e.url || 'https://github.com/'+e.repo),el('small',action+' · '+date(e.date)));rows.append(row);
  }
  feed.append(rows);
  if (!rows.children.length) feed.append(el('p','GitHub returned no recent public events.'));
  $('analytics').replaceChildren(calendarPanel(data.calendar),languages,feed,el('small','Activity snapshot · '+date(data.updated),'wide'));
}
function historySection(data) {
  const area=el('div',undefined,'history');
  const upstream=[...new Set([...data.prs,...data.issues].map(r=>r.repo))].sort();
  const merged=data.prs.filter(r=>r.merged);
  area.append(el('p',data.prs.length+' authored pull requests · '+merged.length+' merged · '+upstream.length+' external repositories · '+data.issues.length+' issues opened · '+data.issues.filter(r=>r.reason==='completed').length+' marked completed.','muted'));
  function group(title,records,expanded=false) {
    const group=el('details',undefined,'box');group.open=expanded;group.append(el('summary',title+' ('+records.length+')'));
    const list=el('ul',undefined,'rows');
    for (const r of records) {
      const li=el('li');
      li.append(external(r.title,r.url),el('small',r.repo+' #'+r.number+' · '+(r.merged?'Merged':r.reason || r.state)+' · '+date(r.merged || r.created)));
      list.append(li);
    }
    group.append(list);return group;
  }
  const projects=el('details',undefined,'box'),links=el('ul',undefined,'rows');
  for (const repo of upstream) {const li=el('li');li.append(external(repo,'https://github.com/'+repo));links.append(li);}
  projects.append(el('summary','Contributed repositories ('+upstream.length+')'),links);
  const recent=[...merged].sort((a,b)=>b.merged.localeCompare(a.merged))[0]; if(recent){const feature=box('Recent accepted contribution');feature.append(external(recent.title,recent.url),el('small',recent.repo+' · merged '+date(recent.merged),'status'));area.append(feature);}
  area.append(group('Pull request history',data.prs),group('Accepted pull requests',merged),group('Authored issues',data.issues),projects);
  $('history').replaceChildren(area);
}
function skills(groups) {
  const nodes=[], levels=['Beginner','Intermediate','Advanced','Expert'];
  for (const [name,items] of Object.entries(groups)) {
    const panel=el('details',undefined,'skill');panel.open=true;panel.append(el('summary',name));
    const list=el('ul');
    for (const item of items) {
      const row=el('li');row.append(el('span',item.name));
      if (levels.includes(item.level)) {
        const level=el('span',item.level,'level'), meter=el('meter');meter.min=0;meter.max=4;meter.value=levels.indexOf(item.level)+1;meter.setAttribute('aria-label',item.name+' self-assessed '+item.level);level.append(' ',meter);row.append(level);
      }
      row.append(external('Evidence ↗',item.evidence));list.append(row);
    }
    panel.append(list);nodes.push(panel);
  }
  $('skills-grid').replaceChildren(...nodes);
}
function unavailable(id,msg) { $(id).replaceChildren(el('p',msg+' '),external('View GitHub ↗',profile)); }
$('close').onclick=()=>$('detail').close();
$('more').onclick=()=>{shown+=9;renderProjects();};
for(const id of ['search','scope']) $(id).oninput=()=>{shown=6;renderProjects();};
json('data/skills.json').then(skills).catch(()=>unavailable('skills-grid','Skill evidence is unavailable.'));
const config=await json('portfolio.config.json').catch(()=>null);
for(const p of config?.projects || []) featured.set(p.githubRepo.split('/')[1],p);
try {
  snapshot=await json('data/github.json');
  setRepos(snapshot.repos,'GitHub snapshot · '+date(snapshot.updated));
  analytics(snapshot);historySection(snapshot);
} catch {
  unavailable('analytics','The contribution snapshot is unavailable.');
  unavailable('history','Public contribution history is unavailable.');
}
try { await refreshRepos(); }
catch {
  if(snapshot){source='Live refresh unavailable · GitHub snapshot '+date(snapshot.updated);renderProjects();}
  else unavailable('project-status','GitHub repository data is unavailable.');
}
