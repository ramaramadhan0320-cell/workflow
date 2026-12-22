import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileAvatar } from "@/components/profile-avatar";

export interface ProfileSummaryData {
  id: number;
  username: string;
  email: string | null;
  alamat: string | null;
  pendidikan_terakhir: string | null;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  tahun_mulai_bekerja: string | null;
  photo_key: string | null;
}

function formatDate(isoDate: string | null): string {
  if (!isoDate) return "-";
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}-${month}-${year}`;
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  );
}

export function ProfileSummaryCard({
  profile,
  title = "Profil Saya",
}: {
  profile: ProfileSummaryData;
  title?: string;
}) {
  return (
    <Card className="gap-0 border-slate-200 py-0">
      <CardHeader className="border-b bg-slate-50/60 py-3.5">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 pt-5 pb-5 sm:flex-row sm:items-start">
        <div className="flex justify-center sm:w-32 sm:shrink-0">
          <ProfileAvatar userId={profile.id} username={profile.username} photoKey={profile.photo_key} />
        </div>
        <dl className="grid flex-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Nama" value={profile.username} />
          <Info label="Email" value={profile.email || "-"} />
          <Info label="Alamat" value={profile.alamat || "-"} />
          <Info label="Pendidikan Terakhir" value={profile.pendidikan_terakhir || "-"} />
          <Info
            label="Tempat, Tanggal Lahir"
            value={`${profile.tempat_lahir || "-"}, ${formatDate(profile.tanggal_lahir)}`}
          />
          <Info label="Mulai Bekerja" value={profile.tahun_mulai_bekerja || "-"} />
        </dl>
      </CardContent>
    </Card>
  );
}
