import { test,expect } from '@playwright/test';

type WorldWire={sent:{sequence:number}[];completed:{sequence:number|null;accepted:boolean;errorCode:string|null;position:{x:number;y:number}|null}[]};
function monitorWorldMoves(page:import('@playwright/test').Page):WorldWire{
  const wire:WorldWire={sent:[],completed:[]};const pending=new Map<string,number>();
  const read=(payload:string|Buffer,fromOwner:boolean)=>{
    const raw=Buffer.isBuffer(payload)?payload.toString('utf8'):payload;
    for(const part of raw.split('\u001e')){
      if(!part)continue;let message:any;try{message=JSON.parse(part);}catch{continue;}
      if(fromOwner&&message.type===1&&message.target==='MoveWorld'){
        const request=message.arguments?.[0];if(Number.isSafeInteger(request?.sequence)){wire.sent.push({sequence:request.sequence});if(typeof message.invocationId==='string')pending.set(message.invocationId,request.sequence);}
      }else if(!fromOwner&&message.type===3&&typeof message.invocationId==='string'&&pending.has(message.invocationId)){
        const sequence=pending.get(message.invocationId)!;pending.delete(message.invocationId);
        const code=typeof message.error==='string'?message.error.match(/[a-z]+(?:\.[a-z0-9_-]+)+/i)?.[0]??'server_error':null;
        const result=message.result;
        wire.completed.push({sequence,accepted:!message.error,errorCode:code,position:Number.isFinite(result?.x)&&Number.isFinite(result?.y)?{x:result.x,y:result.y}:null});
      }
    }
  };
  page.on('websocket',socket=>{if(!new URL(socket.url()).pathname.endsWith('/hubs/world'))return;socket.on('framesent',event=>read(event.payload,true));socket.on('framereceived',event=>read(event.payload,false));});
  return wire;
}

