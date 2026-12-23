'use client';

import * as React from 'react';
import { Button } from '../button';
import { withLabels } from '../cn';
import { chatLabels, type ChatLabels } from './chat-labels';
import { isEscape, isPlainEnter } from './chat-keys';

export interface ChatComposerProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Sends the words and files. Return `false` to keep them in the composer. */
  onSend: (text: string, files?: FileList) => boolean | void;
  /**
   * Whether a reply is streaming: Send becomes Stop, and Escape stops it. With `holdWhileBusy`, text in the field
   * still sends, through Enter or a Send beside Stop, for `onSend` to hold until the reply ends.
   */
  busy?: boolean;
  onStop?: () => void;
  /** Whether the person is editing an earlier message, which shows a note and Cancel above the field. */
  editing?: boolean;
  onCancelEdit?: () => void;
  /** Whether it takes files, and which: `true`, or an `accept` list. Default `false`. */
  attachments?: boolean | string;
  /** The files on the message, to hold them yourself. Pair it with `onFilesChange`. */
  files?: File[];
  onFilesChange?: (files: File[]) => void;
  placeholder?: string;
  /**
   * Whether text sent while a reply streams goes to `onSend`, for it to hold until the reply ends, with a Send beside
   * Stop. Chat passes `true`. Default `false`: while busy, Enter and Send do nothing.
   */
  holdWhileBusy?: boolean;
  /** Whether Escape cancels an edit or stops the reply. Chat passes `false` and handles Escape around the composer. Default `true`. */
  escape?: boolean;
  labels?: Partial<ChatLabels>;
  ref?: React.Ref<HTMLTextAreaElement>;
}

const ArrowUp = () => <svg viewBox="0 0 16 16" fill="none"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>;
const StopIcon = () => <svg viewBox="0 0 16 16"><rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" /></svg>;
const PaperClip = () => <svg viewBox="0 0 16 16" fill="none"><path d="m13.5 7.5-5.3 5.3a3.2 3.2 0 0 1-4.5-4.5l5.6-5.6a2.1 2.1 0 0 1 3 3L6.7 11.3a1.1 1.1 0 0 1-1.5-1.5l5-5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Cross = () => <svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 3 6 6M9 3 3 9" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" /></svg>;

function toFileList(files: File[]) {
  if (!files.length) return undefined;
  const transfer = new DataTransfer();
  files.forEach((file) => transfer.items.add(file));
  return transfer.files;
}

function fileTarget(add: (files: FileList) => void) {
  return {
    onDragOver: (event: React.DragEvent) => event.preventDefault(),
    onDrop: (event: React.DragEvent) => {
      event.preventDefault();
      add(event.dataTransfer.files);
    },
    onPaste: (event: React.ClipboardEvent) => {
      const { files, types } = event.clipboardData;
      const hasOnlyFiles = files.length > 0 && !types.includes('text/plain');
      if (!hasOnlyFiles) return;
      event.preventDefault();
      add(files);
    },
  };
}

function AttachedFiles({ files, onRemove, labels }: { files: File[]; onRemove: (file: File) => void; labels: ChatLabels }) {
  if (!files.length) return null;
  return (
    <ul className="ld-chat-files">
      {files.map((file, index) => (
        <li key={`${file.name}-${index}`} className="ld-chat-chip">
          <span>{file.name}</span>
          <button type="button" className="ld-chat-chip-remove" aria-label={labels.remove(file.name)} onClick={() => onRemove(file)}><Cross /></button>
        </li>
      ))}
    </ul>
  );
}

function AttachButton({ accept, onAttach, label }: { accept?: string; onAttach: (files: FileList) => void; label: string }) {
  const picker = React.useRef<HTMLInputElement>(null);
  const attachPicked = (event: React.ChangeEvent<HTMLInputElement>) => {
    onAttach(event.currentTarget.files!);
    event.currentTarget.value = '';
  };
  return (
    <>
      <Button variant="plain" icon={<PaperClip />} aria-label={label} onClick={() => picker.current?.click()} />
      <input ref={picker} type="file" multiple hidden accept={accept} onChange={attachPicked} />
    </>
  );
}

