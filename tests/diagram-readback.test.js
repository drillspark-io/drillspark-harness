'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

// A normalized child diagram for an editorial review. The two checks named
// in the opening note can run independently inside the code task.
const review = `flowchart LR
  subgraph sg_0 ["コード"]
    direction LR
    3_1(["開始"])
    %% note[3_1]: lane: system
    %% duration[3_1]: 0
    3_2["書式と出典の検査結果を揃える<br/>⏱ 2 分"]
    %% note[3_2]: 両方の報告を待つ。未着なら承認へ渡さない。\\n入力: 原稿
    %% duration[3_2]: 2
    %% nodeStyle[3_2]: fill=#E8F0FE
    3_3{"検査に合格した？"}
    %% duration[3_3]: 0
    3_6["検証結果を記録する<br/>⏱ 1 分"]
    %% note[3_6]: 出力: 検証記録
    %% duration[3_6]: 1
    3_8["不足箇所を記録する<br/>⏱ 1 分"]
    %% duration[3_8]: 1
    3_9["差し戻し内容をまとめる<br/>⏱ 2 分"]
    %% duration[3_9]: 2
    3_10(["終了"])
    %% duration[3_10]: 0
  end
  subgraph sg_1 ["編集補助AI"]
    direction LR
    3_4["原稿の意味と読みやすさを確認する<br/>⏱ 4 分"]
    %% note[3_4]: lane: agent
    %% duration[3_4]: 4
  end
  subgraph sg_2 ["編集責任者"]
    direction LR
    3_5["公開可否を判断する<br/>⏱ 3 分"]
    %% note[3_5]: lane: human
    %% duration[3_5]: 3
  end
  3_1 --> 3_2
  3_2 --> 3_3
  3_3 -.->|"合格"| 3_4
  3_3 -->|"要修正"| 3_8
  3_8 --> 3_9
  3_9 --> 3_6
  3_4 -.-> 3_5
  3_5 -.-> 3_6
  3_6 --> 3_10
`;
const script = path.resolve(__dirname, '../scripts/diagram-readback.js');

test('editorial workflow verifies saved content and detects stale or incomplete readback', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'diagram-readback-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const expected = path.join(directory, 'normalized.mmd');
  const received = path.join(directory, 'readback.mmd');
  fs.writeFileSync(expected, review);
  const lint = spawnSync(process.execPath, [path.join(path.dirname(script), 'diagram-lint.js'), '--strict-flow', expected], { encoding: 'utf8' });
  assert.equal(lint.status, 0, lint.stderr);

  function compare(source) {
    fs.writeFileSync(received, source);
    return spawnSync(process.execPath, [script, expected, received], { encoding: 'utf8' });
  }

  const normalized = review.replace('flowchart LR\n', 'flowchart LR\n  %% rowOrder: 3_1,3_2\n');
  const saved = normalized + '\n  click 3_2 call onMermaidClick("3_2")\n  %% Theme Definitions\n  style 3_2 fill:#E8F0FE\n';
  assert.equal(compare(saved.replaceAll('\n', '\r\n')).status, 0);
  const changes = [
    review.replace('両方の報告を待つ', '先に届いた報告を使う'),
    review.replace('    %% nodeStyle[3_2]: fill=#E8F0FE\n', ''),
    review.replace('3_5 -.-> 3_6', '3_5 -.-> 3_10'),
    review.replace('編集責任者', '編集補助AI'),
    review + '  3_4 -.-> 3_6\n',
  ];
  for (const changed of changes) {
    const result = compare(changed);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /READBACK_MISMATCH/);
  }
  assert.equal(compare('{"success":true}').status, 1);
});
