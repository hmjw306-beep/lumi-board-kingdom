const button=document.getElementById('saveOffline');
const status=document.getElementById('offlineStatus');
const worker=navigator.serviceWorker;
const timeout=180000;

function waitForActivation(registration){
  const pending=registration.installing??registration.waiting;
  if(!pending&&registration.active?.state==='activated')return Promise.resolve(registration.active);
  const target=pending??registration.active;
  if(!target)return Promise.reject(new Error('No offline worker'));
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>finish(new Error('setup timeout')),timeout);
    function finish(error){
      clearTimeout(timer);
      target.removeEventListener('statechange',check);
      if(error)reject(error);
      else resolve(target);
    }
    function check(){
      if(target.state==='activated')finish();
      else if(target.state==='redundant')finish(new Error('offline update failed'));
    }
    target.addEventListener('statechange',check);
    check();
  });
}

if(!window.isSecureContext||!worker){
  button.disabled=true;
  status.textContent='오프라인 저장은 HTTPS로 연 게임에서 사용할 수 있어요.';
}else{
  button.onclick=async()=>{
    button.disabled=true;
    status.textContent='게임과 루미 음성을 저장하고 있어요. 화면을 열어 두세요.';
    try{
      const registration=await worker.register('./sw.js',{updateViaCache:'none'});
      const active=await waitForActivation(registration);
      const message=new MessageChannel();
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{
          message.port1.close();
          reject(new Error('download timeout'));
        },timeout);
        message.port1.onmessage=({data})=>{
          if(data?.saved===undefined)return;
          clearTimeout(timer);
          message.port1.close();
          data.saved?resolve():reject(new Error('download failed'));
        };
        active.postMessage('download-game',[message.port2]);
      });
      status.textContent='오프라인 저장 완료. 홈 화면 아이콘에서 게임을 열 수 있어요.';
    }catch{
      status.textContent='저장이 끝나지 않았어요. 이미 저장한 버전은 계속 사용할 수 있어요.';
    }finally{
      button.disabled=false;
    }
  };
}
