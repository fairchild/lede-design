import * as React from 'react';
import { AgentPlan, type AgentPlanStep } from '@/components/lede/blocks/agent-plan';
import { AgentQuestions, type AgentAnswers } from '@/components/lede/blocks/agent-questions';
import { Button } from '@/components/lede/button';

export function OffsiteAssistant({ steps, onAnswers, onStart }: { steps: AgentPlanStep[]; onAnswers: (answers: AgentAnswers) => void; onStart: () => void }) {
  const [answers, setAnswers] = React.useState<AgentAnswers>();
  const [started, setStarted] = React.useState(false);
  return (
    <>
      <AgentQuestions
        title="2 questions before I book"
        questions={[
          { id: 'day', question: 'Which day suits the team?', options: ['Tuesday', 'Thursday'] },
          { id: 'needs', question: 'What does the room need?', options: ['A screen', 'Lunch', 'Step-free access'], multiple: true },
        ]}
        answers={answers}
        onAnswer={(given) => { setAnswers(given); onAnswers(given); }}
      />
      {answers ? (
        <AgentPlan
          title="Plan for the offsite"
          steps={steps}
          proposed={!started}
          actions={started ? null : <Button variant="filled" onClick={() => { setStarted(true); onStart(); }}>Start</Button>}
        />
      ) : null}
    </>
  );
}
