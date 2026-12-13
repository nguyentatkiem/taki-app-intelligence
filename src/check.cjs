const fs=require('fs'),vm=require('vm')
const src=fs.readFileSync('dist/index.html','utf8').split('<script id="logic">')[1].split('</script>')[0]
new vm.Script(src);
let context={console,URLSearchParams};
vm.runInNewContext(src.split('const cleanTemplate')[0]+`
state={...defaults}
for(let country in markets)for(let shop of [0,1]){
 state.country=country;state.shop=shop;simulate()
 for(let i=0;i<12;i++){state.page=i;let v=layout();if(!v.includes(titles[i])||v.includes('NaN')||v.includes('undefined'))throw Error(i+' NAN!')}
 if(!shop&&country==='VN')console.log(picks().map(a=>a.name+' '+a.delta),metricSeries(),['up','down','new','fast'].map(f=>[stats(f),stats(f,1)]));
 for(let c=0;c<10;c++)for(let j=0;j<96;j++)if(new Set(all.slice(c*100,c*100+100).map(a=>a.h[j])).size!==100)throw Error('ranking')
}
console.log('All 72 layouts tested')`,context)
