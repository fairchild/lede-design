import { Button } from '@/components/lede/button';
import { ToastProvider, useToast } from '@/components/lede/toast';

function Export() {
  const toast = useToast();
  return <Button onClick={() => toast({ text: 'Report exported', tone: 'positive' })}>Export report</Button>;
}

// One ToastProvider wraps the app, inside ThemeProvider.
export function App() {
  return <ToastProvider><Export /></ToastProvider>;
}
