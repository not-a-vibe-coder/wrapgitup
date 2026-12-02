import { WrapExperience } from "@/components/WrapExperience";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ private?: string; year?: string }>;
};

export default async function WrapPage({ params, searchParams }: Props) {
  const { username } = await params;
  const { private: priv, year } = await searchParams;
  const y = Number(year);
  return (
    <WrapExperience
      login={decodeURIComponent(username)}
      includePrivate={priv === "1"}
      year={Number.isInteger(y) && y >= 2008 ? y : undefined}
    />
  );
}
