import ArticleEditor from "@/components/dashboard/ArticleEditor";

// Client-rendered behind auth: opt out of instant-navigation validation (see ../../layout.js).
export const instant = false;

export default function Page() {
  return <ArticleEditor />;
}
