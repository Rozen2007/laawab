// The name is "bawaal" (chaos) read backwards, so the logo turns round once to show it. Tap it to see it again.
const logo = document.getElementById('logo');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
let turning = false;

async function turn(word) {
  await logo.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 180, easing: 'ease-in' }).finished;
  logo.textContent = word;
  await logo.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 260, easing: 'ease-out' }).finished;
}

async function reveal() {
  if (turning || still) return;
  turning = true;
  await turn('BAWAAL'); await wait(900); await turn('LAAWAB');
  turning = false;
}
logo.onclick = reveal;
setTimeout(reveal, 900);
