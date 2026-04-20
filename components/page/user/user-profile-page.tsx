import { Statistic } from "antd";

import { UserDirectMessagePanel } from "@/components/page/user/user-direct-message-panel";
import { PageIntro } from "@/components/page/shared/page-intro";
import { LegacyStats } from "@/lib/stingy-mouse-api";

type UserProfilePageProps = {
  userId: string;
  user: Record<string, unknown> | null;
  stats: LegacyStats | null;
};

function readString(obj: Record<string, unknown> | null, key: string) {
  if (!obj) {
    return null;
  }
  const value = obj[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readNumber(obj: Record<string, unknown> | null, key: string) {
  if (!obj) {
    return 0;
  }
  const value = obj[key];
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

const statConfig = [
  { key: "watch", label: "Watching" },
  { key: "message", label: "Message Sent" },
  { key: "pricewatch", label: "Price Watch" },
  { key: "rating", label: "Ratings" },
  { key: "review", label: "Reviews" },
  { key: "news", label: "Posted News" },
];

export function UserProfilePage({ userId, user, stats }: UserProfilePageProps) {
  const name = readString(user, "name") ?? readString(user, "email") ?? "User";
  const email = readString(user, "email");
  const provider = readString(user, "provider");
  const icon = readString(user, "icon");
  const permission =
    user &&
    typeof user.Permission === "object" &&
    user.Permission &&
    "name" in user.Permission &&
    typeof user.Permission.name === "string"
      ? user.Permission.name
      : null;

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="User"
        title={name}
        description="This route now restores the old public user profile layout with live profile data, user stats, and the direct-message panel."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-6">
          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <div className="flex items-start gap-5">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#edf9f8] text-3xl font-semibold text-[#007c83]">
                {icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={icon} alt={name} className="h-full w-full object-cover" />
                ) : (
                  name.charAt(0).toUpperCase()
                )}
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">{name}</h2>
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  {email ? <p className="m-0">{email}</p> : null}
                  {provider ? <p className="m-0">Provider: {provider}</p> : null}
                  {permission ? <p className="m-0">Permission: {permission}</p> : null}
                  <p className="m-0 text-slate-400">User ID: {userId}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <h2 className="text-xl font-semibold text-slate-900">User Statistics</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {statConfig.map((entry) => (
                <div
                  key={entry.key}
                  className="rounded-[1.25rem] border border-slate-100 bg-[linear-gradient(180deg,#ffffff,#fbffff)] p-5"
                >
                  <Statistic title={entry.label} value={readNumber(stats, entry.key)} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <UserDirectMessagePanel userId={userId} userEmail={email} userName={name} />
      </div>
    </section>
  );
}
