export interface LogoWordmarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function LogoWordmark({ size = "md", className = "" }: LogoWordmarkProps) {
  return (
    <span
      className={`gymai-wordmark gymai-wordmark--${size} ${className}`.trim()}
      aria-label="GymAI"
    >
      <span className="gymai-wordmark__gym" style={{ color: "#ffffff" }}>
        Gym
      </span>
      <span className="gymai-wordmark__ai" style={{ color: "var(--brand-orange, #ff5a1f)" }}>
        AI
      </span>
    </span>
  );
}
