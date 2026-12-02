import Image from "next/image";

import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Latest News & Community Events",
  description:
    "Latest community news and event announcements from the Champapet Arya Vysya Sangam.",
  path: "/latest-news",
  keywords: ["Arya Vysya latest news", "Champapet Arya Vysya events"],
});

export default function LatestNewsPage() {
  return (
    <main className="min-h-screen bg-white">
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#800018]">
            Latest News
          </p>
          <h1 className="mt-1 text-lg font-bold text-[#650014] sm:text-xl">
            తాజా వార్తలు
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            సంఘం వార్తలు, కార్యక్రమాలు మరియు ముఖ్యమైన అప్‌డేట్స్
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
        <article className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
          <header className="border-b border-amber-100 bg-gradient-to-br from-amber-50 to-white px-5 py-4 sm:px-6 sm:py-5">
            <p className="font-semibold text-[#800018]">జై వాసవి</p>
            <p className="mt-1 text-sm font-medium text-gray-600">
              చంపాపేట్ ఆర్యవైశ్య సంఘం
            </p>
            <h2 className="mt-3 text-lg font-bold leading-snug text-[#650014] sm:text-xl">
              కార్తీక వన భోజన మహోత్సవం
            </h2>
            <p className="mt-3 font-semibold text-gray-700">
              తేదీ 06-12-2026, ఆదివారం · ఉదయం 9:30 గంటలకు
            </p>
          </header>

          <div className="space-y-5 px-4 py-4 sm:px-6 sm:py-5">
            <section>
              <h3 className="mb-3 text-lg font-bold text-[#800018]">
                కార్యక్రమ పోస్టర్లు
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <figure className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  <div className="relative h-[260px] sm:h-[300px]">
                    <Image
                      src="/images/latest-news-champapet-event.jpeg"
                      alt="చంపాపేట్ ఆర్యవైశ్య సంఘం కార్తీక వన భోజన మహోత్సవం ఆహ్వాన పత్రిక"
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-contain"
                    />
                  </div>
                  <figcaption className="flex min-h-11 items-center justify-center px-3 py-2 text-center text-xs text-gray-600">
                    చంపాపేట్ ఆర్యవైశ్య సంఘం కార్యక్రమ ఆహ్వాన పత్రిక
                  </figcaption>
                </figure>

                <figure className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  <div className="relative h-[260px] sm:h-[300px]">
                    <Image
                      src="/images/latest-news-kartika-vanabhojanalu.jpeg"
                      alt="సరూర్ నగర్ మండల ఆర్యవైశ్య సంఘం కార్యక్రమ ఆహ్వాన పత్రిక"
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-contain"
                    />
                  </div>
                  <figcaption className="flex min-h-11 items-center justify-center px-3 py-2 text-center text-xs text-gray-600">
                    సరూర్ నగర్ మండల ఆర్యవైశ్య సంఘం కార్యక్రమ ఆహ్వాన పత్రిక
                  </figcaption>
                </figure>
              </div>
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <section className="rounded-xl bg-[#fffaf1] p-4">
                <h3 className="mb-3 font-bold text-[#800018]">
                  కార్యక్రమ వివరాలు
                </h3>
                <ul className="list-inside list-disc space-y-2 text-sm leading-6 text-gray-700 sm:text-base">
                  <li>కార్తీక దామోదర పూజ (ఉసిరి చెట్టుకు పూజ)</li>
                  <li>మహా రుద్రాభిషేకం</li>
                  <li>సహస్ర దీపాలంకరణ</li>
                </ul>
              </section>

              <section className="rounded-xl bg-[#fffaf1] p-4">
                <h3 className="mb-3 font-bold text-[#800018]">
                  వినోద కార్యక్రమాలు
                </h3>
                <ul className="list-inside list-disc space-y-2 text-sm leading-6 text-gray-700 sm:text-base">
                  <li>తంబోలా ఆట</li>
                  <li>దాండియా నృత్యాలు</li>
                </ul>
              </section>
            </div>

            <section className="rounded-xl border border-amber-200 p-4">
              <h3 className="font-bold text-[#800018]">కార్యస్థలం</h3>
              <p className="mt-2 text-sm leading-6 text-gray-700 sm:text-base">
                శ్రీ సాయిబాబా దేవాలయం, మల్లాపూర్, బాలాపూర్.
              </p>
            </section>

            <p className="rounded-xl bg-[#800018] px-4 py-2 text-center text-sm font-semibold leading-5 text-white sm:text-base">
              ప్రతీ సభ్యుడు విచ్చేసి కార్యక్రమాన్ని జయప్రదం చేయగలరని మనవి.
            </p>

            <section>
              <h3 className="font-bold text-[#800018]">
                ఆహ్వానించు వారు · చంపాపేట్ ఆర్యవైశ్య సంఘం
              </h3>
              <ul className="mt-3 grid gap-2 text-sm text-gray-700 sm:grid-cols-3 sm:text-base">
                <li>
                  <span className="font-semibold">అధ్యక్షులు:</span>{" "}
                  ఇడుకుళ్ళ విజయనాథ్
                </li>
                <li>
                  <span className="font-semibold">కార్యదర్శి:</span>{" "}
                  ఊరే మధుసూదన్ గుప్తా
                </li>
                <li>
                  <span className="font-semibold">కోశాధికారి:</span>{" "}
                  చిత్తనూరి నరేష్ గుప్తా
                </li>
              </ul>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
