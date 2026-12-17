/** Atom pemberitahuan singkat di bawah layar (.toast di prototipe). */
export function Toast({message, testId}: {message: string; testId?: string}) {
  return (
    <div className="toast" role="status" data-testid={testId}>
      {message}
    </div>
  );
}
