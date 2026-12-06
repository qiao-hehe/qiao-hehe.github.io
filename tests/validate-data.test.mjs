import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, relPath), 'utf8'));
}

test('agents.json 结构完整且五大属性均有代理人覆盖', () => {
  const data = readJson('data/agents.json');
  assert.ok(Array.isArray(data.agents) && data.agents.length >= 6);

  const ids = new Set(data.agents.map((a) => a.id));
  const elements = new Set(data.agents.map((a) => a.element));
  for (const el of ['ice', 'fire', 'electric', 'physical', 'ether']) {
    assert.ok(elements.has(el), `缺少属性覆盖: ${el}`);
  }

  for (const agent of data.agents) {
    assert.ok(agent.id && agent.name);
    assert.ok(agent.baseStatsLv60 && typeof agent.baseStatsLv60.atk === 'number');
    assert.ok(Array.isArray(agent.weapons) && agent.weapons.length > 0);
    assert.ok(agent.discs && Array.isArray(agent.discs.sets) && agent.discs.sets.length > 0);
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
  assert.ok(endgame.shiyuDefense && Array.isArray(endgame.shiyuDefense.bosses));

  const allBosses = [...endgame.deadlyAssault.bosses, ...endgame.shiyuDefense.bosses];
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