// Opt-in only: no account/session creation and no economic writes.
const env=process.env;
const required=['WORLD_STUDENT_EMAIL','WORLD_STUDENT_PASSWORD','WORLD_PEER_EMAIL','WORLD_PEER_PASSWORD','WORLD_SESSION_ID'];
test('two real authorized students see movement and recover a world connection',async({browser,request,baseURL})=>{
  test.skip(required.some(key=>!env[key]),`Live backend prerequisites: ${required.join(', ')}; configure API_PROXY_TARGET for Vite`);
  const contexts=await Promise.all([browser.newContext({baseURL}),browser.newContext({baseURL})]);
  try{
    const wires:WorldWire[]=[];
    const pages=await Promise.all(contexts.map(async(context,index)=>{
      const response=await request.post(`${env.API_ORIGIN??'http://127.0.0.1:5070'}/api/v1/auth/login`,{data:{email:env[index?'WORLD_PEER_EMAIL':'WORLD_STUDENT_EMAIL'],password:env[index?'WORLD_PEER_PASSWORD':'WORLD_STUDENT_PASSWORD']}});
      expect(response.ok()).toBe(true);const tokens=await response.json();
      await context.addInitScript(t=>sessionStorage.setItem('simulation.auth.v1',JSON.stringify(t)),tokens);
      const page=await context.newPage();wires[index]=monitorWorldMoves(page);await page.goto(`/student/sessions/${env.WORLD_SESSION_ID}/world`);await expect(page.getByTestId('honeyville-canvas')).toHaveAttribute('data-scene-ready','true');return page;
    }));
    for(const page of pages)await expect.poll(async()=>Number(await page.getByTestId('honeyville-canvas').getAttribute('data-remote-count'))).toBe(1);
    const directContext=await browser.newContext({baseURL});contexts.push(directContext);
    const directLogin=await request.post(`${env.API_ORIGIN??'http://127.0.0.1:5070'}/api/v1/auth/login`,{data:{email:env.WORLD_STUDENT_EMAIL,password:env.WORLD_STUDENT_PASSWORD}});
    expect(directLogin.ok()).toBe(true);const directTokens=await directLogin.json();await directContext.addInitScript(t=>sessionStorage.setItem('simulation.auth.v1',JSON.stringify(t)),directTokens);
    const directPage=await directContext.newPage();const academicResponses:number[]=[];
    directPage.on('response',response=>{if(new URL(response.url()).pathname.endsWith('/economics/competitive-market/sessions/'+env.WORLD_SESSION_ID+'/workspace'))academicResponses.push(response.status());});
    await directPage.goto(`/student/sessions/${env.WORLD_SESSION_ID}`);
    await expect(directPage.getByTestId('academic-workspace')).toBeVisible();
    expect(academicResponses).toContain(200);
    await directContext.close();contexts.splice(contexts.indexOf(directContext),1);
    const first=pages[0].getByTestId('honeyville-canvas');await expect(first).toHaveAttribute('data-local-player-id',/^[\da-f-]{36}$/i);const ownId=await first.getAttribute('data-local-player-id');
    const peer=pages[1].getByTestId('honeyville-canvas');const remoteX=async()=>{const poses=JSON.parse(await peer.getAttribute('data-remote-positions')??'[]') as {playerId:string;x:number}[];return poses.find(p=>p.playerId===ownId)?.x??NaN;};
    await expect.poll(remoteX).not.toBeNaN();const before=await remoteX();
    const ownership=await pages[0].locator('.hv-presence').innerText();
    const canvas=first.locator('canvas');await pages[0].bringToFront();await canvas.focus();
    const focus=await pages[0].evaluate(()=>({visibility:document.visibilityState,hasFocus:document.hasFocus(),canvasFocused:document.activeElement===document.querySelector('[data-testid="honeyville-canvas"] canvas')}));
    await pages[0].evaluate(()=>{const canvas=document.querySelector('[data-testid="honeyville-canvas"] canvas')!;const keyEvents:{type:string;targetCanvas:boolean}[]=[];(window as any).__worldKeyEvents=keyEvents;for(const type of ['keydown','keyup'])canvas.addEventListener(type,event=>{const key=event as KeyboardEvent;if(key.key.toLowerCase()==='d')keyEvents.push({type,targetCanvas:key.target===canvas});});});
    const localBefore=Number(await first.getAttribute('data-local-x'));const sentBefore=wires[0].sent.length;
    await pages[0].keyboard.down('d');await pages[0].waitForTimeout(500);await pages[0].keyboard.up('d');
    let localMoved=false;try{await expect.poll(async()=>Number(await first.getAttribute('data-local-x')),{timeout:3000}).toBeGreaterThan(localBefore+5);localMoved=true;}catch{}
    let remoteMoved=false;try{await expect.poll(remoteX,{timeout:3000}).toBeGreaterThan(before+5);remoteMoved=true;}catch{}
    const localAfter=Number(await first.getAttribute('data-local-x'));
    const input=await pages[0].evaluate(()=>(window as any).__worldKeyEvents as {type:string;targetCanvas:boolean}[]);
    let requestSeen=false;try{await expect.poll(()=>wires[0].sent.length>sentBefore,{timeout:3000}).toBe(true);requestSeen=true;}catch{}
    const moveRequests=wires[0].sent.slice(sentBefore);let acknowledgementsComplete=false;
    if(moveRequests.length)try{await expect.poll(()=>wires[0].completed.filter(item=>moveRequests.some(sent=>sent.sequence===item.sequence)).length,{timeout:3000}).toBe(moveRequests.length);acknowledgementsComplete=true;}catch{}
    const moveAcks=wires[0].completed.filter(item=>moveRequests.some(sent=>sent.sequence===item.sequence));const acceptedPositions=moveAcks.filter(item=>item.accepted&&item.position).map(item=>item.position!.x);const lastAcceptedX=acceptedPositions.length?Math.max(...acceptedPositions):null;
    let remoteCaughtUp=false;if(lastAcceptedX!==null)try{await expect.poll(remoteX,{timeout:3000}).toBeGreaterThan(lastAcceptedX-.5);remoteCaughtUp=true;}catch{}
    const movement={focus,ownership,localBefore,localAfter,localMoved,remoteBefore:before,remoteAfter:await remoteX(),remoteMoved,remoteCaughtUp,phaserFps:await first.getAttribute('data-fps'),input,requestSeen,moveRequests,acknowledgementsComplete,moveAcks};
    console.log('Sanitized live movement diagnostics',JSON.stringify(movement));
    expect(focus).toEqual({visibility:'visible',hasFocus:true,canvasFocused:true});
    expect(ownership).toContain('bees connected');expect(ownership).not.toContain('Observing; another tab may control movement');
    expect(localMoved).toBe(true);expect(remoteMoved).toBe(true);expect(requestSeen).toBe(true);expect(acknowledgementsComplete).toBe(true);expect(remoteCaughtUp).toBe(true);
    expect(input).toEqual([{type:'keydown',targetCanvas:true},{type:'keyup',targetCanvas:true}]);
    expect(moveRequests.length).toBeGreaterThan(0);
    expect(movement.moveAcks.every(item=>item.accepted)).toBe(true);

    await contexts[1].setOffline(true);await pages[1].waitForTimeout(1500);await contexts[1].setOffline(false);
    await expect(pages[1].getByText(/bees connected/)).toBeVisible({timeout:45000});
    await expect.poll(async()=>Number(await pages[1].getByTestId('honeyville-canvas').getAttribute('data-remote-count'))).toBe(1);
    await contexts[0].setOffline(true);await pages[0].waitForTimeout(1500);await contexts[0].setOffline(false);
    await expect(pages[0].locator('.hv-presence')).toContainText('bees connected',{timeout:45_000});
    await expect(pages[0].locator('.hv-presence')).not.toContainText('Observing; another tab may control movement',{timeout:45_000});
    await expect.poll(async()=>Number(await pages[1].getByTestId('honeyville-canvas').getAttribute('data-remote-count'))).toBe(1);
    await pages[0].bringToFront();await canvas.focus();
    const afterReconnectBefore=Number(await first.getAttribute('data-local-x'));const remoteAfterReconnectBefore=await remoteX();
    await pages[0].keyboard.down('d');await pages[0].waitForTimeout(500);await pages[0].keyboard.up('d');
    await expect.poll(async()=>Number(await first.getAttribute('data-local-x'))).toBeGreaterThan(afterReconnectBefore+5);
    await expect.poll(remoteX).toBeGreaterThan(remoteAfterReconnectBefore+5);
  }finally{await Promise.all(contexts.map(context=>context.close()));}
});

