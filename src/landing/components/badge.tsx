export default function Badge({ number, text }: { number: number; text: string }) {
  return (
    <div className="mx-auto flex h-8 w-fit items-center rounded-full bg-muted text-[12px] text-black md:text-[16px]">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10 font-medium text-[16px] md:text-[18px]">
        {number}
      </div>
      <div className="w-fit px-4 py-2 uppercase tracking-wider">{text}</div>
    </div>
  );
}
