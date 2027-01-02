import {Navigate, useLocation} from 'react-router-dom';

// One land, fewer pages: a page that moved into another keeps its old address. The address opens the new home
// with the panel that holds the page open (Moved.tsx), keeping any ?query the old link carried.
export function MovedTo({to, hash}: {to: string; hash: string}) {
  const {search} = useLocation();
  return <Navigate replace to={{pathname: to, search, hash: '#' + hash}} />;
}
