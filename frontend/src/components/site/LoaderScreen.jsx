import { PRELOADER_MARK } from "./preloaderMark";

export const LOADER_FADE_MS = 450;

/**
 * The branded full-screen loading screen (monogram, spinning ring, message, progress bar). Pure markup, shared by
 * the website (site/Preloader.jsx) and the dashboard (dashboard/Shell.jsx). `leaving` fades it out.
 */
export default function LoaderScreen({ id, label, hint, leaving = false }) {
  return (
    <div
      id={id}
      role="status"
      aria-live="polite"
      aria-busy={!leaving}
      className={`fixed inset-0 z-[100] grid place-items-center bg-cream transition-opacity ease-out ${leaving ? "pointer-events-none opacity-0" : "opacity-100"}`}
      style={{ transitionDuration: `${LOADER_FADE_MS}ms` }}
    >
      <div className={`flex flex-col items-center gap-6 px-6 text-center transition-transform ease-out ${leaving ? "scale-95" : "scale-100"}`} style={{ transitionDuration: `${LOADER_FADE_MS}ms` }}>
        <div className="relative grid place-items-center">
          <span aria-hidden="true" className="gd-preloader-ring absolute h-[148px] w-[148px] rounded-full border-2 border-pale border-t-leaf" />
          <span className="gd-preloader-breathe grid h-[116px] w-[116px] place-items-center rounded-full bg-white shadow-[0_10px_30px_rgba(31,58,25,0.10)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PRELOADER_MARK} alt="" width={72} height={72} className="h-[72px] w-[72px] rounded-2xl" />
          </span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <p className="m-0 font-heading text-lg font-bold text-forest-deep">{label}</p>
          {hint && <p className="m-0 max-w-[280px] text-sm text-soft">{hint}</p>}
        </div>
        <div aria-hidden="true" className="h-1 w-44 overflow-hidden rounded-full bg-pale">
          <span className="gd-preloader-bar block h-full w-1/3 rounded-full bg-leaf" />
        </div>
      </div>
    </div>
  );
}
