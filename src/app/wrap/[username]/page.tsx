import { WrapExperience } from "@/components/WrapExperience";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ private?: string }>;
};

export default async function WrapPage({ params, searchParams }: Props) {
  const { username } = await params;
  const { private: priv } = await searchParams;
  return <WrapExperience login={decodeURIComponent(username)} includePrivate={priv === "1"} />;
}
