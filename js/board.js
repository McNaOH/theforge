const db = supabase.createClient(API, KEY), here = location.origin + location.pathname;
let D, tab = 'apps', me, open = new Set(), recovering = false;
const get = async q => { const { data, error } = await q; if (error) throw error; return data; };
const note = (t, bad) => tell($('note'), t, bad);
const view = id => { for (const v of ['wait', 'login', 'newpass', 'room']) $(v).hidden = v !== id; };
// Run a change, reload, and say what happened
const act = (fn, done) => async e => { const b = e && e.currentTarget; if (b && b.tagName === 'BUTTON' && b.disabled) return; if (b) b.disabled = true; try { await fn(); await load(); note(done || 'Saved.'); } catch (x) { console.error(x); note(x.code === '42501' ? 'Only the Director can change this.' : 'That didn’t save: ' + x.message, true); render(); } };
// A button that asks once more before doing something you can't undo
const sure = (label, ask, fn, done) => { const b = h('button', { type: 'button', className: 'link', onclick: e => { if (!b.dataset.on) { b.dataset.on = 1; b.textContent = ask; setTimeout(() => { delete b.dataset.on; b.textContent = label; }, 5000); } else act(fn, done)(e); } }, label); return b; };
const fold = (key, sum, ...kids) => h('details', { className: 'card', open: open.has(key), ontoggle: e => e.target.open ? open.add(key) : open.delete(key) }, h('summary', {}, h('span', {}, sum)), h('div', { className: 'in' }, kids));
const box = (label, props) => h('label', { className: 'f' }, h('b', {}, label), h(props.tag || 'input', { ...props, tag: null }));

async function load() {
  const s = await get(db.from('settings').select('*').single()), c = s.cohort;
  const [apps, teams, ws, board] = await Promise.all([
    get(db.from('applications').select('*, scores(*)').eq('cohort', c).order('created_at', { ascending: false })),
    get(db.from('teams').select('*, members(*, attendance(workshop_id)), deliverables(*)').eq('cohort', c).order('name')),
    get(db.from('workshops').select('*').eq('cohort', c).order('n')), get(db.from('board').select('*').order('created_at'))]);
  teams.forEach(t => t.members.sort((a, b) => a.full_name.localeCompare(b.full_name)));
  D = { s, apps, teams, ws, board }; render();
}
// Lebanese numbers get +961 when the country code is missing
const phone = p => { let n = p.replace(/\D/g, '').replace(/^00/, ''); const l = n.replace(/^0/, ''); return l.length <= 8 && l.length > 6 ? '961' + l : n; };
const sum = x => x.problem + x.insight + x.commitment + x.coachability, avg = a => a.scores.length ? a.scores.reduce((n, x) => n + sum(x), 0) / a.scores.length : null;
const LABEL = { new: 'New', shortlisted: 'Shortlisted', waitlist: 'Waitlist', accepted: 'Accepted', declined: 'Declined' };

