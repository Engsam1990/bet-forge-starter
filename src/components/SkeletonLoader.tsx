import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function GameCardSkeleton() {
  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-5 rounded" />
            <Skeleton className="h-5 w-20" />
          </div>
          <Skeleton className="h-5 w-24" />
        </div>
        <Skeleton className="h-6 w-full" />
      </CardHeader>
      <CardContent className="pt-0">
        <Skeleton className="h-4 w-24 mb-3" />
        <div className="grid grid-cols-2 gap-2 mb-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <Skeleton className="h-8 w-32 mx-auto" />
      </CardContent>
    </Card>
  );
}

export function GameGridSkeleton() {
  return (
    <div className="container mx-auto px-4 py-6 space-y-8">
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-6 w-6" />
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-6 w-12" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <GameCardSkeleton key={i} />
          ))}
        </div>
      </section>
    </div>
  );
}
