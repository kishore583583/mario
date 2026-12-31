import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
test('Animal Run is added beside Fox and all nine existing games are retained',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 const cards=html.match(/<div class="arcade-cards" data-group="game">([^]*?)<\/div>/)[1];
 assert.equal((cards.match(/href="games\/animal-run\/index.html(?:\?v=\d+)?"/g)||[]).length,1);
 assert.match(cards,/fox-card[\s\S]*animal-run-card[\s\S]*snowglobe-card/);
 for(const name of ['Birthday Adventure','Blaster Adventure','Turbo Kart Rally','Turbo Kart Classic','Family Bowling','Motion Soccer','Family Yoga Studio','Fox &amp; the Floating Gardens','Snowglobe Creatures']) assert.ok(cards.includes(name),name);
 for(const file of ['index.html','game.js','world.js','camera.js','tracking.js','cards/fox.png','models/fox.glb','vendor/three.module.min.js']) assert.ok(existsSync(new URL('../dist/games/animal-run/'+file,import.meta.url)),file);
 const menu=readFileSync(new URL('../dist/games/animal-run/index.html',import.meta.url),'utf8');
 assert.match(menu,/id="controlRow"/);assert.match(menu,/play-controls.css/); assert.match(menu,/birthy-mario-adventure\.qysnsx888b\.chatgpt\.site/);
});
