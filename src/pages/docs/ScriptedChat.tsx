import { useSearchParams } from 'react-router';
import { Chat, type ChatProps } from '@lede/blocks/chat';
import { CHAT_SUGGESTIONS, suggestionsAfter } from '@/data/chat-script';
import { useScriptedChat, type ScriptedChatOptions } from '@/data/use-scripted-chat';

type ScriptedChatProps = Partial<ChatProps> & Pick<ScriptedChatOptions, 'initial'>;

/** Chat wired as an app wires it to `useChat()`, with a script in the model’s place. `?speed=0` makes replies instant. */
export function ScriptedChat({ initial, ...chatProps }: ScriptedChatProps) {
  const [params] = useSearchParams();
  const { messages, status, error, sendMessage, stop, regenerate, addToolApprovalResponse } = useScriptedChat({ initial, speed: Number(params.get('speed') ?? 1) });
  return (
    <Chat
      assistant="Daybook"
      messages={messages}
      status={status}
      error={error}
      onSend={sendMessage}
      onStop={stop}
      onRetry={regenerate}
      onApproval={addToolApprovalResponse}
      suggestions={chatProps.keepSuggestions ? suggestionsAfter(messages) : CHAT_SUGGESTIONS}
      {...chatProps}
    />
  );
}
