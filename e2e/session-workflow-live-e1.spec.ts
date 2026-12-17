import {expect,test,type BrowserContext,type Page} from '@playwright/test';
import fs from 'node:fs/promises';

const env=process.env;
const roles=['INSTRUCTOR','BUYER','SELLER'] as const;
const required=roles.flatMap(role=>[`MODEL_SIMULATOR_E1_${role}_EMAIL`,`MODEL_SIMULATOR_E1_${role}_PASSWORD`]);
const missing=required.filter(key=>!env[key]);
const sessionId=env.MODEL_SIMULATOR_E1_PREPARED_SESSION_ID??'738bd9cf-54ae-4b0e-bfa0-3d576f70ee53';

test('E1 prepared session: independent instructor, buyer and seller recover authoritative Briefing workflow',async({browser,baseURL})=>{
  test.skip(missing.length>0,`E1 live test skipped; missing secure environment settings: ${missing.join(', ')}`);
  test.skip(!baseURL,'Vite base URL is unavailable.');
  const contexts:BrowserContext[]=[];const pages:Record<string,Page>={};const observed:Array<{role:string;path:string;status:number}>=[];
  try{
    for(const role of roles){
      const context=await browser.newContext({baseURL,viewport:{width:1440,height:1000}});contexts.push(context);
      const page=await context.newPage();pages[role]=page;
      page.on('response',response=>{const path=new URL(response.url()).pathname;if(path.includes('/workflow')||path.includes('/workspace')||path.endsWith('/state'))observed.push({role,path,status:response.status()});});
      const email=env[`MODEL_SIMULATOR_E1_${role}_EMAIL`]!,password=env[`MODEL_SIMULATOR_E1_${role}_PASSWORD`]!;
      await page.goto('/auth');await page.getByLabel('Email address').fill(email);await page.getByLabel('Password').fill(password);await page.getByRole('button',{name:'Sign in'}).click();
      await expect(page).toHaveURL(role==='INSTRUCTOR'?/\/instructor(?:\/|$)/:/\/student(?:\/|$)/,{timeout:30_000});
    }
    const instructor=pages.INSTRUCTOR,buyer=pages.BUYER,seller=pages.SELLER;
    await Promise.all([instructor.goto(`/instructor/sessions/${sessionId}/runtime`),buyer.goto(`/simulation/${sessionId}`),seller.goto(`/simulation/${sessionId}`)]);
    await expect(buyer.getByTestId('session-workflow')).toContainText('Briefing',{timeout:30_000});
    await expect(seller.getByTestId('session-workflow')).toContainText('Briefing',{timeout:30_000});
    await expect(instructor.getByTestId('session-workflow')).toContainText('Briefing',{timeout:30_000});
    await expect(buyer.getByTestId('session-workflow')).toContainText('BUYER');
    await expect(seller.getByTestId('session-workflow')).toContainText('SELLER');
    await expect(buyer.getByRole('button',{name:'Mark this phase ready'})).toHaveCount(0);
    await expect(seller.getByRole('button',{name:'Mark this phase ready'})).toHaveCount(0);
    const requests=observed.filter(item=>item.path.endsWith('/workflow'));
    expect(requests.filter(item=>item.status===200).length).toBeGreaterThanOrEqual(3);
    expect([...new Set(requests.map(item=>item.role))].sort()).toEqual(['BUYER','INSTRUCTOR','SELLER']);
    const workspaces=observed.filter(item=>item.path.includes(`/economics/competitive-market/sessions/${sessionId}/workspace`)&&item.status===200);
    expect([...new Set(workspaces.map(item=>item.role))].sort()).toEqual(['BUYER','SELLER']);
    await expect(instructor.getByRole('button',{name:'Start',exact:true})).toHaveCount(0);
    const evidenceDir='docs/bee-world-batch-4h-e2-frontend';await fs.mkdir(evidenceDir,{recursive:true});
    await buyer.getByTestId('session-workflow').screenshot({path:`${evidenceDir}/live-student-workflow.png`,mask:[buyer.getByTestId('session-workflow').locator('dd').nth(1)]});
    await instructor.getByTestId('session-workflow').screenshot({path:`${evidenceDir}/live-instructor-workflow.png`,mask:[instructor.getByTestId('session-workflow').locator('dd').nth(1)]});
    await fs.writeFile(`${evidenceDir}/live-workflow-responses.json`,JSON.stringify({result:'PASS',backendBranch:'backend/bee-world-4h-e1',backendHead:'110c87a84e56c8e5aab95e4eb28c63638c7154ea',runtimeBuild:'dabd4a060cf8a22e941ecb232fbd1dd7a199e1db',databaseMigrationsApplied:16,sessionId,phase:'Briefing',independentContexts:contexts.length,workflowResponses:requests,authorizedStudentWorkspaceResponses:workspaces},null,2)+'\n');
    console.log(`E1 live workflow passed: session=${sessionId}; independently authenticated contexts=${contexts.length}; successful workflow requests=${requests.length}; successful student workspaces=${workspaces.length}.`);
  } finally {await Promise.all(contexts.map(context=>context.close()));}
});
