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
      <span className="gymai-wordmark__gym">Gym</span>
      <span className="gymai-wordmark__ai">AI</span>
    </span>
  );
}
