// All of the families: the page that every one of theirs can be got to from. What is on it is
// src/components/web/house/FamiliesPage.
import { SURFACE } from '../../src/constants/colors';
import { FamiliesPage } from '../../src/components/web/house/FamiliesPage';
import { SeoHead } from '../../src/components/web/SeoHead';
import { useHouseList } from '../../src/hooks/useHouseList';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { useStageArea } from '../../src/hooks/useStageArea';

export default function HouseIndexPage() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const { houses } = useHouseList();
  const area = useStageArea();
  return (
    <>
      <SeoHead
        title="Houses and family trees | Mythique"
        description="The great families of fiction, and how everybody in them is related."
        path="/house"
      />
      <FamiliesPage houses={houses} area={area} />
    </>
  );
}
