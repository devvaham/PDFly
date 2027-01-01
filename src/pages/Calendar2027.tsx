import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, FileDown, Loader2, Plus, X } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoalEditor } from "@/components/GoalEditor";
import { goalBox, goalPng, NEW_GOAL, type GoalDesign } from "@/lib/goalArt";
import { useToast } from "@/hooks/use-toast";
import { toJpeg } from "@/lib/toJpeg";
import { routeByPath } from "@/lib/routeMeta";
import {
  CALENDAR_PAGES, COUNTRY_LABEL, HOLIDAY_SOURCE, HOLIDAYS, MONTHS, type CalendarMode, type Country,
  dayOfYear, daysIn, julianCode, COUNTRY_PAGES, GOAL_FAQS, longWeekends, countryAnswers, type CountryPage,
} from "@/lib/calendarData";
import type { CalendarOptions, OwnDate, Paper, ThemeName } from "@/lib/calendarPdf";

// Swatches only; the PDF colours live in calendarPdf.ts, which is loaded on demand.
const SWATCHES: Record<ThemeName, [string, string]> = {
  Teal: ["#FBFAF7", "#00857B"],
  Marigold: ["#FFF8EC", "#C2410C"],
  Midnight: ["#111A2E", "#E8C26A"],
  Rose: ["#FFF5F6", "#B4234F"],
  Liberty: ["#FBFCFF", "#B22234"],
  Heritage: ["#F7F3E8", "#1E5B3A"],
  Maple: ["#FFFCF8", "#C8102E"],
  Southern: ["#FDF6EA", "#9A4D1E"],
  Rangoli: ["#FFF8F0", "#C2185B"],
};

const guessCountry = (): Country => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (zone === "Asia/Kolkata" || zone === "Asia/Calcutta") return "IN";
  if (zone === "Europe/London") return "UK";
  if (zone.startsWith("Australia/")) return "AU";
  if (navigator.language.endsWith("-CA") && zone.startsWith("America/")) return "CA";
  return navigator.language === "en-US" ? "US" : "none";
};

const FAQS: Record<CalendarMode, { q: string; a: string }[]> = {
  print: [
    { q: "Is this 2027 calendar free to print?", a: "Yes. No signup, and the only mark is a small PDFly link at the bottom. Pick A4 or Letter and print at 100% scale." },
    { q: "Can I mark birthdays and anniversaries?", a: "Yes. Add each date with a short label before downloading; it is highlighted on the calendar." },
    { q: "Where do the holiday dates come from?", a: `India: ${HOLIDAY_SOURCE.IN} USA: ${HOLIDAY_SOURCE.US} England and Wales: ${HOLIDAY_SOURCE.UK}` },
    ...GOAL_FAQS,
  ],
  photo: [
    { q: "Are my photos uploaded?", a: "No. The PDF is built by your browser on your own device." },
    { q: "How many photos do I need?", a: "Any number from 1 to 12. They go to the months in the order you add them and repeat if there are fewer than 12. The first photo is also the cover." },
    { q: "Can I get it printed as a gift?", a: "Download the PDF and take it to any print shop, or print it at home on thick paper." },
    { q: "Can I make only a New Year card?", a: "Yes. Use the card button for a single page with your photo, the greeting and your name." },
  ],
  julian: [
    { q: "What is a Julian date in this chart?", a: "It is the day of the year: 1 January is 001 and 31 December is 365. 2027 is not a leap year. It is not the astronomers' Julian Day Number." },
    { q: "How do I write the 5-digit code?", a: "Put the year's last two digits in front of the day number. 1 February 2027 is 27032." },
  ],
};

