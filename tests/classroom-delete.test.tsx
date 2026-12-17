import { expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { RuntimeProvider } from '../src/app/runtime';
import { ClassroomListPage } from '../src/features/instructor/classrooms';
import { ApiClient } from '../src/lib/api/client';
import { createQueryClient } from '../src/lib/api/query';
import { AuthSession } from '../src/lib/auth/session';
import { json, sessionTransport, tokens, vault } from './helpers';

it('previews and explicitly confirms classroom closure with an idempotency key', async () => {
  let items = [{ classroomId: 'class-1', name: 'Econ 101', courseId: 'c', courseCode: 'EC1', courseName: 'Economics' }];
  const calls: Array<{ path: string; method: string; headers: Headers; body?: unknown }> = [];
  const impact={classroomId:'class-1',impactToken:'fresh-impact',sessions:[{sessionId:'s1',previousStatus:'Running',status:'Cancelled',roundNumber:1,phase:'Briefing'}],activeSessions:1,activeParticipations:2,activeStudents:2,enrollments:2,activeRoles:2,readyFlags:1,activeJoinCodes:1,pendingAdmissions:0,preservedSubmissions:0,preservedCorrections:0,preservedSnapshots:1,closure:{canInvoke:true,blockers:[]}};
  const transport = vi.fn<typeof fetch>(async (input, init) => {
    const path=String(input),method=init?.method??'GET',headers=new Headers(init?.headers);const body=init?.body?JSON.parse(String(init.body)):undefined;calls.push({path,method,headers,body});
    if(path.endsWith('/auth/login'))return json(tokens('Instructor'));
    if(path.startsWith('/api/v1/classrooms?'))return json({items,page:1,pageSize:25,totalCount:items.length});
    if(path.endsWith('/closure-impact'))return json(impact);
    if(path.endsWith('/closure')&&method==='POST'){items=[];return json({operationId:'op-1',classroomId:'class-1',actorUserId:'instructor',reason:body.reason,completionStatus:'Committed',closedAt:'2026-12-16T00:00:00Z',impact});}
    throw new Error(`Unexpected request ${method} ${path}`);
  });
  const api=new ApiClient('',undefined,sessionTransport(transport));const auth=new AuthSession(api,vault());const queries=createQueryClient();await auth.login({email:'instructor@example.test',password:'fixture-only'});
  render(<RuntimeProvider runtime={{api,auth,queries}}><MemoryRouter><ClassroomListPage/></MemoryRouter></RuntimeProvider>);
  await userEvent.click(await screen.findByRole('button',{name:'Close classroom'}));
  expect(await screen.findByText(/Active simulations will be marked Cancelled/)).toBeVisible();
  expect(calls.some(c=>c.path.endsWith('/closure-impact'))).toBe(true);
  const submit=screen.getByRole('button',{name:'Confirm classroom closure'});expect(submit).toBeDisabled();
  await userEvent.type(screen.getByLabelText('Reason for closure'),'End of term');
  await userEvent.click(screen.getByRole('checkbox'));
  await userEvent.click(submit);
  await waitFor(()=>expect(screen.queryByText('Econ 101')).toBeNull());
  const request=calls.find(c=>c.method==='POST'&&c.path.endsWith('/closure'))!;
  expect(request.body).toEqual({impactToken:'fresh-impact',confirm:true,reason:'End of term'});
  expect(request.headers.get('Idempotency-Key')).toBeTruthy();
  queries.clear();
});
