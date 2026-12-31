// A work's own accession and display field must agree. Never treat a blank as a withdrawal.
function museum101(url,title,lines,artist,accession){
 const n=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
 if(!accession||!n(artist)||!n(title).includes(n(artist)))return
 const host=new URL(url).hostname
 const clean=lines.map(s=>s.trim().replace(/\s+/g,' ')).filter(Boolean)
 const stop=clean.findIndex(s=>/^(?:related (?:artworks|objects|works)|more by this artist|other works|installation views|exhibition history|explore further|other artists|related content|you may also like)/i.test(s))
 const a=stop<0?clean:clean.slice(0,stop)
 if(host==='www.nationalgallery.org.uk'){
  const index=a.indexOf('Inventory number'),i=a.indexOf('Location',index+2)
  if(index<0||a[index+1]!==accession||i<0||i-index>6)return
  if(a[i+1]==='Not on display')return [-1,'']
  if(/^Room \d+[A-Z]?$/.test(a[i+1]))return [1,a[i+1]]
  return
 }
 if(!['www.moma.org','www.metmuseum.org','www.nga.gov'].includes(host))return
 const acc=a.findIndex((s,i)=>s==='Object number '+accession||s==='Object Number: '+accession||s==='Object Number '+accession||s===accession&&/^(object|accession) number:?$/i.test(a[i-1]))
 if(acc<0)return
 const own=a.slice(0,acc)
 if(host==='www.nga.gov'&&a.some(s=>s.startsWith('Media for this artwork is unavailable and the object is not on view.')))own.push('Not on view')
 if(own.some(s=>/^(?:On loan|By appointment|Currently on loan|Temporarily removed)/i.test(s)))return
 const no=own.some(s=>/^(?:Media for this artwork is unavailable and the object is )?not (?:currently )?on (?:view|display)\.?(?: See artworks now on view)?$/i.test(s))
 const yes=own.some(s=>/^(?:(?:New |Currently )?On view|On view at The Met (?:Fifth Avenue|Cloisters)(?: in Gallery [0-9]+)?|On view Gallery [0-9]+)$/i.test(s))
 if(no===yes)return
 if(no)return [-1,'']
 const gallery=own.map(s=>s.match(/^(?:On view at The Met Fifth Avenue in |(?:West|East) Building, .+, )?(Gallery [A-Z]?\d+)$/)?.[1]).filter(Boolean)
 return [1,new Set(gallery).size===1?gallery[0]:'']
}
const fs=require('fs'),file='beta102.json',rows=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)).rows:{}
let fresh=0,attempts=0
for(const line of fs.readFileSync('pages102','utf8').split('\n').filter(Boolean)){
 const [k,t,u,title,lines,name,acc]=JSON.parse(line)
 attempts++
 if(u.includes('nationalgallery')&&!museum101(u,title,lines,name,acc)){const i=lines.indexOf('Inventory number');console.log('NG',k,i,lines.indexOf(acc),lines.indexOf('Location'),title.toLowerCase().includes(name.toLowerCase()),JSON.stringify(lines.slice(Math.max(i,0),Math.max(i,0)+7).map(s=>s.slice(0,36))))}
 const result=museum101(u,title,lines,name,acc)
 if(result&&t>(rows[k]?.[0]||0)){rows[k]=[t,...result];fresh++}
}
console.log({attempts,fresh,retained:Object.keys(rows).length-fresh})
if(!fresh)throw Error('No new observations')
fs.writeFileSync(file,JSON.stringify({version:102,time:Math.floor(Date.now()/1000),rows}))
