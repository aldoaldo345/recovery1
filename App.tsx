import { RouterProvider, useRouter } from '@/lib/router';
import { AuthProvider } from '@/lib/auth';
import { LanguageProvider } from '@/lib/lang';
import { HomePage } from '@/pages/HomePage';
import { AssistenzaWalletPage } from '@/pages/AssistenzaWalletPage';
import { RegistrazionePage } from '@/pages/RegistrazionePage';
import { AccediPage } from '@/pages/AccediPage';
import { RecuperoPasswordPage } from '@/pages/RecuperoPasswordPage';
import { DashboardPage } from '@/pages/DashboardPage';

function Routes() {
  const { path } = useRouter();

  switch (path) {
    case '/':
      return <HomePage />;
    case '/assistenza-wallet':
      return <AssistenzaWalletPage />;
    case '/registrazione':
      return <RegistrazionePage />;
    case '/accedi':
      return <AccediPage />;
    case '/recupero-password':
      return <RecuperoPasswordPage />;
    case '/dashboard':
      return <DashboardPage />;
    default:
      return <HomePage />;
  }
}

function App() {
  return (
    <LanguageProvider>
      <RouterProvider>
        <AuthProvider>
          <Routes />
        </AuthProvider>
      </RouterProvider>
    </LanguageProvider>
  );
}

export default App;
