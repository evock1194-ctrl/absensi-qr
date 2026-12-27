import { RoleLogin } from "../role-login";

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <RoleLogin role="siswa" error={error} />;
}
