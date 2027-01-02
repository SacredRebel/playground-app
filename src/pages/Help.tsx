import {lazy} from 'react';
import {Link} from 'react-router-dom';
import {Page} from '../components/kit/Page';
import {Fold} from '../components/kit/Section';
import {MovedHere} from '../components/kit/Moved';
const Guide = lazy(() => import('./Guide'));

const LINK = 'flex min-h-11 w-fit items-center underline underline-offset-4';
const H = 'font-semibold';

// Help in four short groups that open in place (REVIEW-1): one line each at the start, every sentence kept inside.
export default function Help() {
  return <Page emoji="🧭" eyebrow="Playground help and safety" title="Help" purpose="How Playground works, how to stay safe, and where to ask for help.">
    <div className="max-w-4xl space-y-3">
      <Fold emoji="🌱" title="Start your journey" summary="Your account, missions, and using Playground on a phone.">
        <p>Create an account and Higher Self; explore community cards and browse the mission library. Draft missions cannot be accepted. Only verified contributions earn XP.</p>
        <div><Link className={LINK} to="/account">Account</Link><Link className={LINK} to="/higher-self">Higher Self</Link></div>
        <h2 className={H}>Install on mobile</h2>
        <p>Use Playground in your browser. Installable app support is planned; online access is required for accounts, missions and the globe.</p>
      </Fold>
      <Fold emoji="🗺️" title="Land and community safety" summary="Ask before you visit any place.">
        <p>Proposed locations are not owned or open to visitors. Obtain written permission before visiting private land. Do not disclose sensitive cultural locations.</p>
        <Link className={LINK} to="/land-atlas">Land atlas</Link>
      </Fold>
      <Fold emoji="🔐" title="Evidence, privacy and finance" summary="What to send, what stays private, and test assets.">
        <h2 className={H}>Evidence and privacy</h2>
        <p>Submit only authorized, redacted text or JPEG evidence. Review is independent; you can appeal a rejection.</p>
        <Link className={LINK} to="/privacy">Privacy and terms</Link>
        <h2 className={H}>Finance</h2>
        <p>Test assets only; never share a recovery phrase. XP is not money and does not automatically convert to tokens.</p>
      </Fold>
      <Fold emoji="💛" title="Problems or concerns" summary="Where to ask, and what to leave out.">
        <p>Use the official contact route of your community; do not include private evidence, wallet secrets or sensitive coordinates.</p>
        <Link className={LINK} to="/communities">Community directory</Link>
      </Fold>
    </div>
    <MovedHere id="guide" title="Ask the guide" emoji="💡" detail="Ask about Playground, its worlds and your path"><Guide/></MovedHere>
  </Page>;
}
