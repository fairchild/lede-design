import * as React from 'react';
import { Button } from '@/components/lede/button';
import { Dialog, DialogClose } from '@/components/lede/dialog';
import { TextField } from '@/components/lede/text-field';

export function InvitePeople({ onInvite }: { onInvite: (email: string) => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      trigger={<Button>Invite someone</Button>}
      title="Invite someone"
      description="They get an email with a link."
      actions={<><DialogClose>Cancel</DialogClose><Button variant="filled" type="submit" form="invite">Send invite</Button></>}
    >
      <form
        id="invite"
        onSubmit={(e) => {
          e.preventDefault();
          onInvite(String(new FormData(e.currentTarget).get('email')));
          setOpen(false);
        }}
      >
        <TextField label="Email" name="email" type="email" required />
      </form>
    </Dialog>
  );
}