function apps() {
  if (!D.apps.length) return h('p', { className: 'box soft' }, 'No applications yet. When you open them in Settings, they arrive here.');
  return h('div', { className: 'box' }, D.apps.map(a => {
    const m = a.scores.find(x => x.scorer === me.id) || {}, pick = (k, l) => box(l, { tag: 'select', id: `${k}-${a.id}` });
    const sel = [['problem', 'Real problem'], ['insight', 'Early insight'], ['commitment', 'Commitment'], ['coachability', 'Coachability']].map(([k, l]) => { const b = pick(k, l), q = b.lastChild; q.append(h('option', { value: '' }, '–'), ...[1, 2, 3, 4, 5].map(n => h('option', { value: n }, n))); q.value = m[k] || ''; return b; });
    const v = avg(a), link = web(a.link), wa = phone(a.contact_phone);
    const set = st => act(() => get(db.from('applications').update({ status: st }).eq('id', a.id)), `${a.team_name}: ${LABEL[st].toLowerCase()}.`);
    return fold(a.id, [a.team_name, h('span', { className: 'sm' }, [LABEL[a.status], v != null && `${v.toFixed(1)} of 20 from ${a.scores.length}`, a.one_line].filter(Boolean).join('. '))],
      h('dl', {}, [['Team', a.members.map(p => `${p.name}, ${p.university}, ${p.major}, ${p.year}, ${p.email}`).join('\n')], ['WhatsApp', a.contact_phone], ['Problem', a.problem], ['How they know it’s real', a.evidence], ['Solution', a.solution], ['How far', a.stage], ['Why this team', a.why_team], ['When feedback changed their mind', a.feedback_story], ['Workshops they can attend', a.availability], ['Other accelerator or investment', a.other_program], ['Heard about us', a.heard || 'Not answered']].map(([t, x]) => [h('dt', {}, t), h('dd', {}, x)]), a.link && [h('dt', {}, 'Link'), h('dd', {}, link ? h('a', { href: link, target: '_blank', rel: 'noopener noreferrer' }, link) : a.link)]),
      h('h3', { style: 'margin-top:28px' }, 'Your score, 1 to 5'), h('div', { className: 'four' }, sel), box('Note', { id: 'n-' + a.id, value: m.note || '', maxLength: 1000 }),
      h('div', { className: 'acts' }, h('button', { type: 'button', className: 'btn', onclick: act(async () => {
        const r = { application_id: a.id, scorer: me.id, scorer_name: me.name, note: $('n-' + a.id).value }; for (const k of ['problem', 'insight', 'commitment', 'coachability']) { r[k] = +$(`${k}-${a.id}`).value; if (!r[k]) throw new Error('pick a number for all four.'); } await get(db.from('scores').upsert(r));
      }, 'Score saved.') }, 'Save score'), wa && h('a', { className: 'btn line', href: 'https://wa.me/' + wa, target: '_blank', rel: 'noopener noreferrer' }, 'WhatsApp')),
      a.scores.length > 0 && h('p', { className: 'soft', style: 'margin-top:14px' }, a.scores.map(x => `${x.scorer_name || 'Board'}: ${sum(x)}${x.note ? ` (${x.note})` : ''}`).join('. ')),
      h('div', { className: 'acts' }, a.status === 'accepted' ? h('span', { className: 'tag ok' }, 'Accepted') : [['shortlisted', 'Shortlist'], ['waitlist', 'Waitlist'], ['declined', 'Decline']].filter(x => x[0] !== a.status).map(([s, l]) => h('button', { type: 'button', className: 'btn line', onclick: set(s) }, l)),
        a.status !== 'accepted' && sure('Accept and create the team', 'Tap again to accept', async () => { const { error } = await db.rpc('accept_application', { app: a.id }); if (error) throw error; }, `${a.team_name} is in. Find its code under Teams.`),
        sure('Delete', 'Tap again to delete for good', () => get(db.from('applications').delete().eq('id', a.id)), 'Application deleted.')));
  }));
}

