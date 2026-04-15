import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-yellow-100 font-sans flex flex-col items-center justify-center px-4 text-center">
      <div className="bg-white border-4 border-black rounded-2xl p-10 shadow-[8px_8px_0px_#000] max-w-lg w-full space-y-6">
        <div className="text-8xl">💀</div>

        <h1
          className="text-5xl font-black uppercase text-red-500"
          style={{ textShadow: "3px 3px 0px #000" }}
        >
          404
        </h1>

        <div className="bg-red-100 border-4 border-red-500 rounded-xl p-4">
          <p className="font-black text-xl text-red-700 uppercase">
            This page doesn&apos;t exist.
          </p>
          <p className="font-bold text-red-600 mt-1">
            Just like your career prospects.
          </p>
        </div>

        <p className="text-gray-600 font-medium">
          You got lost looking for a page that was never there. Honestly, very on-brand.
        </p>

        <Link
          href="/"
          className="inline-block bg-red-500 text-white font-black text-lg uppercase px-8 py-4 rounded-2xl border-4 border-black shadow-[6px_6px_0px_#000] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[8px_8px_0px_#000] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all"
        >
          🔥 Go get roasted instead
        </Link>
      </div>
    </div>
  );
}
