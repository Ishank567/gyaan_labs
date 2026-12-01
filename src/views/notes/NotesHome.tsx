import Link from "next/link";
import Image from "next/image";
import "@/styles/notes.css";
import { GS, notesCounts } from "@/lib/notes";
import { Cover } from "@/components/Art";
import { ReviewQueue } from "@/components/notes/ReviewQueue";
import { reviewItems } from "@/lib/notes/review";

/* The notes shelf: three sets, then a shortcut to each GS subject. Card images are decorative,
   so each link is named by its title and summary alone. */
export function NotesHome() {
  const n = notesCounts();
  const sets = [
    {
      href: "/notes/gs", title: "UPSC GS notes", img: "/media/notes/gs/ff-01-stupa.webp", w: 1200, h: 800,
      text: "The whole Prelims GS syllabus with guided study, spaced review, 30-second recaps, Mains answer frames and a quiz on every topic.",
      chips: [`${n.gsSubjects} subjects`, `${n.gsTopics} topics`, "9 animated infographics"],
    },
    {
      href: "/notes/epw", title: "EPW current affairs 2026", img: "/media/notes/epw/gyaan-epw-06-delimitation.webp", w: 1200, h: 685,
      text: "A year of EPW debates mapped to GS1 to GS4, with live diagrams, Prelims flip cards and a self-test.",
      chips: [`${n.epwTopics} topics`, "GS1 to GS4", "Flip cards and test"],
    },
    {
      href: "/notes/science", title: "Science and tech 2026", img: "/media/notes/sci/cover.webp", w: 1200, h: 686,
      text: "This year's science news tied to the syllabus, with animated diagrams, 3D DNA and orbit models, flashcards and MCQs.",
      chips: [`${n.sciTopics} topics`, "3D models", "Flashcards and MCQs"],
    },
  ];
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Notes</p>
        <h1>Read, revise, then practise</h1>
        <p className="muted">Original Gyaan notes that work offline. Mark topics as studied and your syllabus tracker updates too.</p>
      </section>
      <div className="nh-sets nb-wide">
        {sets.map((s, i) => (
          <Link className="nh-set" href={s.href} key={s.href}>
            <Image src={s.img} alt="" width={s.w} height={s.h} sizes="(max-width: 860px) 100vw, 380px" priority={i === 0} />
            <div className="nh-b">
              <h2>{s.title}</h2>
              <p>{s.text}</p>
              <span className="nh-k">{s.chips.map((c) => <span key={c}>{c}</span>)}</span>
            </div>
            <span className="nh-go" aria-hidden="true">Open notes →</span>
          </Link>
        ))}
      </div>
      <ReviewQueue items={reviewItems()} />
      <h2 className="nh-h">Jump to a GS subject</h2>
      <div className="nh-subjects">
        {GS.subjects.map((s) => (
          <Link key={s.id} href={`/notes/gs/${s.id}`}>
            <Cover subject={s.name} size={40} />
            <span><b>{s.name}</b><small>{s.topics.length} topics · {s.topics.filter((t) => t.weight === "High").length} high weight</small></span>
          </Link>
        ))}
      </div>
      <p className="nh-src">Notes are written in Gyaan&rsquo;s own words from the Constitution, standard references, Science Reporter and EPW, which are cited as sources and not reproduced. Images are illustrations made with Adobe Firefly.</p>
    </>
  );
}
