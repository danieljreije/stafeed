// Brand films (#80) in YouTube's own player. The page loads no script of YouTube's, so the player is driven by its
// address and by window messages. What it says is not trusted: only an error, an end or silence means something here.
// shortcut: YouTube documents the addresses, not the messages, use its player script (script-src) when they change.
export const PLAYER = 'https://www.youtube-nocookie.com'; // also in _headers and in index.html
const SILENCE = 20_000; // a player that says nothing for this long is skipped
const ASK = 500;

export const filmOf = (url) => /^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})$/.exec(url)?.[1] ?? null;

let stop = null; // ends the one player there can be

// Leaving takes the player away. That stops it for sure, also one that is still loading.
export function stopFilm() {
  stop?.();
}

// `onEnd` when it played to its end, `onBroken` when it cannot play. After `onBroken` the player is gone.
export function startFilm(box, id, { autoplay, title, onEnd, onBroken }) {
  stopFilm();
  const frame = document.createElement('iframe');
  const settings = { enablejsapi: 1, origin: location.origin, playsinline: 1, rel: 0, mute: 1, autoplay: Number(autoplay) };
  frame.src = `${PLAYER}/embed/${id}?${new URLSearchParams(settings)}`;
  frame.title = `YouTube video: ${title}`;
  frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.referrerPolicy = 'strict-origin-when-cross-origin'; // without the page's address the player shows error 153

  const broken = () => {
    stopFilm();
    onBroken();
  };
  const hear = ({ source, origin, data }) => {
    if (!source || source !== frame.contentWindow || origin !== PLAYER) return;
    let message;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    clearTimeout(silence);
    clearInterval(asking);
    if (message?.event === 'onError') broken();
    else if (message?.info?.playerState === 0) onEnd();
  };
  let asking = 0;
  // Asks the player to report. It cannot hear this before it has loaded, so it is asked until it answers.
  frame.onload = () => {
    clearInterval(asking);
    asking = setInterval(() => frame.contentWindow?.postMessage('{"event":"listening","id":1,"channel":"widget"}', PLAYER), ASK);
  };
  const silence = setTimeout(broken, SILENCE);
  addEventListener('message', hear);
  stop = () => {
    stop = null;
    clearTimeout(silence);
    clearInterval(asking);
    removeEventListener('message', hear);
    frame.remove();
  };
  box.append(frame);
}
