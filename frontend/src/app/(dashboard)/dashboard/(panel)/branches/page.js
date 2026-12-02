import BranchesView from "./BranchesView";

// Client-rendered behind auth: opt out of instant-navigation validation (see ../layout.js).
export const instant = false;

export default function Page() {
  return <BranchesView />;
}
