import "../../globals.css";
import { alexandria, plex } from "@/lib/fonts";
import Providers from "@/components/dashboard/Providers";

export const metadata = {
  title: { default: "Dashboard | Green Desert", template: "%s | Green Desert CMS" },
  robots: { index: false, follow: false },
};

export const viewport = { themeColor: "#1F3A19", width: "device-width", initialScale: 1 };

// Applies the saved dashboard language before first paint (no LTR→RTL flash).
const initScript = `try{var l=localStorage.getItem("gd_dash_lang");if(l==="ar"){document.documentElement.lang="ar";document.documentElement.dir="rtl"}}catch(e){}`;

export default function DashboardRootLayout({ children }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning className={`${alexandria.variable} ${plex.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: initScript }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
