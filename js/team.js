const SKEY = 'forge-team'; let session = store.get(SKEY);
const show = id => { for (const v of ['wait', 'gate', 'space']) $(v).hidden = v !== id; };
$('form').addEventListener('submit', e => {
  e.preventDefault();
  busy($('go'), async () => {
    tell($('msg'), 'Opening…');
    try { session = (await call({ do: 'login', code: $('code').value, email: $('email').value })).token; store.set(SKEY, session); draw(await call({ do: 'space' }, session)); $('msg').textContent = ''; scrollTo(0, 0); }
    catch (x) { tell($('msg'), x.message, true); }
  });
});
$('out').onclick = async () => { const s = session; session = null; store.set(SKEY, null); show('gate'); $('form').reset(); scrollTo(0, 0); call({ do: 'logout' }, s).catch(() => { }); };
function gone(x) { if (x.status === 401) { session = null; store.set(SKEY, null); show('gate'); tell($('msg'), 'Your session ended. Please sign in again.', true); return true; } }

function week(d) {
  const mine = d.checkins.find(c => c.week === d.week), total = d.checkins.reduce((n, c) => n + c.talked, 0);
  $('wsub').textContent = mine ? `Sent by ${mine.sent_by}. You can still change it until Sunday.` : 'One of you fills this in before Sunday. It takes two minutes.';
  $('ctalk').value = mine ? mine.talked : ''; $('clearn').value = mine ? mine.learned : ''; $('cdec').value = mine ? mine.decision : ''; $('cstuck').value = mine ? mine.stuck : '';
  $('csend').textContent = mine ? 'Update' : 'Send';
  $('past').replaceChildren(...(d.checkins.length ? [h('li', {}, h('b', {}, `${total} ${total === 1 ? 'person' : 'people'} so far`))] : []), ...d.checkins.filter(c => c !== mine).map(c => h('li', {}, h('h3', {}, `Week of ${day(c.week, { day: 'numeric', month: 'long' })}`), h('p', { className: 'soft' }, `${c.talked} talked to. ${c.decision}.`), h('p', {}, c.learned))));
}
$('cform').addEventListener('submit', e => { e.preventDefault(); busy($('csend'), async () => {
  const m = $('cmsg'); if ($('ctalk').value === '' || !$('clearn').value.trim() || !$('cdec').value) return tell(m, 'Fill in the first three.', true);
  tell(m, 'Sending…');
  try { draw(await call({ do: 'checkin', talked: +$('ctalk').value, learned: $('clearn').value, decision: $('cdec').value, stuck: $('cstuck').value }, session)); tell(m, 'Got it. See you next week.'); } catch (x) { if (!gone(x)) tell(m, x.message, true); }
}); });

function draw(d) {
  const W = d.workshops, now = today(), me = d.members.find(m => m.id === d.me), next = W.find(w => w.held_on && w.held_on >= now);
  $('name').textContent = d.team.name; $('hi').textContent = `Hi ${me.full_name.split(' ')[0]}. The Forge ${d.team.cohort}`;
  $('nextw').textContent = next ? next.title : 'Your workshop dates are coming';
  $('nextd').textContent = next ? day(next.held_on) : 'You’ll see the next one here as soon as it’s set.';
  $('join').hidden = !(next && web(next.join_url)); if (next && web(next.join_url)) $('join').href = next.join_url;
  $('rule').textContent = `Everyone earns their own certificate. You need ${d.need} of the 8 workshops, and your team pitches on Demo Day.`;
  week(d);
  $('mates').replaceChildren(...d.members.map(m => {
    const n = m.here.length;
    return h('li', { className: 'mate' }, h('div', {}, h('h3', {}, m.full_name, m.id === d.me && h('span', { className: 'soft' }, ' (you)')), h('p', {}, m.university, h('br'), [m.major, years(m.year)].filter(Boolean).join(', '))),
      h('div', {}, h('div', { className: 'marks', role: 'img', ariaLabel: `${m.full_name} attended ${n} of 8 workshops` }, W.map(w => mark(w.n, m.here.includes(w.id)))),
        h('p', {}, n >= d.need ? 'Attendance complete' : `${n} of ${d.need} workshops`)));
  }));
  $('files').replaceChildren(...W.map(w => {
    const f = d.files.find(x => x.workshop_id === w.id), note = h('p', { className: 'msg', role: 'status', style: 'margin:0;min-height:0;font-size:16px' });
    const pick = h('input', { type: 'file', id: 'up' + w.n, accept: '.pdf,.docx,.pptx,.xlsx,.png,.jpg,.jpeg', ariaLabel: `Upload ${w.title}`, onchange: async () => {
      if (!pick.files[0]) return; if (pick.files[0].size > 15 * 1024 * 1024) return tell(note, 'The file is over 15 MB.', true);
      tell(note, 'Uploading…'); pick.disabled = true; const b = new FormData(); b.append('workshop', w.id); b.append('file', pick.files[0]);
      try { draw(await call(b, session)); $('up' + w.n).focus({ preventScroll: true }); } catch (x) { if (!gone(x)) { tell(note, x.message, true); pick.disabled = false; pick.value = ''; } }
    } });
    return h('li', { className: 'file' }, mark(w.n, !!f), h('div', {}, h('h3', {}, w.title), h('p', {}, w.output),
      f && h('p', {}, h('button', { type: 'button', className: 'link', onclick: async () => { try { location.href = (await call({ do: 'file', workshop: w.id }, session)).url; } catch (x) { if (!gone(x)) tell(note, x.message, true); } } }, f.file_name), h('br'), `${f.uploaded_by}, ${day(f.uploaded_at.slice(0, 10), { day: 'numeric', month: 'short' })}`),
      f && f.comment && h('p', { className: 'say' }, f.comment), note),
      h('label', {}, pick, h('span', { className: 'btn' + (f ? ' line' : '') }, f ? 'Replace' : 'Upload')));
  }));
  show('space');
}
if (session) call({ do: 'space' }, session).then(draw).catch(x => { if (!gone(x)) $('wait').textContent = x.message; }); else show('gate');
