import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
test('Snowglobe is a standalone game card alongside the existing titles',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 const cards=html.match(/<div class="arcade-cards" data-group="game">([^]*?)<\/div>/)[1];
 assert.match(cards,/class="external-game-card snowglobe-card" href="https:\/\/snowglobe-creatures\.qysnsx888b\.chatgpt\.site"/);
 assert.match(cards,/Snowglobe Creatures/);
 for(const game of ['platform','blaster','kart','bowling','soccer'])assert.ok(cards.includes('data-value="'+game+'"'));
 assert.ok(existsSync(new URL('../dist/games/snowglobe/card.png',import.meta.url)));
});
