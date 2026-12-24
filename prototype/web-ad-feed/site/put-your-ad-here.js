// The questions on "Put your ad here" (#83). They end in a ready mail; without scripts the page says what to write instead.
import { missing, offerLines, offerLink } from './report.js';
import { COUNTRIES } from './zones.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const make = (tag, props, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const form = $('#offer');
const done = $('#done');
const link = form.elements.link;

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = COUNTRIES.map((code) => [regionNames.of(code), code]).sort((a, b) => a[0].localeCompare(b[0]));
form.elements.country.append(...countries.map(([name, code]) => new Option(name, code)));

// Each point on the page becomes a tick, or a yes and a no. The words stay in one place: the page.
const points = $$('#points li').map((item, i) => {
  const text = item.textContent.trim();
  const name = `point${i + 1}`;
  const ask = 'ask' in item.dataset;
  const choice = (type, value, label) => make('label', { className: 'tick' }, make('input', { type, name, value, required: true }), make('span', { textContent: label }));
  if (ask) {
    const group = make('fieldset', {}, make('legend', { textContent: text }), choice('radio', 'yes', 'Yes'), choice('radio', 'no', 'No'));
    group.dataset.field = name;
    item.replaceChildren(group);
  } else {
    item.replaceChildren(choice('checkbox', 'yes', text));
  }
  return { text, name, ask };
});
for (const part of $$('.script', form)) part.hidden = false;

function showWay() {
  const way = form.elements.way.value;
  const list = way === 'list';
  link.closest('label').hidden = $('#link-hint').hidden = !way;
  $('span', link.closest('label')).textContent = list ? 'Link of your product list' : 'Link of its store page';
  $('#link-hint').textContent = list
    ? 'It is the file your shop makes for Google Merchant Center or Meta. The link opens a long page of text, not your shop.'
    : 'The page where people buy it or get it. You add a picture or a short video to the mail yourself.';
}

function answers() {
  const values = Object.fromEntries(new FormData(form));
  return { ...values, points: points.map((point) => ({ ...point, choice: values[point.name] })) };
}

// The message for a field stands right after it, and screen readers read it with the field.
function say(name, message) {
  const inputs = $$(`[name="${name}"]`, form);
  const box = inputs[0].closest('[data-field]') ?? inputs[0].closest('label');
  $(`#${name}-error`)?.remove();
  for (const input of inputs) {
    for (const [attribute, value] of [['aria-invalid', 'true'], ['aria-describedby', `${name}-error`]]) {
      if (message) input.setAttribute(attribute, value);
      else input.removeAttribute(attribute);
    }
  }
  if (message) box.after(make('p', { id: `${name}-error`, className: 'error', textContent: message }));
}

form.addEventListener('input', ({ target }) => {
  if (target.name === 'way') {
    showWay();
    say('link', '');
  }
  say(target.name, '');
  $('#problems').textContent = '';
  done.hidden = true; // its text no longer says what the form says
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const given = answers();
  const problems = new Map(missing(given));
  for (const name of new Set($$('[name]', form).map((input) => input.name))) say(name, problems.get(name) ?? '');
  $('#problems').textContent = problems.size ? `${problems.size === 1 ? 'One answer needs' : `${problems.size} answers need`} another look. What you wrote is still here.` : '';
  done.hidden = Boolean(problems.size);
  if (problems.size) {
    $('[aria-invalid]', form).focus();
    return;
  }
  const offer = { ...given, country: `${regionNames.of(given.country)} (${given.country})` };
  $('#message').value = offerLines(offer).join('\n');
  $('#attach').hidden = given.way === 'list';
  $('#copied').textContent = '';
  $('h2', done).focus();
  location.href = $('#again').href = offerLink(offer);
});

$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('#message').value);
    $('#copied').textContent = 'Copied.';
  } catch {
    $('#message').select();
    $('#copied').textContent = "Couldn't copy it. The text is selected now, so you can copy it yourself.";
  }
};

// Coming back from the mail app, a browser may fill in the answers again by itself.
addEventListener('pageshow', showWay);
showWay();
