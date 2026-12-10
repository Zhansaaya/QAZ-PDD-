import type { Route } from '../router';
import { SignCatalog } from './SignCatalog';

export function Favorites({ route }: { route: Route }) {
  return <SignCatalog route={route} favoritesOnly />;
}
