import Shell from "@/components/dashboard/Shell";

// The panel is behind auth and loads its data in the browser: the server render only has the auth
// spinner (Shell's Guard), so the page segments can never be part of an "instant" shell. Opt out of
// instant-navigation validation instead of getting "segment dropped from rendering" insights.
export const instant = false;

export default function PanelLayout({ children }) {
  return <Shell>{children}</Shell>;
}
