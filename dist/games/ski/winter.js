// Tile three layers independently. CSS moves them without running the 3D renderer in the menu.
export function winter(host){
 for(let j=0;j<3;j++){
  const sheet=document.createElement('i'),stars=[]
  for(let n=0;n<46-j*11;n++){
   const x=Math.floor(Math.random()*400),y=Math.floor(Math.random()*400)
   const radius=(.7+j*.64+Math.random()*.7).toFixed(2)
   stars.push('radial-gradient(circle at '+x+'px '+y+'px,rgba(236,248,255,'+(.45+.4*Math.random())+'),transparent '+radius+'px)')
  }
  sheet.style.backgroundImage=stars.join(',')
  sheet.style.animationDuration=(15-4*j)+'s'
  sheet.style.animationDelay=(-4*j)+'s'
  host.append(sheet)
 }
}
