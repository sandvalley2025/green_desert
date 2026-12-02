import OverviewView from "./OverviewView";

// Client-rendered behind auth (Shell's Guard shows a spinner on the server), so this page can't be
// part of an instant static shell: opt out of instant-navigation validation.
export const instant = false;

export default function Page() {
  return <OverviewView />;
}
