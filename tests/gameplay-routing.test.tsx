import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {RuntimeProvider} from '../src/app/runtime';
import {AppRoutes} from '../src/app/router';
import {ApiClient} from '../src/lib/api/client';
import {AuthSession} from '../src/lib/auth/session';
import {createQueryClient} from '../src/lib/api/query';
import {classifyGameplayMetadata} from '../src/features/simulation/gameplay-routing';
import type {SessionRecoveryView} from '../src/types/sessions';
import {laboratoryWorkspace,laboratoryWorkspaceV2,teamId} from './paired-quotation-fixtures';
import {json,recovery,sessionId,tokens,userId,vault,sessionTransport} from './helpers';

const hub=vi.hoisted(()=>({events:new Map<string,(...args:unknown[])=>void>()}));
vi.mock('../src/lib/signalr/session-connection',async importOriginal=>{
 const original=await importOriginal<typeof import('../src/lib/signalr/session-connection')>();
 return {...original,createConnection:()=>({start:async()=>{},stop:async()=>{},invoke:async()=>{},on:(name:string,fn:(...args:unknown[])=>void)=>hub.events.set(name,fn),off:(name:string)=>hub.events.delete(name),onreconnecting:()=>{},onreconnected:()=>{},onclose:()=>{}})};
});

afterEach(()=>{cleanup();hub.events.clear();});
const v1={identifier:'Honeyville.PairedQuotation',version:1} as const;
const v2={identifier:'Honeyville.PairedQuotation',version:2} as const;

function recovered(gameplay:SessionRecoveryView['gameplay']|undefined,modelIdentifier='Economics.CompetitiveMarket',role='Student',phase='Decision'){
 const value:SessionRecoveryView={...recovery,modelIdentifier,modelVersion:'1.0.0',status:'Running',phase,roundNumber:1,teamId,roleCodes:['BUYER'],participants:role==='Student'?[{userId,teamId,isReady:true,roles:['BUYER']}]:[],availableActions:[{code:'NATIVE_ACTION',requiredCapability:'NATIVE_ACTION',availablePhases:['Decision'],constraints:null}]};
 if(gameplay!==undefined)value.gameplay=gameplay;
 return value;
}

async function routed({gameplay,modelIdentifier,role='Student',phase='Decision',session=sessionId,missing=false}:{gameplay?:SessionRecoveryView['gameplay'];modelIdentifier?:string;role?:'Student'|'Instructor';phase?:string;session?:string;missing?:boolean}){
 const state=recovered(gameplay,modelIdentifier,role,phase);state.sessionId=session;if(missing)delete state.gameplay;
 const urls:string[]=[];
 const transport:typeof fetch=async(input)=>{
  const path=String(input);urls.push(path);
  if(path.endsWith('/auth/refresh'))return json(tokens(role));
  if(path.includes('/state'))return json(state);
  if(path.includes('/history'))return json([]);
  if(path.endsWith('/lobby'))return json({sessionId:session,scenarioTitle:'Routing fixture',teams:[{teamId,name:'Team A'}]});
  if(path.endsWith('/workspace'))return json(gameplay?.version===2?laboratoryWorkspaceV2({sessionId:session}):laboratoryWorkspace({sessionId:session}));
  if(path.endsWith('/setup'))return json({session:{},classroom:{id:'class',name:'Course'},teams:[],participants:[],availableRoles:[],roleAssignments:[],readiness:{isReady:true,blockers:[]}});
  if(path.endsWith('/console'))return json({sessionId:session,phase,round:1,teams:[]});
  if(path.endsWith('/decision-readiness'))return json({protocolVersion:2,sessionId:session,period:1,phase,sessionStatus:'Running',teams:[]});
  throw Error(`Unexpected request: ${path}`);
 };
 const api=new ApiClient('',undefined,sessionTransport(transport));const auth=new AuthSession(api,vault(tokens(role)));await auth.initialize();const queries=createQueryClient();
 const path=role==='Instructor'?`/instructor/sessions/${session}/runtime`:`/student/sessions/${session}`;
 const view=render(<RuntimeProvider runtime={{api,auth,queries}}><MemoryRouter initialEntries={[path]}><AppRoutes/></MemoryRouter></RuntimeProvider>);
 return {...view,urls,queries};
}

