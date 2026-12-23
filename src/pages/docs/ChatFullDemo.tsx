import { PageHeader } from '@lede/blocks/page-header';
import { lastInputWasTouch } from '@lede/input-modality';
import { EMBEDDED } from '@/pages/layouts/embedded';
import { ScriptedChat } from './ScriptedChat';

/** Chat with the whole window to itself, as an app that is only a chat would have it. */
export function ChatFullDemo() {
  return (
    <main className="docs-chat-full">
      <PageHeader title="Chat demo" back={EMBEDDED ? undefined : { href: '/blocks/chat', label: 'Chat' }} backOnEscape={false} />
      <ScriptedChat
        autoFocus={!lastInputWasTouch()}
        attachments
        keepSuggestions
        empty={(
          <div className="docs-chat-welcome">
            <h2 className="text-title-2">What can I help with?</h2>
            <p className="docs-intro">Daybook answers from a script here, and nothing you type leaves this page.</p>
          </div>
        )}
      />
    </main>
  );
}
