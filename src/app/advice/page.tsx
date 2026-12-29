export default function AdvicePage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 leading-7">
      <h1 className="font-serif text-3xl">Advice hub</h1>
      <p className="mt-2">
        Strategies for IELTS General Training UKVI. This site covers Listening, Reading and Writing only.
      </p>

      <section id="listening" className="mt-8">
        <h2 className="text-2xl font-semibold">Listening</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>Part 1: expect a form, spelled names, and a correction. Wait for the second number.</li>
          <li>Part 2: follow the map with your finger. Rooms are often described by what happens there, not by the label alone.</li>
          <li>Part 3: two or three speakers change their minds. Match opinions, not just facts.</li>
          <li>Part 4: read the notes before the lecture starts. The answer is usually a paraphrase.</li>
          <li>Computer: you have 2 minutes at the end to check. Paper: you have 10 minutes to transfer.</li>
          <li>Audio plays once in the real test. Use practice mode only when you are learning a question type.</li>
        </ul>
      </section>

      <section id="reading" className="mt-8">
        <h2 className="text-2xl font-semibold">Reading (General Training)</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>Section 1 is fast scanning of notices, adverts and timetables. Do not linger.</li>
          <li>Section 2 is workplace reading. Headings follow paragraph purpose, not a repeated noun.</li>
          <li>Section 3 is one long passage. Skim first, then match headings before detail questions.</li>
          <li>True / False / Not Given: False needs a contradiction. Not Given means the text is silent.</li>
          <li>Respect word limits. An extra word scores zero even if the idea is right.</li>
          <li>GT Reading needs a higher raw score than Academic for the same band. On the table used here, 32–33 is band 7 and 30–31 is band 6.5.</li>
        </ul>
      </section>

      <section id="writing" className="mt-8">
        <h2 className="text-2xl font-semibold">Writing</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>Task 1: 20 minutes, at least 150 words, all three bullets, tone that matches the reader.</li>
          <li>Formal letter to an unknown reader: Dear Sir or Madam / Yours faithfully.</li>
          <li>If you know the name: Dear Ms Khan / Yours sincerely.</li>
          <li>Informal: Hi or Dear plus a first name, and Best wishes.</li>
          <li>Task 2: 40 minutes, at least 250 words, a clear position, and two developed body paragraphs.</li>
          <li>Leave three minutes to check articles, plurals and spelling.</li>
        </ul>
      </section>

      <section id="time" className="mt-8">
        <h2 className="text-2xl font-semibold">Time management</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>Listening: answer as you listen. Do not wait until the end except in paper transfer time.</li>
          <li>Reading: about 15–17 minutes for Section 1, 18–20 for Section 2, and 23–25 for Section 3.</li>
          <li>Writing: 20 minutes on Task 1, 40 on Task 2. Task 2 carries more weight.</li>
        </ul>
      </section>

      <section id="testday" className="mt-8">
        <h2 className="text-2xl font-semibold">UKVI test-day rules</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>Bring the same passport or ID you used to book. Arrive early.</li>
          <li>UKVI IELTS is a Secure English Language Test. Follow the centre&apos;s rules on phones, watches and bags.</li>
          <li>Computer: answers are typed. You may use the on-screen highlight and notes tools. There is a short Listening review, not a 10-minute transfer.</li>
          <li>Paper: Listening answers must be transferred to the answer sheet in the 10 minutes after the recording. Reading answers go straight onto the answer sheet during the hour.</li>
          <li>Spelling counts. American spelling is accepted if it is consistent and correct, but this site trains British English.</li>
          <li>There is no Speaking paper on this practice site. Book and prepare Speaking separately if your test includes it.</li>
        </ul>
      </section>

      <section id="traps" className="mt-8">
        <h2 className="text-2xl font-semibold">Common traps</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>Distractors: the first detail is mentioned, then rejected.</li>
          <li>Word limit exceeded.</li>
          <li>Plural missing or added.</li>
          <li>Paraphrase missed because you waited for the same word.</li>
          <li>Not Given marked as False.</li>
        </ul>
      </section>
    </main>
  );
}
