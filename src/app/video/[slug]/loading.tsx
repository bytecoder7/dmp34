export default function VideoDetailLoading() {
  return (
    <main className="container mx-auto px-4 py-8 max-w-5xl space-y-8">
      <div className="h-5 w-64 rounded skeleton" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="h-9 w-3/4 rounded-lg skeleton" />
          <div className="aspect-video w-full rounded-2xl skeleton" />
          <div className="h-48 w-full rounded-xl skeleton" />
          <div className="h-14 w-full rounded-xl skeleton" />
        </div>
        <div className="lg:col-span-1 space-y-4">
          <div className="h-36 w-full rounded-xl skeleton" />
          <div className="h-28 w-full rounded-xl skeleton" />
        </div>
      </div>
    </main>
  );
}