function memberForm(t, m) {
  const id = m ? m.id : 'new-' + t.id, F = [['full_name', 'Full name'], ['email', 'Email'], ['university', 'University and faculty'], ['major', 'Major'], ['year', 'Year']];
  return fold('m' + id, m ? [m.full_name, h('span', { className: 'sm' }, [m.major, years(m.year)].filter(Boolean).join(', '))] : 'Add a member', F.map(([k, l]) => box(l, { id: `${k}-${id}`, value: m ? m[k] : '', type: k === 'email' ? 'email' : 'text' })),
    m && D.s.fee_enabled && h('label', { className: 'pick', style: 'margin-top:14px' }, h('input', { type: 'checkbox', checked: m.fee_paid, onchange: act(() => get(db.from('members').update({ fee_paid: !m.fee_paid }).eq('id', m.id))) }), 'Paid the $10'),
    h('div', { className: 'acts' }, h('button', { type: 'button', className: 'btn', onclick: act(async () => {
      const r = { team_id: t.id }; F.forEach(([k]) => r[k] = $(`${k}-${id}`).value.trim()); r.email = r.email.toLowerCase(); if (!r.full_name || !r.email.includes('@')) throw new Error('a name and a valid email are needed.');
      await get(m ? db.from('members').update(r).eq('id', m.id) : db.from('members').insert(r)); open.delete('m' + id);
    }) }, m ? 'Save' : 'Add'), m && sure('Remove', 'Tap again to remove', () => get(db.from('members').delete().eq('id', m.id)), 'Member removed.')));
}
function teams() {
  const site = location.origin + location.pathname.replace(/[^/]*$/, 'team');
  return h('div', { className: 'box' }, D.teams.length ? D.teams.map(t => fold(t.id, [t.name, h('span', { className: 'sm' }, `${t.members.length} ${t.members.length === 1 ? 'person' : 'people'}, ${t.deliverables.length} of 8 deliverables`)],
    h('p', {}, 'Team code'), h('p', { className: 'code' }, t.code),
    h('div', { className: 'acts' }, h('button', { type: 'button', className: 'btn', onclick: async () => { const x = `Hi! Your team ${t.name} is in The Forge.\n\nYour team space: ${site}\nTeam code: ${t.code}\nSign in with the email from your application.`; try { await navigator.clipboard.writeText(x); note('Message copied. Paste it on WhatsApp.'); } catch { note(x); } } }, 'Copy the message for the team'),
      sure('New code', 'Tap again, the old one stops working', () => get(db.from('teams').update({ code: null }).eq('id', t.id)), 'New code ready. Send it to the team.')),
    h('h3', { style: 'margin:32px 0 4px' }, 'Attendance'), h('div', { className: 'scroll' }, h('table', { className: 'att' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Workshop'), D.ws.map(w => h('th', { scope: 'col', title: w.title }, w.n)))),
      h('tbody', {}, t.members.map(m => h('tr', {}, h('th', { scope: 'row' }, m.full_name, h('span', { className: 'sm' }, `${m.attendance.length} of ${D.s.sessions_needed}`)), D.ws.map(w => { const on = m.attendance.some(a => a.workshop_id === w.id); return h('td', {}, h('input', { type: 'checkbox', checked: on, ariaLabel: `${m.full_name}, ${w.title}`, onchange: act(() => get(on ? db.from('attendance').delete().eq('member_id', m.id).eq('workshop_id', w.id) : db.from('attendance').insert({ member_id: m.id, workshop_id: w.id })), 'Attendance saved.') })); })))))),
    h('h3', { style: 'margin:32px 0 4px' }, 'Members'), t.members.map(m => memberForm(t, m)), t.members.length < 4 && memberForm(t),
    h('h3', { style: 'margin:32px 0 4px' }, 'Deliverables'), D.ws.map(w => { const f = t.deliverables.find(x => x.workshop_id === w.id), k = `c-${t.id}-${w.id}`; return fold('d' + k, [w.title, h('span', { className: 'sm' }, f ? `${f.file_name}, ${f.uploaded_by}` : 'Not sent yet')], f ? [
      h('button', { type: 'button', className: 'btn line', onclick: async () => { const { data, error } = await db.storage.from('deliverables').createSignedUrl(f.path, 120, { download: f.file_name }); if (error) note('This file can’t be opened: ' + error.message, true); else location.href = data.signedUrl; } }, 'Download'),
      box('Comment for the team', { tag: 'textarea', id: k, value: f.comment, maxLength: 2000 }), h('div', { className: 'acts' }, h('button', { type: 'button', className: 'btn', onclick: act(() => get(db.from('deliverables').update({ comment: $(k).value }).eq('team_id', t.id).eq('workshop_id', w.id)), 'Comment sent. The team sees it now.') }, 'Save comment'))] : h('p', { className: 'soft' }, w.output)); }),
    h('div', { className: 'acts' }, sure('Delete this team', 'Tap again to delete it and everything in it', async () => { if (t.deliverables.length) { const { error } = await db.storage.from('deliverables').remove(t.deliverables.map(f => f.path)); if (error) throw error; } if (t.application_id) await get(db.from('applications').update({ status: 'shortlisted' }).eq('id', t.application_id)); await get(db.from('teams').delete().eq('id', t.id)); }, 'Team deleted.')))) : h('p', { className: 'soft' }, 'No teams yet. Accept an application, or add one by hand.'),
    fold('newteam', 'Add a team by hand', box('Team name', { id: 'tn', maxLength: 80 }), h('div', { className: 'acts' }, h('button', { type: 'button', className: 'btn', onclick: act(async () => { const name = $('tn').value.trim(); if (!name) throw new Error('give the team a name.'); await get(db.from('teams').insert({ name, cohort: D.s.cohort })); open.delete('newteam'); }, 'Team added.') }, 'Add team'))));
}
function shops() {
  return h('div', { className: 'box' }, h('p', { className: 'sub', style: 'margin-bottom:20px' }, 'Teams see the date and the link in their space as soon as you save.'), D.ws.map(w => fold('w' + w.id, [`${w.n}. ${w.title}`, h('span', { className: 'sm' }, w.held_on ? day(w.held_on) : 'No date yet')],
    h('div', { className: 'pair' }, box('Date', { id: 'wd' + w.id, type: 'date', value: w.held_on || '' }), box('Meeting link', { id: 'wl' + w.id, type: 'url', value: w.join_url || '', placeholder: 'https://' })), box('Title', { id: 'wt' + w.id, value: w.title }), box('What teams hand in', { id: 'wo' + w.id, value: w.output }),
    h('div', { className: 'acts' }, h('button', { type: 'button', className: 'btn', onclick: act(async () => { const l = $('wl' + w.id).value.trim(); if (l && !web(l)) throw new Error('the link should start with https://'); if (!$('wt' + w.id).value.trim()) throw new Error('the title is empty.'); await get(db.from('workshops').update({ held_on: $('wd' + w.id).value || null, join_url: l || null, title: $('wt' + w.id).value.trim(), output: $('wo' + w.id).value.trim() }).eq('id', w.id)); }) }, 'Save')))));
}
function setup() {
  const s = D.s, dir = me.is_director, up = v => get(db.from('settings').update(v).eq('id', 1));
  const flip = (k, l, sub) => h('li', {}, h('label', { className: 'pick top0' }, h('input', { type: 'checkbox', checked: s[k], disabled: !dir, onchange: act(() => up({ [k]: !s[k] })) }), h('span', {}, h('b', {}, l), h('span', { className: 'hint' }, sub))));
  return h('div', { className: 'box' }, !dir && h('p', { className: 'sub', style: 'margin-bottom:20px' }, 'Only the Director can change these.'),
    h('ul', { className: 'rows' }, flip('applications_open', 'Applications are open', 'The homepage switches to “Apply now” and the form starts accepting answers.'), flip('fee_enabled', 'Track the $10', 'Shows “paid” or “due” next to each member. Leave it off while you decide.'),
      h('li', {}, h('div', { className: 'pair' }, box('Last day to apply', { id: 'co', type: 'date', value: s.closes_on || '', disabled: !dir }), box('Workshops needed for the certificate', { id: 'sn', type: 'number', min: 1, max: 8, value: s.sessions_needed, disabled: !dir })), dir && h('div', { className: 'acts' }, h('button', { type: 'button', className: 'btn', onclick: act(() => up({ closes_on: $('co').value || null, sessions_needed: +$('sn').value })) }, 'Save')))),
    h('h2', { style: 'margin:64px 0 12px' }, 'The board'), h('p', { className: 'sub' }, 'People on this list can open this page. They sign up with this exact email.'), h('ul', { className: 'rows', style: 'margin-top:20px' }, D.board.map(b => h('li', { className: 'mate' }, h('div', {}, h('h3', {}, b.name), h('p', {}, [b.title, b.email].filter(Boolean).join(', '))), dir && !b.is_director && sure('Remove', 'Tap again to remove', () => get(db.from('board').delete().eq('email', b.email)), 'Removed.')))),
    dir && fold('addb', 'Add someone', box('Name', { id: 'bn' }), box('Title', { id: 'bt', placeholder: 'Head of Program' }), box('Email', { id: 'be', type: 'email' }), h('div', { className: 'acts' }, h('button', { type: 'button', className: 'btn', onclick: act(async () => { const r = { name: $('bn').value.trim(), title: $('bt').value.trim(), email: $('be').value.trim().toLowerCase() }; if (!r.name || !r.email.includes('@')) throw new Error('a name and a valid email are needed.'); await get(db.from('board').insert(r)); open.delete('addb'); }, 'Added. Ask them to create their password on this page.') }, 'Add'))),
    dir && h('div', {}, h('h2', { style: 'margin:64px 0 12px' }, 'New year'), h('p', { className: 'sub' }, `You’re in ${s.cohort}. Starting ${s.cohort + 1} closes applications and ends every team code. The ${s.cohort} data is kept.`), sure(`Start ${s.cohort + 1}`, 'Tap again to start the new year', async () => { await get(db.from('workshops').upsert(D.ws.map(({ n, title, output }) => ({ cohort: s.cohort + 1, n, title, output })), { onConflict: 'cohort,n', ignoreDuplicates: true })); await up({ cohort: s.cohort + 1, applications_open: false, closes_on: null }); }, 'New year started.')));
}
function render() {
  const y = scrollY; for (const b of $('tabs').children) b.setAttribute('aria-selected', b.dataset.t === tab);
  $('body').replaceChildren({ apps, teams, shops, setup }[tab]()); scrollTo(0, y);
}
$('tabs').addEventListener('click', e => { if (e.target.dataset.t) { tab = e.target.dataset.t; $('note').textContent = ''; render(); } });

async function enter(session) {
  if (recovering) return view('newpass'); if (!session) return view('login');
  try {
    const mine = (await get(db.from('board').select('*').eq('email', session.user.email.toLowerCase())))[0];
    if (!mine) { await db.auth.signOut(); view('login'); return tell($('lmsg'), 'This email isn’t on the board list. Ask the Director to add it.', true); }
    me = { ...mine, id: session.user.id }; await load(); view('room');
  } catch (x) { console.error(x); $('wait').textContent = 'We can’t load the board right now. Refresh in a minute.'; view('wait'); }
}
let first = false;
$('mode').onclick = () => { first = !first; $('go').textContent = first ? 'Create my password' : 'Sign in'; $('mode').textContent = first ? 'I already have a password' : 'First time here? Create your password'; $('pass').autocomplete = first ? 'new-password' : 'current-password'; $('phint').hidden = !first; $('forgot').hidden = first; $('lmsg').textContent = ''; };
$('lform').addEventListener('submit', e => { e.preventDefault(); busy($('go'), async () => {
  const email = $('email').value.trim().toLowerCase(), password = $('pass').value; if (!email || !password) return tell($('lmsg'), 'Fill in your email and password.', true);
  if (first && password.length < 10) return tell($('lmsg'), 'Use at least 10 characters.', true);
  tell($('lmsg'), 'One second…'); const r = first ? await db.auth.signUp({ email, password, options: { emailRedirectTo: here } }) : await db.auth.signInWithPassword({ email, password });
  if (r.error) return tell($('lmsg'), /confirm/i.test(r.error.message) ? 'Open the link we emailed you first.' : /invalid login/i.test(r.error.message) ? 'That email and password don’t match.' : r.error.message, true);
  if (r.data.session) { $('lmsg').textContent = ''; $('pass').value = ''; await enter(r.data.session); } else tell($('lmsg'), 'Check your email and open the link to finish.');
}); });
$('forgot').onclick = async () => { const email = $('email').value.trim(); if (!email) return tell($('lmsg'), 'Type your email first.', true); const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: here }); tell($('lmsg'), error ? error.message : 'If this email has an account, a link is on its way.', !!error); };
$('nform').addEventListener('submit', e => { e.preventDefault(); busy($('nsave'), async () => { if ($('np').value.length < 10) return tell($('nmsg'), 'Use at least 10 characters.', true); const { error } = await db.auth.updateUser({ password: $('np').value }); if (error) return tell($('nmsg'), error.message, true); recovering = false; $('np').value = ''; enter((await db.auth.getSession()).data.session); }); });
$('bye').onclick = async () => { await db.auth.signOut(); view('login'); };
db.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') { recovering = true; view('newpass'); } });
db.auth.getSession().then(({ data }) => enter(data.session));
