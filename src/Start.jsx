
import { Button } from "@/components/ui/button";

export default function Start({ onStart }) {
  return (
    <main className="relative min-h-screen w-full overflow-hidden grad-stage text-[#F0F2ED] flex flex-col">

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 md:px-12 py-7 border-b border-white/[0.07]">

        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg grad-emerald flex items-center justify-center">
            <span className="text-[#D0DDC9] text-xl">✦</span>
          </div>

          <span className="font-bold tracking-wider text-lg">
            BRAIN <span className="text-[#9FD8B4]">GAME</span>
          </span>
        </div>

        <span className="text-xs text-[#A9BDB0] tracking-widest uppercase">
          Multiplayer Experience
        </span>
      </header>

      {/* Main Content */}
      <section className="relative z-10 flex-1 flex items-center justify-center px-6 py-16">

        <div className="w-full max-w-4xl text-center">

          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[#9FD8B4]/20 bg-[#9FD8B4]/[0.07] px-4 py-2 mb-8">
            <span className="w-2 h-2 bg-[#9FD8B4] rounded-full animate-pulse" />

            <span className="text-xs font-medium tracking-widest text-[#B9C8B0] uppercase">
              Ready for a new challenge?
            </span>
          </div>

          {/* Game Title */}
          <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-tight leading-[1.1]">
            BRAIN
            <br />

            <span className="text-[#9FD8B4]">
              GAME
            </span>
          </h1>

          {/* Description */}
          <p className="mt-8 mx-auto max-w-xl text-base md:text-lg leading-relaxed text-[#B4C4B9]">
            Think smarter. Work together. Challenge your mind.
            Bring your team together and discover who has what it takes to win.
          </p>

          {/* Start Button */}
          <div className="mt-12 flex justify-center">
            <Button
              onClick={onStart}
              className="group h-16 min-w-64 px-10 rounded-xl grad-btn-bright text-[#0b2418] text-lg font-bold tracking-wider"
            >
              START GAME

              <span className="ml-3 text-xl transition-transform duration-300 group-hover:translate-x-2">
                →
              </span>
            </Button>
          </div>

        </div>
      </section>

    </main>
  );
}
