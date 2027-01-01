'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const workspace = '.agents/skills';
const codex = 'plugins/drillspark-harness-codex/skills';

function read(file) {
  const target = path.join(root, file);
  assert.ok(fs.lstatSync(target).isFile(), file);
  return fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n');
}

function skillNames(dir) {
  const target = path.join(root, dir);
  assert.ok(fs.lstatSync(target).isDirectory(), dir);
  return fs.readdirSync(target, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
}

test('Claude imports the root development guide from the project instruction directory', () => {
  assert.equal(read('.claude/CLAUDE.md').trim(), '@../AGENTS.md');
  assert.match(read('AGENTS.md'), /_internal\/HANDOFF\.md/);
});

test('workspace skills cover both distributions and link to the matching procedures', () => {
  const names = skillNames('skills');
  assert.deepEqual(skillNames(workspace), names);
  assert.deepEqual(skillNames(codex), names.filter(name => name !== 'animal-office-view'));

  for (const name of names) {
    const file = workspace + '/' + name + '/SKILL.md';
    const text = read(file);
    // Use a narrow YAML subset with a JSON-quoted, single-line description.
    const header = /^---\nname: ([a-z0-9-]+)\ndescription: (".+")\n---\n/.exec(text);
    assert.ok(header, file);
    assert.equal(header[1], name);
    assert.ok(JSON.parse(header[2]).trim(), file);

    const targets = ['AGENTS.md', 'skills/' + name + '/SKILL.md'];
    if (name !== 'animal-office-view') targets.push(codex + '/' + name + '/SKILL.md');
    const links = Array.from(text.matchAll(/\]\(([^)]+)\)/g), match => match[1]);
    assert.deepEqual(links.sort(), targets.map(target => '../../../' + target).sort(), file);
    for (const target of targets.slice(1)) {
      assert.ok(read(target).startsWith('---\nname: ' + name + '\n'), target);
    }
  }
});
