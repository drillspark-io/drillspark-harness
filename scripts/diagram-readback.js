#!/usr/bin/env node
'use strict';

const fs = require('node:fs');

// Both inputs use the server's normalized Mermaid format. Retain the order of
// lanes, nodes and edges, and compare editable metadata along with the graph.
function comparableLines(source) {
  const lines = source.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const generated = /^(?:%% rowOrder:|%% Theme Definitions$|click [\d_]+ call onMermaidClick\(|(?:classDef|class|style|linkStyle)\s)/;
  const content = lines.filter(line => !generated.test(line));
  if (!/^flowchart (TD|LR)$/.test(content[0]) || !content.some(line => /^\d+(?:_\d+)*(?:\[|\(|\{|@\{)/.test(line))) {
    throw new Error('DrillSpark が返した Mermaid 本文が必要です');
  }
  return content;
}

function main(args) {
  if (args.length !== 2) {
    console.error('使い方: node scripts/diagram-readback.js <normalized.mmd> <readback.mmd>');
    return 1;
  }
  try {
    const [expected, actual] = args.map(file => comparableLines(fs.readFileSync(file, 'utf8')));
    const changedLine = expected.findIndex((line, index) => line !== actual[index]);
    const mismatch = changedLine === -1 && expected.length < actual.length ? expected.length : changedLine;
    if (mismatch !== -1) {
      console.error(`NG: [READBACK_MISMATCH] 比較対象の ${mismatch + 1} 行目から不一致。図の差分を確認してください`);
      return 2;
    }
    console.log('OK: 保存後の図が保存前の正規化結果と一致');
    return 0;
  } catch (error) {
    console.error(error.message);
    return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
