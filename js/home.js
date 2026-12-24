// When the board opens applications, the homepage follows by itself.
call({ do: 'status' }).then(s => {
  if (!s.open) return;
  for (const id of ['cta', 'cta2']) { $(id).textContent = 'Apply now'; $(id).href = 'apply'; }
  $('ctanote').textContent = s.closes_on ? `Applications are open until ${day(s.closes_on)}.` : 'Applications are open.';
}).catch(() => { });

// Every tap forges a bit more of the anvil
{
  const b = $('strike'), seam = $('seam'), say = ['Again.', 'It’s getting there.', 'Nearly.', 'One more.', 'Done. Now do it with your idea.'];
  let hits = 0, at = 0, run = 0;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  b.addEventListener('click', () => {
    b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
    if (hits >= say.length) return;
    $('tap').textContent = say[hits++];
    const from = at, to = -102 * hits, t0 = performance.now(), me = ++run;
    const step = t => { if (me !== run) return; const k = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / 260)); at = from + (to - from) * (1 - (1 - k) ** 3); for (const p of [seam, $('rough')]) p.setAttribute('transform', `translate(${at.toFixed(1)} 0)`); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
