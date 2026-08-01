type Props = {
  message?: string;
  className?: string;
};

/** テーブル・リスト等で「データなし」を示す汎用プレースホルダー */
export function EmptyState({ message = 'データがありません', className = '' }: Props) {
  return (
    <div className={`p-10 text-center text-sm text-ink/40 ${className}`}>
      {message}
    </div>
  );
}
