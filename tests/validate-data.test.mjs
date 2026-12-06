import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, relPath), 'utf8'));
}

function assertLocalAssetExists(relPath, context) {
  assert.ok(relPath, `${context} 缺少图片路径`);
  const absPath = path.join(rootDir, relPath);
  assert.ok(fs.existsSync(absPath), `${context} 引用了不存在的文件: ${relPath}`);
  assert.ok(fs.statSync(absPath).size > 200, `${context} 文件异常过小: ${relPath}`);
}

test('agents.json 结构完整、七大属性覆盖且所有本地角色/音擎/驱动盘图片均真实存在', () => {
  const data = readJson('data/agents.json');
  assert.ok(Array.isArray(data.agents) && data.agents.length >= 20);

  const ids = new Set(data.agents.map((a) => a.id));
  const elements = new Set(data.agents.map((a) => a.element));
  for (const el of ['ice', 'fire', 'electric', 'physical', 'ether', 'wind', 'lumiflux']) {
    assert.ok(elements.has(el), `缺少属性覆盖: ${el}`);
  }

  for (const agent of data.agents) {
    assert.ok(agent.id && agent.name);
    assertLocalAssetExists(agent.avatarUrl, `${agent.name} avatarUrl`);
    assertLocalAssetExists(agent.portraitUrl, `${agent.name} portraitUrl`);
    assert.ok(agent.baseStatsLv60 && typeof agent.baseStatsLv60.atk === 'number');

    assert.ok(Array.isArray(agent.weapons) && agent.weapons.length > 0);
    for (const w of agent.weapons) {
      assertLocalAssetExists(w.iconUrl, `${agent.name} weapon ${w.name}`);
    }

    assert.ok(agent.discs && Array.isArray(agent.discs.sets) && agent.discs.sets.length > 0);
    for (const d of agent.discs.sets) {
      assertLocalAssetExists(d.iconUrl, `${agent.name} disc ${d.name}`);
      if (d.subIconUrl) {
        assertLocalAssetExists(d.subIconUrl, `${agent.name} subDisc ${d.name}`);
      }
    }

    assert.ok(Array.isArray(agent.teams) && agent.teams.length > 0);
    for (const team of agent.teams) {
      for (const memberId of team.members) {
        assert.ok(ids.has(memberId), `配队引用了不存在的代理人 ID: ${memberId}`);
      }
    }
  }
});

test('endgame.json 危局与战线配队引用合法且字段完整', () => {
  const agents = readJson('data/agents.json').agents;
  const agentIds = new Set(agents.map((a) => a.id));
  const endgame = readJson('data/endgame.json');

  assert.ok(endgame.deadlyAssault && Array.isArray(endgame.deadlyAssault.bosses));
  assert.ok(endgame.desperateMode && Array.isArray(endgame.desperateMode.bosses));
  assert.ok(endgame.shiyuDefense && Array.isArray(endgame.shiyuDefense.bosses));

  const allBosses = [
    ...endgame.deadlyAssault.bosses,
    ...endgame.desperateMode.bosses,
    ...endgame.shiyuDefense.bosses
  ];
  for (const boss of allBosses) {
    assert.ok(boss.name && Array.isArray(boss.weaknesses) && boss.weaknesses.length > 0);
    for (const team of boss.teams || []) {
      for (const memberId of team.members || []) {
        assert.ok(agentIds.has(memberId), `Boss ${boss.name} 配队引用无效角色 ID: ${memberId}`);
      }
    }
  }
});

test('treasure.json 摸金钥匙与藏品双向 ID 关联一致', () => {
  const treasure = readJson('data/treasure.json');
  assert.ok(Array.isArray(treasure.zones) && treasure.zones.length > 0);

  for (const zone of treasure.zones) {
    const keyIds = new Set((zone.keys || []).map((k) => k.id));
    const lootIds = new Set((zone.loots || []).map((l) => l.id));

    for (const key of zone.keys || []) {
      for (const targetLootId of key.unlocks || []) {
        assert.ok(lootIds.has(targetLootId), `钥匙 ${key.id} 解锁了不存在的藏品: ${targetLootId}`);
      }
    }
    for (const loot of zone.loots || []) {
      if (loot.requiredKeyId) {
        assert.ok(keyIds.has(loot.requiredKeyId), `藏品 ${loot.id} 引用了不存在的钥匙: ${loot.requiredKeyId}`);
      }
    }
  }
});
