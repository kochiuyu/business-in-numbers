'use strict';

// The reading step and its prediction slide share the same first idea.
// The initial descriptive-statistics steps already have their own introductions.
const cues = require('../src/first-reading.json');
const escape = value => value.replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));

function opening(part) {
  const cue = cues[part];
  if (!cue?.lead) throw Error('Missing reading introduction for ' + part);
  return '<p class="step-intuition">' + escape(cue.lead) + '</p>';
}

function prediction(part, title, context) {
  const cue = cues[part];
  if (cue?.hints?.length !== 2 || !cue.notes || cue.lead === title) {
    throw Error('Missing prediction prompts for ' + part);
  }
  return {
    id: part + '-predict', part, kind:'reason', format:'question',
    title, context, line:cue.lead, points:cue.hints, notes:cue.notes
  };
}

// Keep navigation help in the first step. Later, use that same line of the
// reading path to address a concrete wrong turn before the optional detail.
function clarification(part, number) {
  const cue = cues[part]?.clarify;
  if (cue?.length !== 2 || !cue.every(Boolean)) throw Error('Missing explanation for ' + part);
  const [question, answer] = cue;
  return '<p class="c' + number + '-reference-note step-clarification"><strong>' +
    escape(question) + '</strong> ' + escape(answer) + '</p>';
}

module.exports = {opening, prediction, clarification};
