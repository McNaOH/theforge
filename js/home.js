// When the board opens applications, the homepage follows by itself.
call({ do: 'status' }).then(s => {
  if (!s.open) return;
  for (const id of ['cta', 'cta2']) { $(id).textContent = 'Apply now'; $(id).href = 'apply'; }
  $('ctanote').textContent = s.closes_on ? `Applications are open until ${day(s.closes_on)}.` : 'Applications are open.';
}).catch(() => { });
