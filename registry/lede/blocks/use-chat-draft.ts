'use client';

import * as React from 'react';
import { messageText, type ChatMessageData } from './chat-messages';

interface Draft { text: string; files: File[] }
interface Edit { messageId: string; draftSetAside: Draft }
interface DraftProps { draft?: string; onDraftChange?: (draft: string) => void }

const EMPTY: Draft = { text: '', files: [] };

export function useChatDraft({ draft: givenText, onDraftChange }: DraftProps, composer: React.RefObject<HTMLTextAreaElement | null>) {
  const [ownText, setOwnText] = React.useState('');
  const [files, setFiles] = React.useState<File[]>([]);
  const [edit, setEdit] = React.useState<Edit>();
  const text = givenText ?? ownText;

  const setText = (next: string) => {
    setOwnText(next);
    onDraftChange?.(next);
  };

  const setDraft = (next: Draft) => {
    setText(next.text);
    setFiles(next.files);
  };

  React.useLayoutEffect(() => {
    if (!edit || !composer.current) return;
    const end = composer.current.value.length;
    composer.current.focus();
    composer.current.setSelectionRange(end, end);
  }, [edit]);

  const startEdit = (message: ChatMessageData) => {
    setEdit({ messageId: message.id, draftSetAside: edit?.draftSetAside ?? { text, files } });
    setDraft({ text: messageText(message), files: [] });
  };

  const endEdit = () => {
    setDraft(edit?.draftSetAside ?? EMPTY);
    setEdit(undefined);
  };

  const isEmpty = !text.trim() && !files.length;
  return { text, files, isEmpty, setText, setFiles, setDraft, editingId: edit?.messageId, startEdit, endEdit };
}
