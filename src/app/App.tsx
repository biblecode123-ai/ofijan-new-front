import { RouterProvider } from 'react-router';
import { router } from './routes';
import { useEffect } from 'react';
import { getSubdomain } from '../shared/hooks/useTraffic';

export default function App() {
  const subdomain = getSubdomain();

  useEffect(() => {
    if (subdomain) {
      console.log(`Detected subdomain: ${subdomain}. Activating ${subdomain} module logic.`);
      // In a real subdomain deployment, you might want to redirect or 
      // filter routes here. For now, we log and maintain the main router.
    }
  }, [subdomain]);

  return <RouterProvider router={router} />;
}
