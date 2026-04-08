"use client";

interface StartButtonProps {
  onClick: () => void;
  visible: boolean;
}

export default function StartButton({ onClick, visible }: StartButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={!visible}
      className={`fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2 rounded-[12px] border border-[#3a3a3a] bg-[rgba(42,42,42,0.8)] px-8 py-4 text-base font-medium text-white backdrop-blur-md transition-all duration-300 ease-out hover:scale-[1.02] hover:border-[#2ecc71] hover:shadow-[0_0_20px_rgba(46,204,113,0.25)] ${
        visible
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0"
      }`}
      style={{ animationName: visible ? "startPulse" : "none" }}
    >
      <style>{`
        @keyframes startPulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(46, 204, 113, 0.15),
                        0 4px 24px rgba(0, 0, 0, 0.4);
          }
          50% {
            box-shadow: 0 0 0 8px rgba(46, 204, 113, 0),
                        0 4px 24px rgba(0, 0, 0, 0.4);
          }
        }
      `}</style>
      <span
        className="inline-block transition-transform duration-300 group-hover:translate-x-0.5"
        style={{ animationDuration: "2.4s", animationIterationCount: "infinite" }}
      >
        ✈ Start Your Trip
      </span>
    </button>
  );
}
