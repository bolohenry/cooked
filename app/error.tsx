"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-yellow-100 font-sans flex flex-col items-center justify-center px-4 text-center">
      <div className="bg-white border-4 border-black rounded-2xl p-10 shadow-[8px_8px_0px_#000] max-w-lg w-full space-y-6">
        <div className="text-8xl">💥</div>

        <h1
          className="text-4xl font-black uppercase text-red-500"
          style={{ textShadow: "3px 3px 0px #000" }}
        >
          Something broke.
        </h1>

        <div className="bg-red-100 border-4 border-red-500 rounded-xl p-4">
          <p className="font-black text-lg text-red-700 uppercase">
            Even the roast site got roasted.
          </p>
          <p className="font-bold text-red-600 mt-1 text-sm">
            The irony is not lost on us.
          </p>
        </div>

        <p className="text-gray-600 font-medium text-sm">
          Something went catastrophically wrong. Much like your life choices, but at least this one can be fixed.
        </p>

        <button
          onClick={reset}
          className="inline-block bg-red-500 text-white font-black text-lg uppercase px-8 py-4 rounded-2xl border-4 border-black shadow-[6px_6px_0px_#000] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[8px_8px_0px_#000] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all w-full"
        >
          🔄 Try again (good luck)
        </button>
      </div>
    </div>
  );
}
