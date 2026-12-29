import {mkdir, cp, copyFile} from 'node:fs/promises';
await mkdir('dist/vendor',{recursive:true});
await cp('src','dist/src',{recursive:true});
await copyFile('index.html','dist/index.html');
await copyFile('style.css','dist/style.css');
await copyFile('node_modules/three/build/three.module.min.js','dist/vendor/three.module.min.js');
await copyFile('node_modules/three/LICENSE','dist/vendor/THREE-LICENSE.txt');
console.log('dist ready');
