export function GoogleAuthButton() {
  return (
    <div className="mt-6">
      <div className="relative flex items-center py-2">
        <div className="flex-1 border-t border-[#E2DFD8]" />
        <span className="px-3 text-[10px] uppercase tracking-[0.2em] text-[#73706A] font-medium select-none">
          OR
        </span>
        <div className="flex-1 border-t border-[#E2DFD8]" />
      </div>

      <a
        href="/api/v1/auth/google/login"
        className="mt-3 w-full h-12 px-5 border border-[#E2DFD8] bg-white/70 hover:bg-white hover:border-[#141414] transition-colors flex items-center justify-center gap-3 text-[12px] font-medium tracking-[0.01em] text-[#141414]"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="w-4 h-4 shrink-0"
        >
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.09A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.29A7.21 7.21 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.09Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.09c.95-2.84 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>Continue with Google</span>
      </a>
    </div>
  );
}
