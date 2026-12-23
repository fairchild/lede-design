import * as React from 'react';
import { messageText, type ChatMessageData } from './chat-messages';

interface Edit { messageId: string; textSetAside: string }
interface DraftProps { draft?: string; onDraftChange?: (draft: string) => void }

export function useChatDraft({ draft, onDraftChange }: DraftProps, composer: React.RefObject<HTMLTextAreaElement | null>) {
  const [ownText, setOwnText] = React.useState('');
  const [edit, setEdit] = React.useState<Edit>();
  const text = draft ?? ownText;

  const setText = (next: string) => {
    setOwnText(next);
    onDraftChange?.(next);
  };

  const focusAtEnd = () => {
    const end = composer.current?.value.length ?? 0;
    composer.current?.focus();
    composer.current?.setSelectionRange(end, end);
  };

  const startEdit = (message: ChatMessageData) => {
    setEdit({ messageId: message.id, textSetAside: edit?.textSetAside ?? text });
    setText(messageText(message));
    requestAnimationFrame(focusAtEnd);
  };

  const endEdit = () => {
    setText(edit?.textSetAside ?? '');
    setEdit(undefined);
  };

  return { text, setText, editingId: edit?.messageId, startEdit, endEdit };
}
