const form = $('form'), msg = $('msg'), DRAFT = 'forge-draft-1';
const people = $('people'), field = (i, k, label, more = {}) => h('label', { className: 'f' }, h('b', {}, label), h('input', { id: `p${i}-${k}`, required: true, ...more }));
let count = 0;
function person() {
  const i = ++count;
  people.append(h('div', { className: 'person', id: 'p' + i },
    h('h3', {}, i === 1 ? 'You' : `Teammate ${i - 1}`, i > 1 && h('button', { type: 'button', className: 'link', onclick: drop, id: 'drop' + i }, 'Remove')),
    h('div', { className: 'pair' }, field(i, 'name', 'Full name', { maxLength: 120, autocomplete: i === 1 ? 'name' : 'off' }), field(i, 'email', 'Email', { type: 'email', maxLength: 200, autocomplete: i === 1 ? 'email' : 'off' })),
    field(i, 'university', 'University and faculty', { maxLength: 200, placeholder: 'Lebanese University, Faculty of Engineering, Branch 2' }),
    h('div', { className: 'pair' }, field(i, 'major', 'Major', { maxLength: 120 }), field(i, 'year', 'Year', { maxLength: 40 }))));
  sync();
}
function drop() { $('p' + count).remove(); count--; sync(); save(); }
function sync() { $('add').hidden = count >= 4; for (let i = 2; i <= 4; i++) if ($('drop' + i)) $('drop' + i).hidden = i !== count; }
$('add').onclick = () => { person(); $(`p${count}-name`).focus(); save(); };

const read = () => {
  const d = Object.fromEntries(new FormData(form));
  d.members = [...Array(count)].map((_, i) => Object.fromEntries(['name', 'email', 'university', 'major', 'year'].map(k => [k, $(`p${i + 1}-${k}`).value])));
  d.agree = $('agree').checked; return d;
};
const save = () => store.set(DRAFT, JSON.stringify(read()));
form.addEventListener('input', save);
function restore() {
  let d; try { d = JSON.parse(store.get(DRAFT)); } catch { }
  person(); if (!d) return;
  (d.members || []).slice(0, 4).forEach((m, i) => { if (i) person(); for (const k in m) if ($(`p${i + 1}-${k}`)) $(`p${i + 1}-${k}`).value = m[k]; });
  for (const [k, v] of Object.entries(d)) { const e = form.elements[k]; if (e && typeof v === 'string' && k !== 'website') e.value = v; }
}
form.addEventListener('submit', e => {
  e.preventDefault();
  const bad = [...form.querySelectorAll('input,select,textarea')].find(x => !x.checkValidity());
  if (bad) { tell(msg, 'One answer is missing or needs a fix. We’ve taken you to it.', true); bad.focus(); return; }
  busy($('send'), async () => {
    tell(msg, 'Sending…');
    try {
      await call({ do: 'apply', ...read() });
      store.set(DRAFT, null); form.hidden = true; $('intro').hidden = true; $('done').hidden = false; scrollTo(0, 0); $('doneh').focus();
    } catch (x) { tell(msg, x.message, true); }
  });
});
restore();
const preview = new URLSearchParams(location.search).has('preview');
const start = open => { $('wait').hidden = true; $('closed').hidden = open || preview; $('open').hidden = !(open || preview); $('previewnote').hidden = open || !preview; };
call({ do: 'status' }).then(s => { start(s.open); if (s.open && s.closes_on) $('until').textContent = ` You have until ${day(s.closes_on)}.`; }).catch(x => { $('wait').textContent = x.message; });
