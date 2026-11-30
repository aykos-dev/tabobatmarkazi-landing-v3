import { ApplyLink } from "@/components/ApplyForm";
import { hoursText, type Course } from "@/data/courses";
import { dictionary as d } from "@/i18n/dictionary";
import { localize, type Locale } from "@/lib/i18n";

/** A course's three plans, each with its price and its own "Yozilish" into the form on this page. */
export function CoursePlans({ course, lang, size = "md" }: { course: Course; lang: Locale; size?: "md" | "lg" }) {
  const pick = <T,>(value: Record<Locale, T>) => localize(value, lang);
  const large = size === "lg";

  return (
    <ul className="border-t-2 border-ink">
      {course.plans.map((plan) => (
        <li key={plan.hours} className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-b-2 border-ink py-3">
          <span>
            <span className={`tabular block font-medium text-ink-2 ${large ? "text-base" : "text-sm"}`}>
              {pick(hoursText(plan.hours))}
            </span>
            <span
              className={`tabular block font-bold whitespace-nowrap tracking-[-0.01em] ${large ? "text-2xl md:text-3xl" : "text-lg md:text-xl"}`}
            >
              {pick(plan.price)}
            </span>
          </span>
          <ApplyLink
            courseId={course.id}
            plan={plan.hours}
            aria-label={`${pick(d.apply)}: ${pick(course.title)}, ${pick(hoursText(plan.hours))}`}
            className="inline-flex h-12 items-center justify-center border-2 border-cobalt px-4 font-bold text-cobalt no-underline transition-colors duration-200 hover:bg-cobalt hover:text-on-cobalt md:px-5"
          >
            {pick(d.apply)}
          </ApplyLink>
        </li>
      ))}
    </ul>
  );
}

/** Courses as options for the apply form. */
export function applyOptions(courses: Course[], lang: Locale) {
  return courses.map((course) => ({
    id: course.id,
    label: localize(course.title, lang),
    prices: Object.fromEntries(course.plans.map((plan) => [plan.hours, localize(plan.price, lang)])),
    directions: course.directions.map((direction) => localize(direction, lang)),
  }));
}
