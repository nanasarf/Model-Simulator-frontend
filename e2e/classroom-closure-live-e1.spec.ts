import {expect,test,type BrowserContext,type Page} from '@playwright/test';

const env=process.env;
const roles=['INSTRUCTOR','BUYER','SELLER'] as const;
const required=roles.flatMap(role=>[`MODEL_SIMULATOR_E1_${role}_EMAIL`,`MODEL_SIMULATOR_E1_${role}_PASSWORD`]);
const missing=required.filter(key=>!env[key]);
type ApiResult={status:number;body:any};

async function callApi(page:Page,path:string,method='GET',body?:unknown,idempotencyKey?:string):Promise<ApiResult>{
  return page.evaluate(async({path,method,body,idempotencyKey})=>{
    const auth=JSON.parse(sessionStorage.getItem('simulation.auth.v1')??'{}');
    const headers:Record<string,string>={Authorization:`Bearer ${auth.accessToken}`};
    if(body!==undefined)headers['Content-Type']='application/json';if(idempotencyKey)headers['Idempotency-Key']=idempotencyKey;
    const response=await fetch(path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
    return{status:response.status,body:await response.json().catch(()=>null)};
  },{path,method,body,idempotencyKey});
}
function demand(result:ApiResult,label:string){if(result.status<200||result.status>=300)throw new Error(`${label} failed: HTTP ${result.status} (${result.body?.errorCode??result.body?.title??'no error code'})`);return result.body;}
async function login(context:BrowserContext,baseURL:string,role:typeof roles[number]){
  const page=await context.newPage();await page.goto(`${baseURL}/auth`);await page.getByLabel('Email address').fill(env[`MODEL_SIMULATOR_E1_${role}_EMAIL`]!);await page.getByLabel('Password').fill(env[`MODEL_SIMULATOR_E1_${role}_PASSWORD`]!);await page.getByRole('button',{name:'Sign in'}).click();await expect(page).toHaveURL(role==='INSTRUCTOR'?/\/instructor(?:\/|$)/:/\/student(?:\/|$)/,{timeout:30_000});return page;
}

test('E1 disposable classroom: close Running and Paused sessions through confirmed React closure UI',async({browser,baseURL})=>{
  test.skip(missing.length>0,`E1 live closure skipped; missing secure environment settings: ${missing.join(', ')}`);test.skip(!baseURL,'Vite base URL is unavailable.');test.setTimeout(180_000);
  const contexts=await Promise.all(roles.map(()=>browser.newContext({baseURL,viewport:{width:1440,height:1000}})));
  try{
    const [teacher,buyer,seller]=await Promise.all(roles.map((role,i)=>login(contexts[i],baseURL!,role)));
    const buyerId=demand(await callApi(buyer,'/api/v1/auth/me'),'buyer identity').id;const sellerId=demand(await callApi(seller,'/api/v1/auth/me'),'seller identity').id;
    const preparedSession=env.MODEL_SIMULATOR_E1_PREPARED_SESSION_ID??'738bd9cf-54ae-4b0e-bfa0-3d576f70ee53';
    const templateWorkspace=demand(await callApi(buyer,`/api/v1/economics/competitive-market/sessions/${preparedSession}/workspace`),'prepared v2 workspace');
    const scenarioVersionId=templateWorkspace.scenarioVersionId;
    if(!scenarioVersionId)throw new Error('Prepared policy-v2 workspace did not report its authoritative scenario version.');
    const nonce=crypto.randomUUID().slice(0,8);
    const course=demand(await callApi(teacher,'/api/v1/courses','POST',{code:`E2C${nonce}`,name:'Disposable E2 closure verification'}),'create disposable course');
    const classroom=demand(await callApi(teacher,`/api/v1/courses/${course.id}/classrooms`,'POST',{name:`E2 closure ${nonce}`}),'create disposable classroom');
    for(const userId of [buyerId,sellerId])demand(await callApi(teacher,`/api/v1/classrooms/${classroom.id}/enrollments`,'POST',{userId}),'enroll test participant');
    const students=[buyer,seller];const users=[buyerId,sellerId];const sessions:Array<{id:string;teamId:string;status:'Running'|'Paused'}>=[];
    for(let index=0;index<2;index++){
      const created=demand(await callApi(teacher,`/api/v1/classrooms/${classroom.id}/sessions`,'POST',{scenarioVersionId,seed:7400+index},crypto.randomUUID()),'create disposable session');
      const sessionId=created.id;
      const team=demand(await callApi(teacher,`/api/v1/sessions/${sessionId}/teams`,'POST',{name:`Closure team ${index+1}`}),'create session team');
      demand(await callApi(teacher,`/api/v1/sessions/${sessionId}/open`,'POST'),'open session admission');
      for(let i=0;i<2;i++)demand(await callApi(students[i],`/api/v1/sessions/${sessionId}/join`,'POST',{}),'join disposable session');
      for(let i=0;i<2;i++){
        demand(await callApi(teacher,`/api/v1/sessions/${sessionId}/teams/${team.id}/members`,'POST',{userId:users[i]}),'assign participant to team');
        demand(await callApi(teacher,`/api/v1/sessions/${sessionId}/role-assignments`,'POST',{teamId:team.id,userId:users[i],roleCode:i===0?'BUYER':'SELLER'}),'assign economic role');
      }
      for(let i=0;i<2;i++){
        demand(await callApi(students[i],`/api/v1/sessions/${sessionId}/participants/me/readiness`,'PUT',{ready:true}),'record launch readiness');
      }
      const workflow=demand(await callApi(teacher,`/api/v1/sessions/${sessionId}/workflow?view=instructor`),'recover session workflow');
      if(!workflow.instructor?.start?.canInvoke)throw new Error(`Disposable session start is blocked: ${(workflow.instructor?.start?.blockers??[]).map((x:any)=>x.code).join(',')}`);
      demand(await callApi(teacher,`/api/v1/sessions/${sessionId}/commands/start`,'POST'),'start disposable session');
      const postStartState=demand(await callApi(teacher,`/api/v1/sessions/${sessionId}/state`),'verify started session');
      console.log(`E1 disposable session ${index+1} status after start: ${postStartState.status}/${postStartState.phase}`);
      if(index===1){const paused=demand(await callApi(teacher,`/api/v1/sessions/${sessionId}/workflow?view=instructor`),'recover running session workflow');if(!paused.instructor?.pause?.canInvoke)throw new Error('Backend workflow did not permit pausing the second disposable session.');demand(await callApi(teacher,`/api/v1/sessions/${sessionId}/commands/pause`,'POST'),'pause second disposable session');}
      sessions.push({id:sessionId,teamId:team.id,status:index===0?'Running':'Paused'});
    }
    const beforeClosure=await Promise.all(sessions.map(session=>callApi(teacher,`/api/v1/sessions/${session.id}/state`)));
    expect(beforeClosure.map(x=>x.status)).toEqual([200,200]);expect(beforeClosure.map(x=>x.body.status)).toEqual(['Running','Paused']);
    const impact=demand(await callApi(teacher,`/api/v1/classrooms/${classroom.id}/closure-impact`),'closure preview');
    expect(impact.activeSessions).toBe(2);expect(impact.sessions).toHaveLength(2);expect(impact.sessions.every((s:any)=>s.status==='Cancelled')).toBe(true);
    const responses:Array<{path:string;status:number}>=[];
    for(const page of [buyer,seller])page.on('response',response=>{const path=new URL(response.url()).pathname;if(path.includes('/workflow')||path.endsWith('/state'))responses.push({path,status:response.status()});});
    await Promise.all([buyer.goto(`/simulation/${sessions[0].id}`),seller.goto(`/simulation/${sessions[0].id}`)]);
    await Promise.all([expect(buyer.getByTestId('session-workflow')).toContainText('Briefing'),expect(seller.getByTestId('session-workflow')).toContainText('Briefing')]);
    await buyer.screenshot({path:'docs/bee-world-batch-4h-e2-frontend/live-student-stage.png',fullPage:true});
    await teacher.goto(`/instructor/classrooms/${classroom.id}`);await teacher.getByRole('button',{name:'Close classroom',exact:true}).click();
    await expect(teacher.getByRole('dialog')).toContainText('Active sessions');await expect(teacher.getByRole('dialog')).toContainText('2');
    await teacher.screenshot({path:'docs/bee-world-batch-4h-e2-frontend/live-closure-preview.png',fullPage:true});
    await teacher.getByLabel('Reason for closure').fill('Disposable E1 workflow validation.');await teacher.getByRole('checkbox').check();
    const committed=teacher.waitForResponse(response=>new URL(response.url()).pathname.endsWith(`/api/v1/classrooms/${classroom.id}/closure`)&&response.request().method()==='POST');
    await teacher.getByRole('button',{name:'Confirm classroom closure'}).click();const closureResponse=await committed;expect(closureResponse.status()).toBe(200);const receipt=await closureResponse.json();expect(receipt.completionStatus).toBe('Committed');
    await expect(teacher).toHaveURL(/\/instructor\/classrooms$/);await expect(teacher.getByText('The classroom was closed.',{exact:false})).toBeVisible();
    await Promise.all([expect(buyer).toHaveURL(/\/student$/,{timeout:20_000}),expect(seller).toHaveURL(/\/student$/,{timeout:20_000})]);
    const denied=await Promise.all([callApi(buyer,`/api/v1/sessions/${sessions[0].id}/state`),callApi(seller,`/api/v1/sessions/${sessions[1].id}/state`)]);expect(denied.map(x=>x.status)).toEqual([404,404]);
    const recovered=demand(await callApi(teacher,`/api/v1/classrooms/${classroom.id}/closure`),'recover closure receipt');expect(recovered.operationId).toBe(receipt.operationId);
    const protectedClassroomId=env.MODEL_SIMULATOR_E1_PROTECTED_CLASSROOM_ID??'492756e2-0550-4045-b0cd-2e76d0907e34';
    const unrelatedClassroom=await callApi(teacher,`/api/v1/classrooms/${protectedClassroomId}`);expect(unrelatedClassroom.status).toBe(200);
    const evidence={result:'PASS',backendBranch:'backend/bee-world-4h-e1',backendHead:'110c87a84e56c8e5aab95e4eb28c63638c7154ea',databaseMigrationsApplied:16,classroomId:classroom.id,sessions:sessions.map((x,i)=>({sessionId:x.id,previousStatus:beforeClosure[i].body.status,previewStatus:impact.sessions.find((s:any)=>s.sessionId===x.id)?.status})),preview:{activeSessions:impact.activeSessions,activeParticipations:impact.activeParticipations,activeStudents:impact.activeStudents},closureStatus:closureResponse.status,receiptStatus:recovered.completionStatus,formerStudentDirectAccessStatuses:denied.map(x=>x.status),studentRevokedToHome:buyer.url().includes('/student')&&seller.url().includes('/student'),unrelatedClassroomAccessStatus:unrelatedClassroom.status,workflowResponses:responses};
    await fsWriteE2Evidence(evidence);
    console.log(`E1 live disposable closure passed: ${JSON.stringify(evidence)}`);
  }finally{await Promise.all(contexts.map(context=>context.close()));}
});
async function fsWriteE2Evidence(evidence:unknown){const fs=await import('node:fs/promises');const dir='docs/bee-world-batch-4h-e2-frontend';await fs.mkdir(dir,{recursive:true});await fs.writeFile(`${dir}/live-closure-evidence.json`,JSON.stringify(evidence,null,2)+'\n');}
