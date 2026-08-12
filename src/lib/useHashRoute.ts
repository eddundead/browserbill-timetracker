import { useEffect, useState } from 'react';

export function useHashRoute<T extends string>(defaultRoute: T): [T, (route: T) => void] {
  const [route, setRoute] = useState<T>(() => (window.location.hash.slice(1) as T) || defaultRoute);

  useEffect(() => {
    const onHashChange = () => setRoute((window.location.hash.slice(1) as T) || defaultRoute);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [defaultRoute]);

  const navigate = (next: T) => {
    window.location.hash = next;
    setRoute(next);
  };

  return [route, navigate];
}
