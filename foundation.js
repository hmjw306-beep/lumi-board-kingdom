const byId=id=>document.getElementById(id);
const game=byId('gameView');
const setup=byId('matchSetup');
const extras=byId('matchExtras');
const sizes=byId('gomokuSizes');
const assist=byId('assistLevel').closest('.assist');
extras.append(assist,sizes);
game.querySelector('aside .coach').append(game.querySelector('.learning-strip'));
new MutationObserver(()=>{
  sizes.hidden=game.dataset.district!=='gomoku';
}).observe(setup,{attributes:true,attributeFilter:['open']});

const screens=['gameView','activityView','adventureView','kingdomView'];
const screen=()=>screens.find(id=>!byId(id)?.hidden&&byId(id))??'home';
const visibleDialogs=()=>[...document.querySelectorAll('dialog[open]')];
const dialogOrder=[];
let previous=screen(), origin='home';
new MutationObserver(records=>{
  for(const {target} of records){
    if(!(target instanceof HTMLDialogElement))continue;
    const index=dialogOrder.indexOf(target);
    if(index>=0)dialogOrder.splice(index,1);
    if(target.open)dialogOrder.push(target);
  }
  const next=screen();
  if(next===previous)return;
  origin=previous==='adventureView'&&['gameView','activityView'].includes(next)?previous:'home';
  previous=next;
}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});

function armBack(){
  if(history.state?.lumiBack!==true)history.pushState({lumiBack:true},'');
}
armBack();
addEventListener('popstate',()=>{
  const dialogs=visibleDialogs();
  const top=dialogOrder.filter(dialog=>dialog.open).at(-1)??dialogs.at(-1);
  if(top){
    if(!top.requestClose){
      if(top.dispatchEvent(new Event('cancel',{cancelable:true})))top.close();
    }else top.requestClose();
  }else if(screen()!=='home'){
    const from=origin;
    byId('brandHome').click();
    if(from==='adventureView')document.querySelector('.map-door')?.click();
  }
  armBack();
});
