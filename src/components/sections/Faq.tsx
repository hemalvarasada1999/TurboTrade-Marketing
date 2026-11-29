import { FAQ_ITEMS } from "@/content/faq";

/* ══════════════ FAQ ══════════════
   The questions and answers live in src/content/faq.ts, which also feeds the
   FAQPage structured data. Read the editing rules there before changing any. */

export default function Faq() {
  return (
    <section id="faq" className="defer-paint">
      <div className="wrap">
        <div className="s-head ctr">
          <span className="eyebrow">Fair questions</span>
          <h2>Yes, but.</h2>
        </div>
        <div className="faq">
          {FAQ_ITEMS.map((item) => (
            <details key={item.q} open={item.open}>
              <summary>{item.q}</summary>
              <div className="a">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
