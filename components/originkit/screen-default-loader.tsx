import ScreenHeading from "@/components/builder-app/ScreenHeading";
import Mono from "@/components/originkit/ui/screen-splash/Mono";

// The default loader: the "Light shafts, monochrome" opening.
export default function Screen() {
  return (
    <>
      <ScreenHeading>If you can imagine it, you can build it.</ScreenHeading>
      <Mono loader="none" />
    </>
  );
}
