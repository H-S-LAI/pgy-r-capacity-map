import { levelColor } from "@/lib/util";

export default function LevelTag({ level }: { level: string | null }) {
  if (!level) return null;
  return <span className="level-tag" style={{ "--c": levelColor(level) } as React.CSSProperties}>{level}</span>;
}
