"use client";
import { useParams } from "next/navigation";
import ArticleEditor from "@/components/dashboard/ArticleEditor";
export default function Page() {
  const { id } = useParams();
  return <ArticleEditor id={id} key={id} />;
}