test('a secondary tab for one student cannot publish movement for that student',async({browser,request,baseURL})=>{
  test.skip(required.some(key=>!env[key]),`Live backend prerequisites: ${required.join(', ')}; configure API_PROXY_TARGET for Vite`);
  const contexts=await Promise.all([browser.newContext({baseURL}),browser.newContext({baseURL}),browser.newContext({baseURL})]);
  try{
    const credentials=[['WORLD_STUDENT_EMAIL','WORLD_STUDENT_PASSWORD'],['WORLD_PEER_EMAIL','WORLD_PEER_PASSWORD'],['WORLD_STUDENT_EMAIL','WORLD_STUDENT_PASSWORD']] as const;
    const wires:WorldWire[]=[];
    const openPage=async(context:import('@playwright/test').BrowserContext,index:number)=>{
      const [emailKey,passwordKey]=credentials[index];
      const response=await request.post(`${env.API_ORIGIN??'http://127.0.0.1:5070'}/api/v1/auth/login`,{data:{email:env[emailKey],password:env[passwordKey]}});
      expect(response.ok()).toBe(true);const tokens=await response.json();await context.addInitScript(t=>sessionStorage.setItem('simulation.auth.v1',JSON.stringify(t)),tokens);
      const page=await context.newPage();wires[index]=monitorWorldMoves(page);await page.goto(`/student/sessions/${env.WORLD_SESSION_ID}/world`);await expect(page.getByTestId('honeyville-canvas')).toHaveAttribute('data-scene-ready','true');return page;
    };
    const pages:import('@playwright/test').Page[]=[];
    for(let index=0;index<contexts.length;index++)pages.push(await openPage(contexts[index],index));
    const owner=pages[0].getByTestId('honeyville-canvas');const peer=pages[1].getByTestId('honeyville-canvas');const observer=pages[2].getByTestId('honeyville-canvas');
    const ownerId=await owner.getAttribute('data-local-player-id');expect(ownerId).toMatch(/^[\da-f-]{36}$/i);
    const peerX=async()=>{const poses=JSON.parse(await peer.getAttribute('data-remote-positions')??'[]') as {playerId:string;x:number}[];return poses.find(player=>player.playerId===ownerId)?.x??NaN;};
    await expect.poll(peerX).not.toBeNaN();
    const observerPage=pages[2];await expect.poll(async()=>Number(await observer.getAttribute('data-remote-count'))).toBe(1);
    const ownerStatus=pages[0].locator('.hv-presence');const controllerStatus=observerPage.locator('.hv-presence');
    await expect(ownerStatus).toContainText('Observing; another tab may control movement');
    await expect(controllerStatus).not.toContainText('Observing; another tab may control movement');
    const remoteBefore=await peerX();
    await pages[0].bringToFront();await owner.locator('canvas').focus();
    const ownerBefore=Number(await owner.getAttribute('data-local-x'));const ownerSentBefore=wires[0].sent.length;
    await pages[0].keyboard.down('d');await pages[0].waitForTimeout(500);await pages[0].keyboard.up('d');
    const ownerRequests=wires[0].sent.slice(ownerSentBefore);
    const ownerAfter=Number(await owner.getAttribute('data-local-x'));
    expect(ownerAfter).toBe(ownerBefore);expect(ownerRequests).toHaveLength(0);expect(await peerX()).toBe(remoteBefore);
    await observerPage.bringToFront();await observer.locator('canvas').focus();
    const controllerBefore=Number(await observer.getAttribute('data-local-x'));const controllerSentBefore=wires[2].sent.length;
    await observerPage.keyboard.down('d');await observerPage.waitForTimeout(500);await observerPage.keyboard.up('d');
    await expect.poll(()=>wires[2].completed.some(item=>item.accepted&&item.position!==null&&item.position.x>remoteBefore+.1)).toBe(true);
    const controllerRequests=wires[2].sent.slice(controllerSentBefore);
    expect(controllerRequests.length).toBeGreaterThan(0);
    await expect.poll(()=>wires[2].completed.filter(item=>controllerRequests.some(sent=>sent.sequence===item.sequence)).length).toBeGreaterThan(0);
    const controllerAcks=wires[2].completed.filter(item=>controllerRequests.some(sent=>sent.sequence===item.sequence));
    await expect.poll(async()=>Number(await observer.getAttribute('data-local-x'))).toBeGreaterThan(controllerBefore+.1);
    await expect.poll(peerX).toBeGreaterThan(remoteBefore+.1);
    const diagnostics={formerControllerStatus:await ownerStatus.innerText(),newControllerStatus:await controllerStatus.innerText(),formerController:{localBefore:ownerBefore,localAfter:ownerAfter,moveRequests:ownerRequests},newController:{localBefore:controllerBefore,localAfter:Number(await observer.getAttribute('data-local-x')),remoteBefore,remoteAfter:await peerX(),moveRequests:controllerRequests,moveAcks:controllerAcks}};
    console.log('Sanitized secondary-tab movement diagnostics',JSON.stringify(diagnostics));
    expect(controllerRequests.length).toBeGreaterThan(0);expect(controllerAcks.every(item=>item.accepted)).toBe(true);
  }finally{await Promise.all(contexts.map(context=>context.close()));}
});
