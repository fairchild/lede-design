import * as React from 'react';
import { AgentPlan, type AgentStepState } from '@lede/blocks/agent-plan';
import { AgentQuestions, type AgentAnswers } from '@lede/blocks/agent-questions';
import { Button } from '@lede/button';

const STEPS = ['Find a room for 12', 'Check it against everyone’s calendar', 'Book it and send invites'];

/** Answer the questions, start the plan, and each press of Next step moves it on, as an agent's own progress would. */
export function PlanDemo() {
  const [answers, setAnswers] = React.useState<AgentAnswers>();
  const [at, setAt] = React.useState(-1);
  const stateOf = (i: number): AgentStepState => (i < at ? 'done' : i === at ? 'doing' : 'todo');
  const startOver = () => { setAnswers(undefined); setAt(-1); };
  return (
    <>
      <AgentQuestions
        title="2 questions before I book"
        summary="Then I’ll show you the plan"
        questions={[
          { id: 'day', question: 'Which day suits the team?', options: ['Tuesday', { value: 'thu', label: 'Thursday', hint: 'Two people are away.' }] },
          { id: 'needs', question: 'What does the room need?', options: ['A screen', 'Lunch', 'Step-free access'], multiple: true },
        ]}
        answers={answers}
        onAnswer={setAnswers}
      />
      <AgentPlan
        title="Plan for the offsite"
        steps={STEPS.map((title, i) => ({ id: title, title, state: stateOf(i), detail: i === 0 && at > 0 ? 'Harbor Hall, until 5 PM' : undefined }))}
        proposed={at < 0}
        actions={at < 0
          ? <Button variant="filled" disabled={!answers} onClick={() => setAt(0)}>Start</Button>
          : at < STEPS.length ? <Button onClick={() => setAt(at + 1)}>Next step</Button> : <Button onClick={startOver}>Start over</Button>}
      />
    </>
  );
}
