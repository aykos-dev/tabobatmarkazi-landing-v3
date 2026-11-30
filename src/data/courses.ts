import { fetchList, fetchOne, full, optional, type ApiLocalized } from "@/lib/api";
import { priceText } from "@/lib/format";
import { dictionary as d } from "@/i18n/dictionary";
import { NBSP } from "@/lib/format";
import { locales, type Localized } from "@/lib/i18n";

/** Every course is sold in the same three plans, in academic hours. */
export const COURSE_HOURS = [144, 288, 504] as const;
export type CourseHours = (typeof COURSE_HOURS)[number];

export function isCourseHours(value: unknown): value is CourseHours {
  return COURSE_HOURS.includes(value as CourseHours);
}

/** "144 soat" / "144 часа" / "144 hours". */
export function hoursText(hours: number): Localized<string> {
  const teen = hours % 100 >= 11 && hours % 100 <= 14;
  const ru = !teen && hours % 10 === 1 ? "час" : !teen && hours % 10 >= 2 && hours % 10 <= 4 ? "часа" : "часов";
  return { uz: `${hours}${NBSP}soat`, ru: `${hours}${NBSP}${ru}`, en: `${hours}${NBSP}hours` };
}

/** "144–504 soat": the span of every plan. */
export const hoursSpan: Localized<string> = {
  uz: `${COURSE_HOURS[0]}–${COURSE_HOURS[COURSE_HOURS.length - 1]}${NBSP}soat`,
  ru: `${COURSE_HOURS[0]}–${COURSE_HOURS[COURSE_HOURS.length - 1]}${NBSP}ч`,
  en: `${COURSE_HOURS[0]}–${COURSE_HOURS[COURSE_HOURS.length - 1]}${NBSP}hours`,
};

export interface CoursePlan {
  hours: CourseHours;
  price: Localized<string>;
  priceAmount: number;
}

export interface CourseTeacher {
  /** Tabib slug. */
  id: string;
  name: Localized<string>;
  role: Localized<string>;
  image: string;
}

/** Managed in the admin under Content → Courses. */
export interface Course {
  /** URL slug. */
  id: string;
  image: string;
  title: Localized<string>;
  description: Localized<string>;
  requirements: Localized<string>;
  /** What the course covers; an applicant picks one. May be empty. */
  directions: Localized<string>[];
  /** One per COURSE_HOURS, in that order. */
  plans: CoursePlan[];
  /* Rendered on the detail page only when the centre supplies them. */
  start?: Localized<string>;
  schedule?: Localized<string>;
  certificate?: Localized<string>;
  teachers: CourseTeacher[];
}

interface ApiCourse {
  slug: string;
  imageUrl: string;
  title: ApiLocalized;
  description: ApiLocalized;
  requirements: ApiLocalized;
  directions?: ApiLocalized[];
  price144: number;
  price288: number;
  price504: number;
  start: ApiLocalized | null;
  schedule: ApiLocalized | null;
  certificate: ApiLocalized | null;
  teachers?: { slug: string; name: ApiLocalized; role: ApiLocalized; imageUrl: string }[];
}

function toCourse(c: ApiCourse): Course {
  return {
    id: c.slug,
    image: c.imageUrl,
    title: full(c.title),
    description: full(c.description),
    requirements: full(c.requirements),
    directions: (c.directions ?? []).map(full),
    plans: COURSE_HOURS.map((hours) => {
      const amount = c[`price${hours}`];
      return { hours, price: priceText(amount), priceAmount: amount };
    }),
    start: optional(c.start),
    schedule: optional(c.schedule),
    certificate: optional(c.certificate),
    teachers: (c.teachers ?? []).map((t) => ({
      id: t.slug,
      name: full(t.name),
      role: full(t.role),
      image: t.imageUrl,
    })),
  };
}

// Course pages show teachers, so they also refresh when doctors change.
export async function getCourses(): Promise<Course[]> {
  return (await fetchList<ApiCourse>("courses", ["doctors"])).map(toCourse);
}

export async function getCourse(id: string): Promise<Course | undefined> {
  const c = await fetchOne<ApiCourse>("courses", id, ["doctors"]);
  return c ? toCourse(c) : undefined;
}

/** The cheapest plan, for "from …" prices. */
export function lowestPlan(course: Course): CoursePlan {
  return course.plans.reduce((min, plan) => (plan.priceAmount < min.priceAmount ? plan : min));
}

/** The dearest plan. */
export function highestPlan(course: Course): CoursePlan {
  return course.plans.reduce((max, plan) => (plan.priceAmount > max.priceAmount ? plan : max));
}

/** "5 500 000 so'mdan – 19 250 000 so'mgacha"; a single price when every plan costs the same. */
export function priceRange(course: Course): Localized<string> {
  const low = lowestPlan(course);
  const high = highestPlan(course);
  if (low.priceAmount === high.priceAmount) return low.price;
  return Object.fromEntries(
    locales.map((lang) => [lang, d.priceRange[lang](low.price[lang], high.price[lang])]),
  ) as Localized<string>;
}

export function getPlan(course: Course, hours: CourseHours): CoursePlan {
  return course.plans.find((plan) => plan.hours === hours)!;
}
