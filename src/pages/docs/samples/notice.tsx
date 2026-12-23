import { Notice } from '@/components/lede/notice';

export function ArchivedNotice({ count, onUndo }: { count: number; onUndo: () => void }) {
  return (
    <Notice tone="positive" announceAs="polite" action={{ label: 'Undo', onSelect: onUndo }}>
      {count} messages archived
    </Notice>
  );
}
