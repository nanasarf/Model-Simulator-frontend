import {fireEvent,render,screen} from '@testing-library/react';
import {expect,it,vi} from 'vitest';
import {SessionWorkflowPanel} from '../src/features/simulation/SessionWorkflowPanel';
import {workflowFixture} from './helpers';
import type {SessionWorkflowView} from '../src/types/session-workflow-v1';

it('offers lobby readiness only when the server permits it and separates it from phase readiness',()=>{
  const workflow=workflowFixture('student','Draft','Briefing') as SessionWorkflowView;
  workflow.participant!.lobbyReady=false;workflow.participant!.changeLobbyReadiness={canInvoke:true,blockers:[]};
  workflow.participant!.roundReadinessRequired=false;
  const onLobbyReady=vi.fn();render(<SessionWorkflowPanel workflow={workflow} loading={false} instructor={false} history={[]} actions={[]} role="BUYER" teamId="team" onLobbyReady={onLobbyReady}/>);
  fireEvent.click(screen.getByRole('button',{name:'Mark ready for launch'}));expect(onLobbyReady).toHaveBeenCalledWith(true);
  expect(screen.queryByRole('button',{name:'Mark this phase ready'})).toBeNull();expect(screen.getByText(/Round readiness is not required during Briefing/)).toBeVisible();
});

it('does not offer round readiness while briefing is non-ready even if an invalid endpoint could be called',()=>{
  const workflow=workflowFixture('student','Running','Briefing') as SessionWorkflowView;
  workflow.participant!.roundReadinessRequired=false;workflow.participant!.roundReadinessAccepted=false;
  const onRoundReady=vi.fn();render(<SessionWorkflowPanel workflow={workflow} loading={false} instructor={false} history={[]} actions={[]} role="BUYER" teamId="team" onRoundReady={onRoundReady}/>);
  expect(screen.queryByRole('button',{name:/round ready|phase ready/i})).toBeNull();expect(onRoundReady).not.toHaveBeenCalled();
});

it('explains missing required work instead of enabling readiness before submission or confirmation',()=>{
  const workflow=workflowFixture('student','Running','Decision') as SessionWorkflowView;
  workflow.participant!.roundReadinessRequired=true;workflow.participant!.roundReadinessAccepted=true;workflow.participant!.mustSubmitBeforeReady=true;workflow.participant!.setReady={canInvoke:false,blockers:[{code:'readiness.submission_required',message:'Submit first.'}]};
  render(<SessionWorkflowPanel workflow={workflow} loading={false} instructor={false} history={[]} actions={[]} role="BUYER" teamId="team"/>);
  expect(screen.queryByRole('button',{name:'Mark this phase ready'})).toBeNull();expect(screen.getByText(/Submit the required action and confirm/)).toBeVisible();
});

it('renders only backend-permitted instructor commands and scenario-reported transitions',()=>{
  const workflow=workflowFixture('instructor','Running','Briefing') as SessionWorkflowView;
  workflow.instructor!.pause={canInvoke:true,blockers:[]};workflow.instructor!.start={canInvoke:false,blockers:[{code:'session.status_conflict',message:'Already started.'}]};
  workflow.nextTransitions=[{targetPhase:'Decision',command:'advance-phase',advancesRound:false,permission:{canInvoke:true,blockers:[]}}];
  const onCommand=vi.fn(),onAdvance=vi.fn();render(<SessionWorkflowPanel workflow={workflow} loading={false} instructor history={[]} actions={[]} role="Instructor" teamId={null} onCommand={onCommand} onAdvance={onAdvance}/>);
  expect(screen.queryByRole('button',{name:'Start'})).toBeNull();fireEvent.click(screen.getByRole('button',{name:'Pause'}));fireEvent.click(screen.getByRole('button',{name:'Advance to Decision'}));
  expect(onCommand).toHaveBeenCalledWith('pause');expect(onAdvance).toHaveBeenCalledWith('Decision');expect(screen.queryByRole('textbox',{name:/phase/i})).toBeNull();
});
