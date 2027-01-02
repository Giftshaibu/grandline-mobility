import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { businessRequest } from "../lib/business-api";
import type { Session } from "./auth-session";
export function StaffThumbnail({
  path,
  session,
  name,
}: {
  path?: string;
  session: Session;
  name: string;
}) {
  const query = useQuery({
    queryKey: ["staff-card-photo", session.scope, path],
    queryFn: () =>
      businessRequest(
        path!,
        z.object({ url: z.string().url() }),
        session.getToken,
      ),
    enabled: !!path,
    staleTime: 60000,
    retry: false,
  });
  return query.data ? (
    <img className="staff-card-image" src={query.data.url} alt={name} />
  ) : (
    <div className="staff-card-placeholder">
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