describe('frozen gameplay classification',()=>{
 it('distinguishes null, exact v1/v2, unknown versions and absent metadata',()=>{
  expect(classifyGameplayMetadata({gameplay:null})).toEqual({kind:'native'});
  expect(classifyGameplayMetadata({gameplay:v1})).toEqual({kind:'paired-quotation',version:1});
  expect(classifyGameplayMetadata({gameplay:v2})).toEqual({kind:'paired-quotation',version:2});
  expect(classifyGameplayMetadata({gameplay:{identifier:'Future.Lab',version:7}})).toEqual({kind:'unsupported',identifier:'Future.Lab',version:7});
  expect(classifyGameplayMetadata({gameplay:{identifier:'Honeyville.PairedQuotation',version:9}})).toEqual({kind:'unsupported',identifier:'Honeyville.PairedQuotation',version:9});
  expect(classifyGameplayMetadata({})).toEqual({kind:'metadata-unavailable'});
 });
});

describe('session workspace policy routing',()=>{
 it.each(['Student','Instructor'] as const)('routes an unbound native CompetitiveMarket %s without laboratory requests',async role=>{
  const view=await routed({gameplay:null,role});
  if(role==='Student')expect(await screen.findByText('Every exchange tells a story.')).toBeVisible();
  else expect(await screen.findByRole('heading',{name:'Instructor controls'})).toBeVisible();
  await waitFor(()=>expect(view.urls.some(x=>x.includes('/state'))).toBe(true));
  expect(view.urls.some(x=>x.includes('/api/v1/economics/competitive-market/sessions/'))).toBe(false);
  expect(screen.queryByText(/D3 submission policy is unresolved/)).toBeNull();
  view.unmount();view.queries.clear();
 });

 it('keeps native ShortRunMacro adapter rendering for an explicit null gameplay binding',async()=>{
  await routed({gameplay:null,modelIdentifier:'Economics.ShortRunMacro'});
  expect(await screen.findByRole('heading',{name:'Authorized economic state'})).toBeVisible();
 });

 it('routes v1 students to the v1 workspace and v1 instructors without v2 readiness or correction requests',async()=>{
  const student=await routed({gameplay:v1});expect(await screen.findByTestId('academic-workspace')).toBeVisible();expect(student.urls.some(x=>x.endsWith('/workspace'))).toBe(true);expect(student.urls.some(x=>x.includes('/decision-readiness'))).toBe(false);student.unmount();student.queries.clear();
  const instructor=await routed({gameplay:v1,role:'Instructor'});expect(await screen.findByText(/D3 submission policy is unresolved/)).toBeVisible();expect(instructor.urls.some(x=>x.endsWith('/console'))).toBe(true);expect(instructor.urls.some(x=>x.includes('/decision-readiness'))).toBe(false);expect(instructor.urls.some(x=>x.includes('/quotation-slots/reopen'))).toBe(false);instructor.unmount();instructor.queries.clear();
 });

 it('routes v2 students and instructors to the authoritative v2 endpoints',async()=>{
  const student=await routed({gameplay:v2});expect(await screen.findByTestId('academic-workspace')).toBeVisible();expect(student.urls.some(x=>x.endsWith('/workspace'))).toBe(true);student.unmount();student.queries.clear();
  const instructor=await routed({gameplay:v2,role:'Instructor'});expect(await screen.findByRole('heading',{name:'Authoritative policy v2 readiness'})).toBeVisible();expect(instructor.urls.some(x=>x.endsWith('/decision-readiness'))).toBe(true);instructor.unmount();instructor.queries.clear();
 });

 it.each([
  ['unknown identifier',{identifier:'Future.Laboratory',version:3}],
  ['known identifier with unsupported version',{identifier:'Honeyville.PairedQuotation',version:8}],
 ] as const)('fails safely for %s on student and instructor routes',async(_label,gameplay)=>{
  for(const role of ['Student','Instructor'] as const){const view=await routed({gameplay,role});expect(await screen.findByRole('heading',{name:'Gameplay policy not supported'})).toBeVisible();expect(view.urls.some(x=>x.includes('/api/v1/economics/competitive-market/sessions/'))).toBe(false);if(role==='Instructor')expect(screen.getByRole('heading',{name:'Instructor controls'})).toBeVisible();view.unmount();view.queries.clear();}
 });

 it.each(['Student','Instructor'] as const)('does not guess when gameplay metadata is absent for %s',async role=>{
  const view=await routed({role,missing:true});expect(await screen.findByRole('heading',{name:'Gameplay metadata unavailable'})).toBeVisible();expect(view.urls.some(x=>x.includes('/api/v1/economics/competitive-market/sessions/'))).toBe(false);view.unmount();view.queries.clear();
 });
});
