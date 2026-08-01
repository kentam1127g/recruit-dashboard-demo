type Props = { colorClass?: string | null; title?: string };

export function StatusDot({ colorClass, title }: Props) {
  return (
    <span
      title={title}
      className={['h-2 w-2 shrink-0 rounded-full', colorClass ?? 'bg-transparent'].join(' ')}
    />
  );
}
