import Experience from "@/components/Experience";
import MainMenu from "@/components/MainMenu";
import EventProfile from "@/components/EventProfile";
import Agenda from "@/components/Agenda";
import Venue from "@/components/Venue";
import Memories from "@/components/Memories";
import Rsvp from "@/components/Rsvp";
import Footer from "@/components/Footer";
import Hud from "@/components/Hud";

export default function Page() {
  return (
    <Experience>
      <main className="stage">
        <MainMenu />
        <EventProfile />
        <Agenda />
        <Venue />
        <Memories />
        <Rsvp />
        <Footer />
      </main>
      <Hud />
    </Experience>
  );
}
