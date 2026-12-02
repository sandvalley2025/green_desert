"use client";

export default function Error({ reset }) {
  return (
    <section className="grid min-h-[60vh] place-items-center px-6 py-24 text-center">
      <div className="flex flex-col items-center gap-4">
        <h1 className="m-0 font-heading text-3xl font-bold text-forest-deep">Something went wrong · حدث خطأ ما</h1>
        <button type="button" onClick={reset} className="gd-btn cursor-pointer rounded-full border-2 border-leaf bg-transparent px-8 py-2.5 font-bold text-leaf-text">
          Try again · حاول مرة أخرى
        </button>
      </div>
    </section>
  );
}
