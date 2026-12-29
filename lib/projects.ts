export type Project = {
  id?: string;
  n: string;
  sort_order?: number;
  code: string;
  name: string;
  type: string;
  year: string;
  tone: "lime" | "violet" | "orange" | "blue" | string;
  note: string;
  href: string;
  image_url?: string | null;
  challenge?: string | null;
  solution?: string | null;
  stack?: string | null;
};
