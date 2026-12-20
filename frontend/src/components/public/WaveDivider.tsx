export default function WaveDivider({ className = '' }: { className?: string }) {
  return (
    <svg className={`wave-divider ${className}`} viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M0,32 C240,64 480,64 720,40 C960,16 1200,8 1440,28 L1440,60 L0,60 Z" />
    </svg>
  );
}
