export default function Loading() {
  return (
    <div
      className="flex min-h-dvh items-center justify-center"
      aria-busy="true"
    >
      <p className="sr-only">Loading editor</p>
    </div>
  );
}
