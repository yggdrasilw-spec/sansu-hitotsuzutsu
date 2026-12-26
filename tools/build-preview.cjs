'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8').trimEnd();
const dest=process.argv[2];
if(!dest) throw new Error('Usage: node tools/build-preview.cjs <preview.html>');
// Inline only the explicit runtime allowlist. No analysis, tests, git data, or telemetry.
const sheets=['style.css','half.css','minute.css','contents.css','column.css','place.css','diagram.css','graph.css','prep.css','review.css','fraction.css','queue.css','shape.css','group.css','ordinal.css','combine.css','sort.css','early-tens.css','three.css','capacity.css','carry.css','borrow.css','remain.css','length.css','solid.css','sugoroku.css','kuku.css','rectangle.css','box.css','water.css','ruler.css','long-length.css','time.css','multiply.css','written.css','written-multiply.css','division.css','strategy.css','triangle.css','circle.css','weight.css','measure-length.css','grade-five.css'];
const scripts=['lessons.js','column-data.js','db-links.js','column-work.js','column-app.js','place-data.js','place-app.js','diagram-data.js','diagram-app.js','graph-data.js','graph-app.js','prep-data.js','prep-app.js','review-data.js','review-app.js','fraction-data.js','fraction-app.js','queue-data.js','queue-app.js','shape-data.js','shape-app.js','group-data.js','group-app.js','ordinal-data.js','ordinal-app.js','combine-data.js','combine-app.js','sort-data.js','sort-app.js','early-tens-data.js','early-tens-app.js','three-data.js','three-app.js','capacity-data.js','capacity-app.js','carry-data.js','carry-app.js','borrow-data.js','borrow-app.js','remain-data.js','remain-app.js','length-data.js','length-app.js','solid-data.js','solid-app.js','sugoroku-data.js','sugoroku-app.js','review-one.js','kuku-data.js','kuku-app.js','rectangle-data.js','rectangle-app.js','box-data.js','box-app.js','water-data.js','water-app.js','ruler-data.js','ruler-app.js','long-length-data.js','long-length-app.js','time-data.js','time-calc-data.js','time-app.js','multiply-data.js','multiply-app.js','written-data.js','written-input.js','written-app.js','written-multiply-data.js','written-multiply-app.js','division-data.js','division-app.js','strategy-data.js','strategy-app.js','triangle-data.js','triangle-app.js','circle-data.js','circle-app.js','weight-data.js','weight-app.js','measure-length-data.js','measure-length-app.js','grade-five-data.js','grade-five-app.js','contents.js','learning-audio.js','learning-controls.js','practice-retry.js','half-data.js','half-app.js','minute-data.js','minute-app.js','app.js'];
let html=read('index.html').replace('<title>縺輔ｓ縺吶≧ 縺ｲ縺ｨ縺､縺壹▽</title>','<title>縺輔ｓ縺吶≧ 縺ｲ縺ｨ縺､縺壹▽・郁ｩｦ菴懶ｼ・/title>');
for(const css of sheets)html=html.replace('<link rel="stylesheet" href="'+css+'">','<style>\n'+read(css).replace(/<\/style/gi,'<\\/style')+'\n</style>');
for(const js of scripts)html=html.replace(new RegExp('  <script src="'+js+'" defer></script>\\r?\\n'),'');
html=html.replace(/<script type="module" data-edu-feedback-loader[^>]*><\/script>/,'');
html=html.replace(/<span data-edu-feedback[^>]*><\/span>/,'<small>謗域･ｭ縺ｧ菴ｿ縺・燕縺ｮ隧ｦ菴懊〒縺吶ゅ％縺薙°繧画─諠ｳ縺ｯ騾∽ｿ｡縺励∪縺帙ｓ縲・/small>');
html=html.replace('</body>',scripts.map(js=>'<script>\n'+read(js).replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n')+'\n</body>');
fs.writeFileSync(dest,html+'\n','utf8');
