"use client";
import { notFound, useParams } from "next/navigation";
import { HomeSection, hasHomeSection } from "@/components/dashboard/SectionPages";
export default function Page() {
  const { section } = useParams();
  if (!hasHomeSection(section)) notFound();
  return <HomeSection slug={section} key={section} />;
}
