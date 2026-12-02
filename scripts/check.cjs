const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname,'..');
for (const name of fs.readdirSync(path.join(root,'src')).filter(n=>n.endsWith('.js'))) {
  new vm.Script(fs.readFileSync(path.join(root,'src',name),'utf8'),{filename:name});
}
const html = fs.readFileSync(path.join(root,'Entropy-Studio.html'),'utf8');
const ids = [...html.replace(/(<script[^>]*>)[\s\S]*?<\/script>/g,'$1</script>').matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
if(new Set(ids).size !== ids.length) throw Error('Duplicate HTML ids');
console.log('JavaScript syntax and document IDs OK');
