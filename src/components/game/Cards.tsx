import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export function BlackCard({ text, pick, className, filled }: { text: string; pick: number; className?: string; filled?: string[] | undefined }) {
  const parts = text.split(/(_{2,})/);
  let i = 0;
  return (
    <div className={cn("bg-secondary text-secondary-foreground rounded-2xl p-6 sm:p-8 flex flex-col justify-between ink-box-lg animate-pop", className)}>
      <p className="font-sans font-extrabold text-2xl sm:text-3xl leading-snug text-balance">
        {parts.map((p, k) => {
          if (!/^_{2,}$/.test(p)) return <span key={k}>{p}</span>;
          const ans = filled?.[i++];
          return ans ? (
            <span key={k} className="text-primary underline decoration-2 underline-offset-4">{ans.replace(/\.$/, "")}</span>
          ) : (
            <span key={k} className="inline-block w-24 border-b-[3px] border-secondary-foreground align-baseline" />
          );
        })}
      </p>
      <div className="mt-6 flex items-center gap-2 text-sm font-semibold">
        <Layers className="size-5" />
        {pick} carta{pick > 1 ? "s" : ""}
        <span className="ml-auto font-display text-xs opacity-60">RDC</span>
      </div>
    </div>
  );
}

export function WhiteCard({
  text, selected, order, onClick, disabled, className, style,
}: {
  text: string; selected?: boolean; order?: number | undefined; onClick?: () => void; disabled?: boolean; className?: string; style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      style={style}
      className={cn(
        "relative text-left bg-card text-card-foreground rounded-xl p-4 font-bold text-lg leading-snug ink-box transition-all duration-200",
        "hover:-translate-y-2 hover:shadow-ink-lg disabled:hover:translate-y-0 disabled:opacity-60 focus-visible:outline-3 focus-visible:outline-primary",
        selected && "-translate-y-4 bg-primary shadow-ink-lg",
        className,
      )}
    >
      {text}
      {order !== undefined && (
        <span className="absolute -top-3 -right-3 size-8 rounded-full bg-secondary text-secondary-foreground grid place-items-center font-display text-sm">
          {order}
        </span>
      )}
    </button>
  );
}
