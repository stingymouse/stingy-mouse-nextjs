import Image from "next/image";
import Link from "next/link";

const values = [
  {
    title: "More Elasticity",
    text: "A fuller history makes it easier to understand price movement, store variation, and similar alternatives.",
  },
  {
    title: "More Insights",
    text: "A useful buying platform should do more than list products. It should provide context people can actually act on.",
  },
  {
    title: "More Transparency",
    text: "Comparing products, stores, and brands from multiple angles gives people more confidence before they buy.",
  },
];

export default function MissionPage() {
  return (
    <section className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch">
        <div className="border border-[#d7ebed] bg-[linear-gradient(135deg,#ffffff,#f4fbfb)] px-6 py-8 shadow-[0_24px_60px_rgba(15,23,42,0.06)] sm:px-8 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#007c83]">
            Our Mission
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
            Empowering you at tomorrow&apos;s purchase.
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-600">
            StingyMouse exists to make purchase decisions less opaque. We want
            people to see what is changing, what is worth comparing, and where
            confidence should come from before they spend.
          </p>
          <p className="mt-4 max-w-3xl text-base leading-8 text-slate-600">
            The goal is not just saving money. It is giving people better
            decision intelligence around items, brands, and sites in one place.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/about-us"
              className="border border-[#00b3b3] bg-[#00b3b3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#00989b]"
            >
              Learn More About Us
            </Link>
            <Link
              href="/watch"
              className="border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
            >
              Explore Use Cases
            </Link>
          </div>
        </div>

        <div className="border border-[#d7ebed] bg-white p-4 shadow-[0_24px_60px_rgba(15,23,42,0.06)]">
          <Image
            src="/static-pages/images/mission1.jpg"
            alt="Mission illustration"
            width={1400}
            height={900}
            className="h-full w-full object-cover"
            priority
          />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div className="border border-[#d7ebed] bg-white p-4 shadow-[0_20px_50px_rgba(15,23,42,0.05)]">
          <Image
            src="/static-pages/images/1.png"
            alt="StingyMouse product concept"
            width={1500}
            height={844}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="border border-[#d7ebed] bg-[#eef7f8] px-6 py-8 shadow-[0_20px_50px_rgba(15,23,42,0.05)] sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
            Our Vision
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-slate-900">
            Bringing buyer and seller together with more context
          </h2>
          <p className="mt-4 text-base leading-8 text-slate-600">
            The legacy mission page talked about a unified platform for modern
            purchase and analysis. That idea still works. Whether someone is
            watching prices, comparing inventory, evaluating brands, or sharing
            experience, the product should make those decisions more visible and
            less fragmented.
          </p>
          <p className="mt-4 text-base leading-8 text-slate-600">
            A better buying experience comes from clearer signals, broader
            comparison, and a stronger feedback loop between data and community.
          </p>
        </div>
      </div>

      <div className="border border-[#d7ebed] bg-white px-6 py-8 shadow-[0_20px_50px_rgba(15,23,42,0.05)] sm:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#007c83]">
            Our Value
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-slate-900">
            What the product should unlock for people
          </h2>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {values.map((value) => (
            <div
              key={value.title}
              className="border border-[#d8ebed] bg-[linear-gradient(180deg,#ffffff,#fbffff)] px-5 py-5 shadow-[0_14px_34px_rgba(15,23,42,0.04)]"
            >
              <h3 className="text-2xl font-semibold text-slate-900">
                {value.title}
              </h3>
              <p className="mt-4 text-sm leading-7 text-slate-600">
                {value.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
