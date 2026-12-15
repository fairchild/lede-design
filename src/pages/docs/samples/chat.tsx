import * as React from 'react';
import { Chat, type ChatMessageData } from '@/components/lede/blocks/chat';

const MESSAGES: ChatMessageData[] = [
  { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'What’s left on my calendar this week?' }] },
  {
    id: 'a1',
    role: 'assistant',
    parts: [
      { type: 'tool-getCalendar', toolCallId: 'c1', state: 'output-available', input: { range: 'This week' }, output: { events: 4 } },
      { type: 'text', text: 'You have **4 meetings** left, and Thursday afternoon is the busiest stretch.' },
    ],
  },
];

export function CalendarChat() {
  const [messages, setMessages] = React.useState(MESSAGES);
  return (
    <div style={{ height: 420 }}>
      <Chat
        assistant="Daybook"
        messages={messages}
        status="ready"
        onSend={({ text }) => setMessages((m) => [...m, { id: `u${m.length}`, role: 'user', parts: [{ type: 'text', text }] }])}
      />
    </div>
  );
}
