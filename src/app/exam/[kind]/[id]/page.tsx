import { ExamPlayer } from "@/components/ExamPlayer";

export default async function ExamPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; id: string }>;
  searchParams: Promise<{ practice?: string }>;
}) {
  const { kind, id } = await params;
  const sp = await searchParams;
  return <ExamPlayer kind={kind} id={id} practice={sp.practice === "1"} />;
}
