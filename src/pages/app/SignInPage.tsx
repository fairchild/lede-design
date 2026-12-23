import { SignInFlow } from '@lede/flows/sign-in';
import { useSiteNavigate } from '@/view-params';

const CODE = '246810';
const soon = () => new Promise<void>((done) => { setTimeout(done, 400); });

/** Daybook's sign-in, outside the app shell. Nobody has an account here, so the note says what each way in accepts. */
export function SignInPage() {
  const navigate = useSiteNavigate();
  const enter = () => { navigate('/app'); };
  return (
    <main id="main" className="onboarding-main" tabIndex={-1}>
      <SignInFlow
        title="Sign in to Daybook"
        onPassword={async ({ password }) => {
          await soon();
          if (password === 'wrong') throw new Error('That email and password don’t match.');
          enter();
        }}
        code={{
          send: soon,
          verify: async ({ code }) => {
            await soon();
            if (code.replaceAll(' ', '') !== CODE) throw new Error('That code isn’t right. Check the latest email.');
            enter();
          },
        }}
        providers={[{ id: 'passkey', name: 'a passkey', onSelect: async () => { await soon(); enter(); } }]}
        signUp={{ href: '/app/welcome', label: 'Create an account' }}
      />
      <p className="docs-intro docs-note mx-auto max-w-(--layout-dialog-max-width)">This is a demo. Any password signs in but “wrong”, and the code is {CODE}. Nothing you type is sent.</p>
    </main>
  );
}
