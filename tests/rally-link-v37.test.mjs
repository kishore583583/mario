import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
test('dashboard offers independent Turbo Kart Rally link without embedding its engine',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 const cards=html.match(/<div class="arcade-cards" data-group="game">([^]*?)<\/div>/)[1];
 assert.match(cards,/<a class="external-game-card" href="https:\/\/turbo-kart-rally-motion\.qysnsx888b\.chatgpt\.site\/\?v=3"/);
 for(const game of ['platform','blaster','kart','bowling','soccer'])assert.ok(cards.includes('data-value="'+game+'"'));
 assert.doesNotMatch(cards,/<iframe|<script/);
 assert.ok(existsSync(new URL('../dist/games/rally/icon.svg',import.meta.url)));
 assert.ok(existsSync(new URL('../dist/games/rally/LICENSE.txt',import.meta.url)));
});
