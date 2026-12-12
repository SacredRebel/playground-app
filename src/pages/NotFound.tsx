import {useEffect} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {Page} from '@/components/kit/Page';
import {Button} from '@/components/ui/button';

// Any address Playground does not know: the house look, the frame, and two ways on.
export default function NotFound() {
  const {pathname} = useLocation();
  useEffect(() => { console.warn('Playground: no page at', pathname); }, [pathname]);
  return (
    <Page emoji="🧭" eyebrow="Playground" title="This page does not exist" purpose="The link may be old or mistyped. Everything else in Playground is still here.">
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link to="/">World</Link></Button>
        <Button asChild variant="outline"><Link to="/missions">Missions</Link></Button>
        <Button asChild variant="outline"><Link to="/explore">Explore</Link></Button>
      </div>
    </Page>
  );
}
