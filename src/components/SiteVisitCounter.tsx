import { useQuery } from "@tanstack/react-query";
import { recordSiteVisit } from "@/lib/portfolio-api";

const storageKey = "portfolio-visit-id";
let visitId: string | undefined;

const getVisitId = () => {
  if (visitId) return visitId;

  try {
    visitId = sessionStorage.getItem(storageKey) || crypto.randomUUID();
    sessionStorage.setItem(storageKey, visitId);
  } catch {
    visitId ??= crypto.randomUUID();
  }

  return visitId;
};

const SiteVisitCounter = () => {
  const { data } = useQuery({
    queryKey: ["site-visits"],
    queryFn: () => recordSiteVisit(getVisitId()),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  if (!data || !Number.isSafeInteger(data.count)) return null;

  return <p className="tabular-nums">{data.count.toLocaleString()} site visits</p>;
};

export default SiteVisitCounter;
