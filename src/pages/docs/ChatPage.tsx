import { PageHeader } from '@lede/blocks/page-header';
import { Button } from '@lede/button';
import { CHAT_PREVIEW } from '@/data/chat-script';
import { CodeExample } from './CodeExample';
import PAGE_CODE from './ChatFullDemo.tsx?raw';
import { ScriptedChat } from './ScriptedChat';
import WIRING_CODE from './ScriptedChat.tsx?raw';
import STAND_IN_CODE from '@/data/use-scripted-chat.ts?raw';
import { Live, ReferenceLinks } from './twin';

/* The Chat guide: a live chat that answers from a script, then how to wire it to the AI SDK. The Blocks page links here. */

const USE_CHAT = `import { useChat } from '@ai-sdk/react';
import { lastAssistantMessageIsCompleteWithApprovalResponses } from 'ai';
import { Chat } from '@/components/lede/blocks/chat';

export function Assistant() {
  const { messages, status, error, sendMessage, stop, regenerate, addToolApprovalResponse } = useChat({
    // Once the person answers every Allow or Deny, the reply carries on by itself.
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
  return (
    <div style={{ height: '100dvh' }}>
      <Chat
        assistant="Daybook"
        messages={messages}
        status={status}
        error={error}
        onSend={sendMessage}
        onStop={stop}
        onRetry={regenerate}
        onApproval={addToolApprovalResponse}
        suggestions={['How’s my week?', 'Archive my old newsletters']}
      />
    </div>
  );
}`;

const RENDER_PART = `<Chat
  {...chat}
  renderPart={(part) =>
    part.type === 'data-weather' ? <WeatherCard {...(part as { data: Weather }).data} /> : undefined
  }
/>`;

/** A short chat that already holds one exchange, for the Blocks page. It answers like the demo. */
export const ChatPreview = () => (
  <div className="docs-chat-demo docs-chat-preview">
    <ScriptedChat initial={CHAT_PREVIEW} headingLevel={3} />
  </div>
);

