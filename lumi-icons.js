// Keep the original text for narration, accessible names and player data.
// Only decorate text nodes, leaving form values and event handlers intact.
const iconPattern=/[🌀-🫿🃏ℹ⭐⏰⌛☀⚙⚪⚫⛄⛲✅✨]\uFE0F?/gu;
function decorate(node){
  if(node.nodeType===1){
    if(node.matches('script,style,textarea,input,option,.lumi-icon,svg,canvas'))return;
    for(const child of [...node.childNodes])decorate(child);
    return;
  }
  if(node.nodeType!==3||!node.parentElement||node.parentElement.closest('.lumi-icon,script,style,option,textarea,svg'))return;
  const value=node.data,parts=[];
  let offset=0;
  for(const match of value.matchAll(iconPattern)){
    if(match.index>offset)parts.push(value.slice(offset,match.index));
    const icon=document.createElement('i');
    icon.className='lumi-icon i'+match[0].codePointAt(0).toString(16);
    icon.textContent=match[0];
    parts.push(icon);
    offset=match.index+match[0].length;
  }
  if(offset)node.replaceWith(...parts,value.slice(offset));
}
decorate(document.body);
new MutationObserver(records=>{
  for(const record of records){
    if(record.type==='characterData')decorate(record.target);
    else for(const node of record.addedNodes)if(node.isConnected)decorate(node);
  }
}).observe(document.body,{childList:true,subtree:true,characterData:true});
