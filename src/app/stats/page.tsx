import { catalog } from "@/lib/catalog";

export default function StatsPage() {
  const c = catalog.counts;
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-serif text-3xl">Content statistics</h1>
      <p className="mt-2 text-slate-600">
        Every scenario is original to this site. Counts below are the live bank used by practice, drills and mocks.
      </p>
      <table className="mt-6 w-full overflow-hidden rounded-xl bg-white text-left shadow-sm">
        <tbody>
          <tr className="border-b">
            <th className="px-4 py-3">Listening sets (Parts 1–4)</th>
            <td className="px-4 py-3">{c.listening}</td>
          </tr>
          <tr className="border-b">
            <th className="px-4 py-3">Reading sets (Sections 1–3)</th>
            <td className="px-4 py-3">{c.reading}</td>
          </tr>
          <tr className="border-b">
            <th className="px-4 py-3">Writing prompts (Task 1 and Task 2)</th>
            <td className="px-4 py-3">{c.writing}</td>
          </tr>
          <tr className="border-b">
            <th className="px-4 py-3">Full mock combinations</th>
            <td className="px-4 py-3">{c.mocks}</td>
          </tr>
          <tr className="border-b">
            <th className="px-4 py-3">Listening questions</th>
            <td className="px-4 py-3">{c.listeningQuestions}</td>
          </tr>
          <tr className="border-b">
            <th className="px-4 py-3">Reading questions</th>
            <td className="px-4 py-3">{c.readingQuestions}</td>
          </tr>
          <tr>
            <th className="px-4 py-3">Total distinct scenarios</th>
            <td className="px-4 py-3 font-semibold">{c.totalScenarios}</td>
          </tr>
        </tbody>
      </table>
    </main>
  );
}
