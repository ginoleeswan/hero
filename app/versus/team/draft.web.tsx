import { DraftClash } from '../../../src/components/clash/DraftClash';
import { SeoHead } from '../../../src/components/web/SeoHead';

export default function DraftClashWeb() {
  return (
    <>
      <SeoHead
        title="Team battle | Mythique"
        description="Pick your team and send them in, one at a time."
        path="/versus/team/draft"
      />
      <DraftClash />
    </>
  );
}
