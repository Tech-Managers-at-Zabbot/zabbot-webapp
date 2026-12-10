// Expected subscription denials are guidance, not technical failures.
export default function SubscriptionRequiredNotice({ message }: { message: string }) {
  return (
    <p role="status" className="mx-auto my-2 w-full max-w-2xl text-center text-base font-normal leading-relaxed text-white">
      {message}
    </p>
  );
}
