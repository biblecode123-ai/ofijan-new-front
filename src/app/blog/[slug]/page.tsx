import { notFound } from "next/navigation";

/** The Ofijan blog has been retired. Old article URLs should return a real 404. */
export default function BlogPostPage(): never {
  notFound();
}
