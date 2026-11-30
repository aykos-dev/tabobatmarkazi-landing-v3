import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ApplyForm } from "@/components/ApplyForm";
import { applyOptions, CoursePlans } from "@/components/CoursePlans";
import { SectionBand } from "@/components/SectionBand";
import { SiteShell } from "@/components/SiteShell";
import { getCourse, getCourses, hoursSpan, priceRange } from "@/data/courses";
import { getSection, sectionHref } from "@/data/sections";
import { dictionary as d } from "@/i18n/dictionary";
import { isLocale, locales, localize, type Locale, type Localized } from "@/lib/i18n";

const section = getSection("education");
const tabibsSection = getSection("tabibs");

export async function generateStaticParams() {
  const courses = await getCourses();
  return locales.flatMap((lang) => courses.map((course) => ({ lang, slug: course.id })));
}

// Courses added in the admin after a build render on first visit.
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const course = await getCourse(slug);
  if (!isLocale(lang) || !course) return {};
  return {
    title: `${localize(course.title, lang)} — Tabobat Markazi`,
    description: localize(course.description, lang),
  };
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const [course, courses] = await Promise.all([getCourse(slug), getCourses()]);
  if (!isLocale(lang) || !course) notFound();
  const pick = <T,>(value: Record<Locale, T>) => localize(value, lang);

  const position = (id: string) => Math.max(0, courses.findIndex((other) => other.id === id));
  const index = position(course.id);
  const others = courses.filter((other) => other.id !== course.id);

  // The spec table: whatever the centre has supplied.
  const spec = (
    [
      [d.courseSpec.start, course.start],
      [d.courseSpec.schedule, course.schedule],
      [d.courseSpec.certificate, course.certificate],
    ] as [Localized<string>, Localized<string> | undefined][]
  ).filter((row): row is [Localized<string>, Localized<string>] => Boolean(row[1]));

  return (
    <SiteShell lang={lang} current="education">
      <SectionBand
        as="h1"
        section={section}
        number={`${section.number}.${index + 1}`}
        title={pick(course.title)}
        lede={pick(course.description)}
        crumb={
          <Link href={sectionHref(section, lang)} className="inline-flex items-center gap-2 no-underline hover:underline">
            <ArrowLeft aria-hidden className="size-4" strokeWidth={2.5} />
            <span className="tabular">{section.number}</span> {pick(section.title)}
          </Link>
        }
      >
        <div className="grid gap-10 md:grid-cols-12 md:gap-x-6">
          <figure className="md:col-span-7">
            <div className="relative aspect-[4/3] overflow-hidden bg-stone">
              <Image
                src={course.image}
                alt=""
                fill
                priority
                sizes="(min-width: 768px) 58vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="mt-2 text-xs text-ink-3">{pick(d.conceptCaption)}</figcaption>
          </figure>

          <aside className="md:col-span-5">
            <h2 className="mb-2 text-sm text-ink-2">{pick(d.table.plans)}</h2>
            <CoursePlans course={course} lang={lang} size="lg" />
            <dl className="mt-6 border-t-2 border-ink">
              {course.directions.length > 0 && (
                <div className="border-b-2 border-ink py-4">
                  <dt className="text-sm text-ink-2">{pick(d.courseDirections)}</dt>
                  <dd className="mt-2">
                    <ul className="flex flex-wrap gap-2">
                      {course.directions.map((direction) => (
                        <li key={direction.uz} className="border-2 border-ink px-3 py-1 font-bold">
                          {pick(direction)}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              {spec.map(([label, value]) => (
                <div key={label.en} className="flex items-baseline justify-between gap-4 border-b-2 border-ink py-4">
                  <dt className="text-sm text-ink-2">{pick(label)}</dt>
                  <dd className="tabular text-right text-xl font-bold">{pick(value)}</dd>
                </div>
              ))}
              <div className="border-b-2 border-ink py-4">
                <dt className="text-sm text-ink-2">{pick(d.table.requirements)}</dt>
                <dd className="mt-1 text-lg leading-snug font-bold">{pick(course.requirements)}</dd>
              </div>
              {course.teachers.length > 0 && (
                <div className="border-b-2 border-ink py-4">
                  <dt className="text-sm text-ink-2">{pick(d.teachers)}</dt>
                  <dd className="mt-2 grid gap-3">
                    {course.teachers.map((teacher) => (
                      <Link
                        key={teacher.id}
                        href={`/${lang}/${tabibsSection.slug}/${teacher.id}`}
                        className="group flex items-center gap-3 no-underline"
                      >
                        <span className="relative size-12 shrink-0 overflow-hidden bg-stone">
                          <Image src={teacher.image} alt="" fill sizes="3rem" className="object-cover" />
                        </span>
                        <span>
                          <span className="block text-lg leading-tight font-bold group-hover:underline">
                            {pick(teacher.name)}
                          </span>
                          <span className="block text-sm text-ink-2">{pick(teacher.role)}</span>
                        </span>
                      </Link>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
            {!course.start && (
              <p className="mt-4 text-sm leading-snug text-ink-2">{pick(d.courseSpec.askStart)}</p>
            )}
            <a
              href="#ariza"
              className="mt-6 flex h-14 items-center justify-center gap-3 bg-cobalt px-6 font-bold text-on-cobalt no-underline transition-colors duration-200 hover:bg-cobalt-deep"
            >
              {pick(d.form.title)}
              <ArrowRight aria-hidden className="size-5" strokeWidth={2.25} />
            </a>
          </aside>
        </div>

        <div className="mt-14 grid md:mt-24 md:grid-cols-12 md:gap-x-6">
          <div className="md:col-span-8 md:col-start-3 lg:col-span-6 lg:col-start-4">
            <ApplyForm
              lang={lang}
              defaultCourse={course.id}
              courses={applyOptions(courses, lang)}
            />
          </div>
        </div>

        <nav aria-labelledby="other-courses" className="mt-14 md:mt-24">
          <h2 id="other-courses" className="text-3xl font-bold tracking-[-0.02em] md:text-5xl">
            {pick(d.otherCourses)}
          </h2>
          <ol className="mt-5 border-t-2 border-ink md:mt-8 md:grid md:grid-cols-3 md:gap-x-6 md:border-t-0">
            {others.map((other) => (
              <li key={other.id} className="md:border-t-2 md:border-ink">
                <Link
                  href={`/${lang}/${section.slug}/${other.id}`}
                  className="group grid grid-cols-[2.75rem_1fr_auto] items-baseline gap-x-3 border-b-2 border-ink py-4 no-underline md:border-b-0 md:py-5"
                >
                  <span className="tabular text-sm font-bold text-cobalt">
                    {section.number}.{position(other.id) + 1}
                  </span>
                  <span>
                    <span className="block text-lg leading-tight font-bold group-hover:underline md:text-xl">
                      {pick(other.title)}
                    </span>
                    <span className="tabular mt-1 block text-sm font-medium text-ink-2">
                      {pick(hoursSpan)} · {pick(priceRange(other))}
                    </span>
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="size-5 self-center transition-transform duration-300 ease-out group-hover:translate-x-1"
                    strokeWidth={2.25}
                  />
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </SectionBand>
    </SiteShell>
  );
}
