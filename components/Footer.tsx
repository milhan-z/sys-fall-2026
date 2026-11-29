import { site } from "@/data/site";
import ShareButton from "./ShareButton";
import SimsType from "./SimsType";

export default function Footer() {
  return (
    <footer className="foot">
      <p className="foot-big">
        <SimsType k="foot" />
      </p>
      <p className="foot-sub">See you on {site.event.dateLabel.replace(" 2026", "")}.</p>
      <ShareButton className="chip press foot-share" />
      <div className="foot-fine">
        <p>{site.household}, Institut Teknologi Sepuluh Nopember.</p>
        <p>
          Music: &ldquo;{site.music.title}&rdquo;, {site.music.credit}.
        </p>
        <p>A fan-made invitation. Not endorsed by or affiliated with EA or its licensors.</p>
      </div>
    </footer>
  );
}