const Calendar2027 = ({ mode, local }: { mode: CalendarMode; local?: CountryPage }) => {
  const page = local ?? CALENDAR_PAGES[mode];
  const meta = routeByPath(`/${page.slug}`)!;
  const { toast } = useToast();
  const [paper, setPaper] = useState<Paper>(() => local?.paper ?? (["US", "CA"].includes(guessCountry()) ? "Letter" : "A4"));
  const [theme, setTheme] = useState<ThemeName>(local?.theme ?? "Teal");
  const [country, setCountry] = useState<Country>(() => local?.code ?? guessCountry());
  const [mondayFirst, setMondayFirst] = useState<boolean>(local?.mondayFirst ?? false);
  const [name, setName] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [dates, setDates] = useState<OwnDate[]>([]);
  const [date, setDate] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState("");
  const [goal, setGoal] = useState<GoalDesign>(NEW_GOAL);
  const [place, setPlace] = useState<"banner" | "corner">("banner");
  const [preview, setPreview] = useState("");
  const hasGoal = mode === "print" && !!goal.text.trim();
  // A preview of an older choice would mislead, so it goes as soon as anything changes.
  useEffect(() => setPreview(""), [goal, place, paper, theme, country, mondayFirst, dates, name]);

  const addDate = () => {
    const [, m, d] = date.split("-").map(Number);
    if (!m || !d || !label.trim()) return;
    setDates([...dates, { month: m, day: d, label: label.trim() }]);
    setDate("");
    setLabel("");
  };

  const download = async (kind: "monthly" | "year" | "card" | "julian" | "poster" | "preview", file: string) => {
    setBusy(kind);
    try {
      const pdf = await import("@/lib/calendarPdf");
      const options: CalendarOptions = { paper, theme, country, mondayFirst, dates, name: name.trim() };
      if (mode === "photo") {
        options.photos = [];
        // One at a time: decoding twelve phone photos at once can crash a small phone.
        for (const f of photos.slice(0, kind === "card" ? 1 : 12)) options.photos.push(await toJpeg(f, pdf.PHOTO_ASPECT));
      }
      if (hasGoal && kind !== "poster") options.goal = { place, png: await goalPng(goal, goalBox(paper, place)) };
      const bytes =
        kind === "poster"
          ? await pdf.goalPoster(options, await goalPng(goal, goalBox(paper, "poster")))
          : await { monthly: pdf.monthlyCalendar, year: pdf.yearPage, preview: pdf.yearPage, card: pdf.greetingCard, julian: pdf.julianPage }[kind](options);
      if (kind === "preview") {
        const { renderThumbs } = await import("@/lib/pdfTools/thumbs");
        await renderThumbs(new File([bytes as BlobPart], file), (_, url) => setPreview(url), () => false, 900);
        return;
      }
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = file;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast({ title: "Could not make the PDF", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy("");
    }
  };

  const button = (kind: "monthly" | "year" | "card" | "julian" | "poster", text: string, file: string, outline = false, disabled = false) => (
    <Button size="lg" variant={outline ? "outline" : "default"} className="w-full" disabled={!!busy || disabled} onClick={() => download(kind, file)}>
      {busy === kind ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <FileDown className="w-5 h-5 mr-2" />}
      {text}
    </Button>
  );

  const select = "min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm";

  return (
    <PdfToolLayout
      slug={page.slug}
      title={page.title}
      metaTitle={meta.title}
      metaDescription={meta.description}
      tagline={page.tagline}
      faqs={local ? countryAnswers(local).faqs : FAQS[mode]}
    >
      <nav aria-label="Calendar types" className="mb-6 flex flex-wrap justify-center gap-2">
        {Object.entries(CALENDAR_PAGES).map(([key, p]) => (
          <Link
            key={key}
            to={`/${p.slug}`}
            aria-current={key === mode && !local ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium ${
              key === mode && !local ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
            }`}
          >
            {p.title}
          </Link>
        ))}
      </nav>

      {local && <p className="mb-4 text-center text-base">{countryAnswers(local).summary}</p>}

      {mode === "print" && (
        <nav aria-label="Calendar by country" className="mb-6 flex flex-wrap items-center justify-center gap-x-4 text-sm">
          <span className="text-muted-foreground">By country:</span>
          {COUNTRY_PAGES.map((c) => (
            <Link
              key={c.code}
              to={`/${c.slug}`}
              aria-current={c.code === local?.code ? "page" : undefined}
              className={`inline-flex min-h-11 items-center underline-offset-4 hover:underline ${c.code === local?.code ? "font-bold underline" : ""}`}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      {mode === "photo" && (
        <div className="mb-6">
          <PdfDropzone files={photos} onFiles={setPhotos} accept="image/*" hint="Add 1 to 12 photos. They fill January to December in this order." />
        </div>
      )}

      {mode !== "julian" && (
        <figure className="mb-6 overflow-x-auto text-center">
          <img
            src={`/samples/${page.slug}.webp`}
            alt={mode === "photo" ? "Sample 2027 photo calendar: New Year cover and February page" : local ? `${page.title}: one-page view and two monthly pages` : `Sample ${page.title} on one page`}
            {...(mode === "photo" ? { width: 674, height: 468 } : local ? (local.paper === "Letter" ? { width: 1256, height: 544 } : { width: 1223, height: 578 }) : { width: 497, height: 702 })}
            className={`mx-auto h-auto max-w-full rounded-lg border border-border shadow-card ${local ? "w-full min-w-[640px]" : "max-h-80 w-auto"}`}
          />
          <figcaption className="mt-2 text-xs text-muted-foreground">Sample. Your download uses your own choices.</figcaption>
        </figure>
      )}

      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Paper
            <select className={select} value={paper} onChange={(e) => setPaper(e.target.value as Paper)}>
              <option value="A4">A4</option>
              <option value="Letter">US Letter</option>
            </select>
          </label>
          {mode !== "julian" && (
            <>
              <label className="text-sm font-medium">
                Holidays
                <select className={select} value={country} onChange={(e) => setCountry(e.target.value as Country)}>
                  {Object.entries(COUNTRY_LABEL).map(([v, text]) => (
                    <option key={v} value={v}>{text}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                Week starts on
                <select className={select} value={mondayFirst ? "mon" : "sun"} onChange={(e) => setMondayFirst(e.target.value === "mon")}>
                  <option value="sun">Sunday</option>
                  <option value="mon">Monday</option>
                </select>
              </label>
              <label className="text-sm font-medium">
                Name on the calendar (optional)
                <Input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="The Sharma family" />
              </label>
            </>
          )}
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Design</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SWATCHES) as ThemeName[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm ${theme === t ? "border-primary ring-2 ring-primary/30" : "border-border"}`}
              >
                <span className="h-5 w-5 rounded-full border-4" style={{ background: SWATCHES[t][1], borderColor: SWATCHES[t][0] }} />
                {t}
              </button>
            ))}
          </div>
        </fieldset>

        {mode !== "julian" && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Your dates (birthdays, anniversaries, exams)</legend>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input type="date" aria-label="Date" min="2027-01-01" max="2027-12-31" value={date} onChange={(e) => setDate(e.target.value)} />
              <Input aria-label="Label" placeholder="Mum's birthday" maxLength={30} value={label} onChange={(e) => setLabel(e.target.value)} />
              <Button type="button" variant="outline" onClick={addDate} disabled={!date.startsWith("2027") || !label.trim()}>
                <Plus className="w-4 h-4 mr-1" /> Add date
              </Button>
            </div>
            <ul className="mt-2 flex flex-wrap gap-2">
              {dates.map((d, i) => (
                <li key={i} className="inline-flex items-center gap-1 rounded-full border border-border bg-card pl-3 text-sm">
                  {d.day} {MONTHS[d.month - 1].slice(0, 3)}: {d.label}
                  <button type="button" className="p-2" aria-label={`Remove ${d.label}`} onClick={() => setDates(dates.filter((_, j) => j !== i))}>
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>
        )}

        {mode === "print" && (
          <GoalEditor
            value={goal}
            onChange={setGoal}
            place={place}
            onPlace={setPlace}
            paper={paper}
            onError={(description) => toast({ title: "Could not use that picture", description, variant: "destructive" })}
          />
        )}

        {mode === "print" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {button("year", "Download one-page calendar", "2027-calendar-one-page.pdf")}
            {button("monthly", "Download 12 monthly pages", "2027-calendar-monthly.pdf", true)}
            {hasGoal && button("poster", "Download goal poster (1 page)", "2027-goal-poster.pdf", true)}
            <Button size="lg" variant="ghost" className="w-full" disabled={!!busy} onClick={() => download("preview", "preview.pdf")}>
              {busy === "preview" ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Eye className="w-5 h-5 mr-2" />}
              Preview the one-page calendar
            </Button>
          </div>
        )}
        {preview && <img src={preview} alt="Preview of your one-page 2027 calendar" className="mx-auto w-full max-w-md rounded-lg border border-border shadow-card" />}
        {mode === "photo" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {button("monthly", photos.length ? "Download photo calendar" : "Add a photo first", "2027-photo-calendar.pdf", false, !photos.length)}
            {button("card", "Download New Year card only", "happy-new-year-2027-card.pdf", true)}
          </div>
        )}
        {mode === "julian" && button("julian", "Download Julian calendar PDF", "julian-calendar-2027.pdf")}

        {mode !== "julian" && country !== "none" && (
          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-lg font-display font-bold">2027 holidays: {COUNTRY_LABEL[country]}</h2>
            <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              {HOLIDAYS[country].map(([m, d, holiday]) => (
                <li key={holiday}>{d} {MONTHS[m - 1]}: {holiday}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Source: {HOLIDAY_SOURCE[country]}</p>
          </section>
        )}

        {local && (
          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-lg font-display font-bold">Long weekends in 2027: {local.name}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {longWeekends(local.code).map((w) => (
                <li key={w.from}><strong>{w.from} to {w.to}</strong> ({w.days} days): {w.names.join(", ")}</li>
              ))}
            </ul>
          </section>
        )}

        {mode === "julian" && (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-center text-xs tabular-nums">
              <caption className="p-2 text-sm font-medium">2027 day-of-year chart. 1 February = {julianCode(2, 1)}.</caption>
              <thead>
                <tr>
                  <th className="p-1">Date</th>
                  {MONTHS.map((m) => <th key={m} className="p-1">{m.slice(0, 3)}</th>)}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                  <tr key={day} className="odd:bg-muted/50">
                    <th className="p-1">{day}</th>
                    {MONTHS.map((m, month) => (
                      <td key={m} className="p-1">{day <= daysIn(month + 1) ? String(dayOfYear(month + 1, day)).padStart(3, "0") : ""}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PdfToolLayout>
  );
};

export default Calendar2027;
