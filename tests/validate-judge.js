#!/usr/bin/env node
// `claude plugin validate . --json` の出力（標準入力）を判定する。
// --strict と同じ基準: errors と warnings は 1 件でも失敗。例外は 1 件だけ —
//   manifest が plugin.json で、manifest.warnings の中の
//   {"path":"icon","message":"Unknown field 'icon'. Claude Code ignores it at load time.","code":null} が 1 件。
// （形は実 CLI の未知フィールド警告 {"path":"foo","message":"Unknown field 'foo'. Claude Code ignores it at load time.","code":null} と同じ。
//   contents 内・別ファイル・別フィールド・部分一致・同じ警告の 2 件目は例外にしない。）
// notes・directory.notes・provides の一覧は警告ではない。JSON として読めない出力は失敗にする（検査を飛ばさない）。
// 使い方: claude plugin validate . --json | node tests/validate-judge.js <終了コード>
'use strict';
const ICON_MESSAGE = "Unknown field 'icon'. Claude Code ignores it at load time.";
const isIconWarning = (w) => !!w && typeof w === 'object' && !Array.isArray(w)
  && Object.keys(w).sort().join() === 'code,message,path'
  && w.path === 'icon' && w.message === ICON_MESSAGE && w.code === null;
const baseName = (f) => String(f || '').split(/[\\/]/).pop();
const exitCode = Number(process.argv[2]);
let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  const problems = [];
  if (exitCode !== 0) problems.push(`validate の終了コードが ${process.argv[2]}`);
  let j;
  try { j = JSON.parse(raw); } catch (e) { console.log('JSON として読めない出力'); process.exit(1); }
  if (!j || typeof j !== 'object') { console.log('JSON の形が違う'); process.exit(1); }
  if (j.success !== true) problems.push('success が true でない');
  const top = j.manifest && j.manifest.warnings; // 例外の置き場はここだけ
  let allowed = 1;
  const walk = (v, p) => {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${p}[${i}]`));
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) {
      if ((k === 'errors' || k === 'warnings') && Array.isArray(x)) {
        for (const item of x) {
          const here = `${p}.${k}`;
          if (here === '$.manifest.warnings' && x === top && baseName(j.manifest.file) === 'plugin.json'
              && isIconWarning(item) && allowed > 0) { allowed--; continue; }
          problems.push(`${here}: ${typeof item === 'string' ? item : JSON.stringify(item)}`);
        }
      } else walk(x, `${p}.${k}`);
    }
  };
  walk(j, '$');
  if (j.directory && (j.directory.failure || (j.directory.findings || []).length)) problems.push('directory の指摘あり');
  if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
});
