#!/usr/bin/env node
// `claude plugin validate . --json` の出力（標準入力）を判定する。
// --strict と同じ基準: errors と warnings は 1 件でも失敗。例外は plugin.json の icon の 1 件だけ。
// notes・directory.notes・provides の一覧は警告ではない。JSON として読めない出力は失敗にする（検査を飛ばさない）。
// 使い方: claude plugin validate . --json | node tests/validate-judge.js <終了コード>
'use strict';
const exitCode = Number(process.argv[2]);
let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  const problems = [];
  if (exitCode !== 0) problems.push(`validate の終了コードが ${process.argv[2]}`);
  let j;
  try { j = JSON.parse(raw); } catch (e) { console.log('JSON として読めない出力'); process.exit(1); }
  if (j.success !== true) problems.push('success が true でない');
  const walk = (v, p) => {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${p}[${i}]`));
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) {
      if ((k === 'errors' || k === 'warnings') && Array.isArray(x)) {
        for (const item of x) {
          const s = typeof item === 'string' ? item : JSON.stringify(item);
          if (k === 'warnings' && /Unknown field 'icon'/.test(s)) continue;
          problems.push(`${p}.${k}: ${s}`);
        }
      } else walk(x, `${p}.${k}`);
    }
  };
  walk(j, '$');
  if (j.directory && (j.directory.failure || (j.directory.findings || []).length)) problems.push('directory の指摘あり');
  if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
});
