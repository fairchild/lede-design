import { useSearchParams } from 'react-router';
import { PageHeader } from '@lede/blocks/page-header';
import { Chat } from '@lede/blocks/chat';
import { CHAT_SUGGESTIONS, useScriptedChat } from '@/data/chat-script';
import { EMBEDDED } from '@/pages/layouts/embedded';

/*
 * The Chat block with the whole window to itself, as an app that is only a chat would have it: a header, and the
 * conversation and composer filling the rest. The replies come from the same script as the guide's demo.
 */
export function ChatFullDemo() {
  const [params] = useSearchParams();
  const chat = useScriptedChat({ speed: params.has('speed') ? Number(params.get('speed')) : undefined });
  return (
    <main className="docs-chat-full">
      <PageHeader
        title="Chat demo"
        // Escape belongs to the chat here: it stops a reply or cancels a held message, and leaving would lose the conversation.
        backOnEscape={false}
        back={EMBEDDED ? undefined : { href: '/blocks/chat', label: 'Chat' }}
        summary="Daybook answers from a script that streams like a model. Nothing you type leaves this page."
      />
      <Chat
        assistant="Daybook"
        messages={chat.messages}
        status={chat.status}
        error={chat.error}
        onSend={chat.sendMessage}
        onStop={chat.stop}
        onRetry={chat.regenerate}
        onApproval={chat.addToolApprovalResponse}
        attachments
        keepSuggestions
        empty={<p className="docs-intro">Ask about your week, how to install the chat or your old newsletters, or try a reply that fails. Send another question while a reply streams, stop one with Escape, or edit what you asked.</p>}
        suggestions={CHAT_SUGGESTIONS}
      />
    </main>
  );
}
