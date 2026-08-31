interface Props {
  message: string | null;
}

export function Flash({ message }: Props) {
  if (!message) return null;
  return (
    <div className="flash">
      <p>{message}</p>
    </div>
  );
}
