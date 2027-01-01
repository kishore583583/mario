(()=>{
 const get=s=>document.querySelector(s),home=get('#library'),menu=get('#menu'),search=home.querySelector('input')
 const groups=['All','Racing','Adventure','Sports','Creative']
 const list=[...get('.arcade-cards').children].map((el,i)=>{
  const title=el.querySelector('span').firstChild.textContent.trim()
  return {el,title,group:groups[[2,2,1,2,2,1,1,3,3,4,2,2,1,3,2,4][i]],i}
 })
 const grid=get('#shelfGrid')
 let selected='All',last
 function draw(){
  const q=search.value.trim().toLowerCase()
  home.querySelector('.spot').hidden=!!q||selected!=='All'
  grid.replaceChildren()
  for(const item of [...list].sort((a,b)=>[1,2,11,12,13,14,3,4,5,6,7,8,9,10,15,0].indexOf(a.i)-[1,2,11,12,13,14,3,4,5,6,7,8,9,10,15,0].indexOf(b.i))){
   const {el,title,group,i}=item
   if(!i&&!q&&selected==='All'||selected!=='All'&&selected!==group||!title.toLowerCase().includes(q))continue
   const tile=document.createElement(el.href?'a':'button')
   if(el.href)tile.href=el.href
   else tile.onclick=()=>{
    last=tile;el.click();menu.classList.remove('browsing');home.hidden=true
    get('#backLibrary').focus();get('.lobby-main').scrollTop=0
   }
   const img=el.querySelector('img').cloneNode()
   img.loading='lazy'
   const txt=document.createElement('div'),caption=document.createElement('small')
   txt.textContent=title;caption.textContent=el.querySelector('small')?.textContent||group
   tile.append(img,txt,caption);grid.append(tile)
  }
  get('#noGames').hidden=!!grid.childElementCount
  home.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===selected))
 }
 for(const name of groups){
  const button=document.createElement('button');button.textContent=name
  button.onclick=()=>{selected=name;draw()};home.querySelector('nav').append(button)
 }
 const back=document.createElement('button');back.id='backLibrary';back.textContent='‹ Games'
 get('.lobby-brand').prepend(back)
 function open(){menu.classList.add('browsing');home.hidden=false;last?.focus({preventScroll:true})}
 back.onclick=open
 get('#air').onclick=()=>get('#lobbyTV').click()
 search.oninput=draw
 new MutationObserver(records=>{if(records.some(m=>m.oldValue?.split(' ').includes('hidden'))&&!menu.classList.contains('hidden')&&home.hidden)open()}).observe(menu,{attributeOldValue:true,attributes:true,attributeFilter:['class']})
 draw();open()
})()
