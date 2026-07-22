export default function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`flex h-full flex-col items-start justify-start gap-4 rounded-2xl bg-secondary p-8 text-start text-sm md:gap-5 md:p-10 md:text-base ${className}`}
    >
      {children}
    </div>
  );
}