export function ChatPage() {
  return (
    <div className="ld-flow">
      <PageHeader title="Chat" back={{ href: '/blocks', label: 'Blocks' }} summary="A conversation with an assistant and the composer under it. It takes what the AI SDK’s useChat() returns, and shows Markdown, reasoning, tool calls and approvals as they stream." />
      <ReferenceLinks items={['chat']} />

      <section aria-labelledby="chat-try" className="docs-section">
        <h2 id="chat-try" className="text-title-3">Try it</h2>
        <p className="docs-intro">The replies here come from a script that streams like a model, with the same messages and status <code>useChat()</code> gives. The full demo gives the chat the whole window, as an app that is only a chat would.</p>
        <div><Button variant="tinted" href="/blocks/chat/demo">Open the full demo</Button></div>
        <Live>
          <div className="docs-chat-demo">
            <ScriptedChat
              headingLevel={3}
              attachments
              empty={<p className="docs-intro">Daybook answers from a script here. Ask about your week, your 1:1, old newsletters or how to install the chat, or lose the connection to see a reply fail.</p>}
            />
          </div>
        </Live>
      </section>

      <section aria-labelledby="chat-use" className="docs-section">
        <h2 id="chat-use" className="text-title-3">Use it with the AI SDK</h2>
        <p className="docs-intro">Chat needs no <code>ai</code> package of its own: its message shapes are the AI SDK’s, written out. Pass <code>useChat()</code>’s values straight in, and give Chat a height, since it fills its parent and scrolls the conversation inside itself.</p>
        <CodeExample label="Code for a chat on useChat()" language="tsx" code={USE_CHAT} defaultOpen />
      </section>

      <section aria-labelledby="chat-parts" className="docs-section">
        <h2 id="chat-parts" className="text-title-3">What a reply shows</h2>
        <ul className="docs-intro">
          <li><strong>Text</strong> as Markdown: paragraphs, lists, tables, quotes and code, which shows in a CodeBlock.</li>
          <li><strong>Reasoning</strong> on one line that opens while the model thinks and closes when it’s done.</li>
          <li><strong>Tool calls</strong> as a list of steps, each a verb, what it acted on and its state in words, such as “Read RELEASING.md Done”. Each opens to its input and output.</li>
          <li><strong>Approvals</strong> in the list of steps: a call that waits for the person asks with Allow and Deny, and focus moves to the step once they answer.</li>
          <li><strong>Files and sources</strong>: pictures show inline, other files and source links under the text.</li>
        </ul>
        <p className="docs-intro">Draw a part yourself, such as a <code>data-*</code> part your server streams, with <code>renderPart</code>. Return <code>undefined</code> to leave a part to Chat. Its third argument says whether the reply still streams. <code>renderAfter</code> adds more under a message, such as notes on what the person did there, and <code>failure</code> marks a reply that streamed to its end but has nothing to show as failed, with Try again.</p>
        <CodeExample label="Code for a part of your own" language="tsx" code={RENDER_PART} />
      </section>

      <section aria-labelledby="chat-keys" className="docs-section">
        <h2 id="chat-keys" className="text-title-3">Keys, focus and scrolling</h2>
        <ul className="docs-intro">
          <li>Enter sends and Shift+Enter starts a new line, except while an input method composes. While a reply streams, Send is Stop, and Escape stops it from the composer or the conversation.</li>
          <li>A message sent while a reply streams waits for it to end, then goes, and a line above the composer says so. Escape cancels it before it stops the reply, and its text goes back in the composer when that’s empty. A question from elsewhere, such as a link, goes through <code>ask</code> the same way.</li>
          <li>A reply that fails or that the person stops keeps its mark after the next question. Allow and Deny stay only on the latest reply: a step the person asked past reads “Not answered”.</li>
          <li>Focus stays in the composer as the person sends, stops or retries, and it never falls to the page when a control leaves, such as Stop as the reply ends. Escape in the composer never leaves the page. <code>autoFocus</code> starts focus there, for a page that is only the chat. Edit puts a message back in the composer and sets the draft there aside until the person sends or cancels. Sending replaces that message and the replies after it, as <code>sendMessage</code> does with a <code>messageId</code>. After a tap, focus rests on the conversation so the on-screen keyboard stays down.</li>
          <li>A new question moves to the top of the conversation and its reply streams in below it, then the view follows the reply’s end. Scrolling by wheel, touch or keys stops the follow, and Jump to latest comes back. Copy, Retry and Edit have their room from the start, so nothing moves as a reply ends.</li>
          <li>Markdown that is still arriving shows finished: bold and code close as they’re typed, and a table waits for its columns.</li>
          <li>With <code>attachments</code>, files can be picked, dropped or pasted.</li>
          <li>A status line tells assistive tech when a reply starts and its first sentence when it ends, instead of reading every word as it arrives.</li>
        </ul>
      </section>

      <section aria-labelledby="chat-demo" className="docs-section">
        <h2 id="chat-demo" className="text-title-3">How the full demo is built</h2>
        <p className="docs-intro">The <a href="/blocks/chat/demo">full demo</a> is Chat, a page header and a script that stands in for the model, so it runs with no server and no key. Try it in this order to see every part:</p>
        <ol className="docs-intro list-decimal ps-5">
          <li><strong>“How’s my week?”</strong> thinks, reads a calendar and answers with a table. The view follows it down.</li>
          <li><strong>“Move my 1:1 to Friday”</strong> finds a time, then asks before it moves anything. Allow it or deny it.</li>
          <li><strong>“How do I install the chat?”</strong> streams code. Send another question before it ends to see it wait, or press Escape to stop.</li>
          <li><strong>“Lose the connection”</strong> fails partway, and Try again answers in full.</li>
        </ol>
        <p className="docs-intro">It takes three files. Put <code>useChat()</code> in place of <code>useScriptedChat()</code> in the second and the rest stays as it is.</p>
        <CodeExample label="The page: ChatFullDemo.tsx" language="tsx" code={PAGE_CODE} />
        <CodeExample label="The wiring: ScriptedChat.tsx" language="tsx" code={WIRING_CODE} />
        <CodeExample label="The stand-in for useChat(): use-scripted-chat.ts" language="tsx" code={STAND_IN_CODE} />
        <p className="docs-intro">What it says is data, in <code>src/data/chat-script.ts</code>: each reply is the words it answers to and its steps, a thought, some text or a tool call. A tool call with <code>deniedText</code> asks first. Add <code>?speed=0</code> to the address for instant replies, as the tests do.</p>
      </section>
    </div>
  );
}
