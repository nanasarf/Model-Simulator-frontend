import { afterEach,expect,it,vi } from 'vitest';
import { cleanup,render,screen } from '@testing-library/react';
import { MemoryRouter,Route,Routes } from 'react-router-dom';
import { RuntimeProvider } from '../src/app/runtime';
import { ApiClient } from '../src/lib/api/client';
import { AuthSession } from '../src/lib/auth/session';
import { createQueryClient } from '../src/lib/api/query';
import { PublishedVersionPage } from '../src/features/scenarios/library';
import { json,sessionTransport,tokens,vault } from './helpers';

afterEach(()=>{cleanup();sessionStorage.clear();});

it('does not label a published v2-compatible market scenario as unresolved D3',async()=>{
  const transport:typeof fetch=async input=>{
    const path=String(input);
    if(path.endsWith('/scenario-versions/v2'))return json({publishedVersionId:'v2',simulationDefinitionId:'definition',title:'Honeyville policy v2',modelIdentifier:'Economics.CompetitiveMarket',modelVersion:'1.0.0',scenarioVersionNumber:1,publishedAt:'2026-11-30T00:00:00Z',isLatest:true,immutable:true,sourceScenarioArchived:false,launchable:true,launchabilityReason:null});
    if(path.includes('/classrooms?'))return json({items:[],page:1,pageSize:100,totalCount:0});
    return json([]);
  };
  const wrapped:typeof fetch=(input,init)=>String(input).endsWith('/auth/refresh')?Promise.resolve(json(tokens('Instructor'))):transport(input,init);
  const api=new ApiClient('',undefined,sessionTransport(wrapped));const auth=new AuthSession(api,vault(tokens('Instructor')));await auth.initialize();
  const queries=createQueryClient();
  render(<RuntimeProvider runtime={{api,auth,queries}}><MemoryRouter initialEntries={['/instructor/scenarios/versions/v2']}><Routes><Route path="/instructor/scenarios/versions/:versionId" element={<PublishedVersionPage/>}/></Routes></MemoryRouter></RuntimeProvider>);
  expect(await screen.findByText('Publication and launch eligibility do not establish classroom readiness. Review the active session policy and authoritative readiness information before class.')).toBeVisible();
  expect(screen.queryByText(/D3 submission policy remains unresolved/)).toBeNull();
  queries.clear();
});
