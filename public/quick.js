// One tap from a finished post to the box where they post it, with its caption. Nothing is posted until they press Post there.
import { press, save, say } from './story.js';

const $ = (id) => document.getElementById(id);
const paste = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘V' : 'Ctrl+V';
const SITES = {
  X: { button: 'postX', box: 'x', open: (text) => `https://x.com/intent/post?text=${encodeURIComponent(text)}` },
  LinkedIn: { button: 'postLinkedin', box: 'linkedin', open: (text) => `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}` },
};

/** The picture as a file, at once: a browser lets a page share or copy only right after a tap. */
function fileOf(canvas) {
  const bytes = atob(canvas.toDataURL('image/png').split(',')[1]);
  return new File([Uint8Array.from(bytes, (c) => c.charCodeAt(0))], 'laawab.png', { type: 'image/png' });
}
const copied = (write) => { try { return write().then(() => true, () => false); } catch { return Promise.resolve(false); } };

/** On a phone: its own share sheet, with the picture and the caption. Some apps take only the picture, so the caption is copied too. */
async function sheet(site, picture, caption) {
  const copy = copied(() => navigator.clipboard.writeText(caption));
  try { await navigator.share({ files: [picture], text: caption }); } catch (err) {
    if (err.name === 'AbortError') return say('shareStatus', '');
    throw new Error('Your phone didn’t open its share menu. Download the post and copy the caption below.');
  }
  say('shareStatus', await copy ? `If ${site} left the caption out, hold your finger in the box and paste. It’s copied.` : `If ${site} left the caption out, copy it from below.`);
}

/** On a computer: the picture is saved and the site opens. X takes a pasted picture, so that is what is copied for it. For LinkedIn it is the caption. */
async function tab(site, picture, caption) {
  const onX = site === 'X', copy = await copied(() => (onX ? navigator.clipboard.write([new ClipboardItem({ 'image/png': picture })]) : navigator.clipboard.writeText(caption)));
  save(picture, picture.name);
  const url = SITES[site].open(caption), opened = window.open(url, '_blank');
  if (opened) opened.opener = null;
  $('shareLink').hidden = Boolean(opened); $('shareLink').href = url; $('shareLink').textContent = `Open ${site}`;
  const how = onX ? (copy ? `Your caption is there. Press ${paste} to add the picture.` : 'Your caption is there. Add the picture, laawab.png, from your downloads.')
    : `Add the picture, laawab.png, from your downloads. ${copy ? `If the caption isn’t there, press ${paste}.` : 'If the caption isn’t there, copy it from below.'}`;
  say('shareStatus', opened ? `${site} is open in a new tab. ${how}` : `Your browser stopped the new tab, so open ${site} here. ${how}`);
}

const onPhone = () => matchMedia('(pointer:coarse)').matches;
/** Readies both buttons. They wait for a caption, because a post without one is only half a post. */
export function quickShare(canvasNow) {
  for (const [site, { button, box }] of Object.entries(SITES)) {
    press(button, 'shareStatus', async () => {
      const caption = $(box).value.trim(), picture = fileOf(canvasNow());
      $('shareLink').hidden = true;
      await (onPhone() && navigator.canShare?.({ files: [picture] }) ? sheet : tab)(site, picture, caption);
    });
    $(box).addEventListener('input', () => ready());
  }
}
/** Turns the buttons on once there is something to post, and says what to look at first. */
export function ready(note = null, bad = false, wait = false) {
  for (const { button, box } of Object.values(SITES)) $(button).disabled = wait || !$(box).value.trim();
  if (note !== null) { $('shareLink').hidden = true; say('shareStatus', note, bad); }
}