/**
 * A `<form>` with a `<textarea>` that grows with its text, and one button that sends or, while a reply streams,
 * stops it. Enter sends and Shift+Enter starts a new line, except while an input method composes. Files can be attached
 * with a button, dropped on it or pasted.
 */
export function ChatComposer(props: ChatComposerProps) {
  const { value, onValueChange, onSend, busy = false, onStop, editing = false, onCancelEdit, attachments = false, placeholder, escape = true, holdWhileBusy = false, ref } = props;
  const labels = withLabels(chatLabels, props.labels);
  const id = React.useId();
  const field = React.useRef<HTMLTextAreaElement>(null);
  React.useImperativeHandle(ref, () => field.current!);
  const [ownFiles, setOwnFiles] = React.useState<File[]>([]);
  const files = props.files ?? ownFiles;
  const setFiles = (next: File[]) => {
    setOwnFiles(next);
    props.onFilesChange?.(next);
  };
  const add = (added: FileList) => setFiles([...files, ...Array.from(added)]);
  const hasContent = value.trim() !== '' || files.length > 0;
  const canSend = hasContent && (!busy || holdWhileBusy);

  const send = () => {
    if (!canSend) return;
    const fill = (text: string, attached: File[]) => {
      onValueChange(text);
      setFiles(attached);
    };
    let wasSent = false;
    fill('', []);
    try {
      wasSent = onSend(value, toFileList(files)) !== false;
    } finally {
      if (!wasSent) fill(value, files);
    }
    field.current?.focus();
  };

  const removeFile = (file: File) => {
    setFiles(files.filter((attached) => attached !== file));
    field.current?.focus();
  };

  const backOut = (event: React.KeyboardEvent) => {
    const close = editing ? onCancelEdit : busy ? onStop : undefined;
    if (!escape || !close || !isEscape(event)) return;
    event.preventDefault();
    close();
  };

  const sendOnEnter = (event: React.KeyboardEvent) => {
    if (!isPlainEnter(event)) return;
    event.preventDefault();
    send();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    send();
  };

  return (
    <form className="ld-chat-composer" onSubmit={submit} onKeyDown={backOut} {...(attachments ? fileTarget(add) : {})}>
      {editing ? (
        <div className="ld-chat-editing">
          <p>{labels.editing}</p>
          <Button size="sm" variant="plain" onClick={onCancelEdit}>{labels.cancel}</Button>
        </div>
      ) : null}
      <div className="ld-chat-box">
        <AttachedFiles files={files} onRemove={removeFile} labels={labels} />
        <label htmlFor={`${id}-field`} className="ld-sr-only">{labels.message}</label>
        <textarea
          ref={field}
          id={`${id}-field`}
          className="ld-chat-field"
          rows={1}
          value={value}
          placeholder={placeholder}
          aria-describedby={`${id}-keys`}
          onChange={(event) => onValueChange(event.currentTarget.value)}
          onKeyDown={sendOnEnter}
        />
        <span id={`${id}-keys`} className="ld-sr-only">{labels.keys}</span>
        <div className="ld-chat-tools">
          {attachments ? <AttachButton accept={attachments === true ? undefined : attachments} onAttach={add} label={labels.attach} /> : null}
          {busy && canSend ? <Button type="submit" variant="tinted" icon={<ArrowUp />} aria-label={labels.send} /> : null}
          {busy
            ? <Button key="stop" type="button" variant="filled" className="ld-chat-send" icon={<StopIcon />} aria-label={labels.stop} onClick={onStop} />
            : <Button key="send" type="submit" variant="filled" className="ld-chat-send" icon={<ArrowUp />} aria-label={labels.send} />}
        </div>
      </div>
    </form>
  );
}
