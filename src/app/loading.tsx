export default function RootLoading() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div
        className="w-10 h-10 border-4 border-[#594fb6]/30 border-t-[#594fb6] rounded-full animate-spin"
        aria-label="Loading"
      />
    </div>
  );
}
