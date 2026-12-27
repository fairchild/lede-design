import { Page } from '@/components/lede/blocks/page';
import { SignInFlow } from '@/components/lede/flows/sign-in';

/** Posts to your server, and turns a refusal into words for the person. */
async function post(path: string, body: unknown, refusal: string) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(response.status === 401 ? refusal : 'Sign-in isn’t working right now. Try again in a minute.');
}

// A flow brings no gutter of its own: put it in Page.
export function SignInScreen({ onSignedIn }: { onSignedIn: () => void }) {
  return (
    <Page render={<main />} width="narrow">
      <SignInFlow
        title="Sign in to Acme"
        onPassword={(values) => post('/api/sign-in', values, 'That email and password don’t match.').then(onSignedIn)}
        code={{
          send: (email) => post('/api/code', { email }, 'That email can’t sign in here.'),
          verify: (values) => post('/api/code/check', values, 'That code isn’t right. Check the latest email.').then(onSignedIn),
        }}
        forgotHref="/reset-password"
        signUp={{ href: '/sign-up', label: 'Create an account' }}
      />
    </Page>
  );
}
