import { useState } from "react";
import { sfx } from "../audio/sound";
import { BOOKS, type Diagram } from "../content/library";
import { useGame } from "../state/store";
import { Button, Overlay } from "../ui/Pixel";
import { GateImg, TruthMini } from "../ui/Sprites";

function DiagramView({ d }: { d: Diagram }) {
  if (d.type === "bits")
    return (
      <div className="diagram bits">
        {d.bits.map((b, i) => (
          <figure key={i}>
            <GateImg k={b ? "OUTPUT_1" : "OUTPUT_0"} scale={2} />
            <figcaption>{b}<small>{2 ** (d.bits.length - 1 - i)}</small></figcaption>
          </figure>
        ))}
      </div>
    );
  if (d.type === "gate")
    return (
      <div className="diagram gate">
        <GateImg k={d.gate === "NOT" ? "NOT_1" : `${d.gate}_2`} scale={3} />
        <TruthMini gate={d.gate} />
      </div>
    );
  if (d.type === "gates")
    return (
      <div className="diagram gates">
        {d.gates.map((g) => (
          <figure key={g}>
            <GateImg k={g === "NOT" ? "NOT_1" : `${g}_2`} scale={2} />
            <figcaption>{g}</figcaption>
          </figure>
        ))}
      </div>
    );
  return (
    <div className="diagram gates">
      <figure><GateImg k="NAND_2" scale={2} /><figcaption>A, A</figcaption></figure>
      <span className="equals">=</span>
      <figure><GateImg k="NOT_1" scale={2} /><figcaption>NOT A</figcaption></figure>
    </div>
  );
}

export function Library() {
  const close = useGame((s) => s.closeOverlay);
  const [bookId, setBook] = useState(BOOKS[0].id);
  const book = BOOKS.find((b) => b.id === bookId)!;
  return (
    <Overlay onClose={() => { sfx.close(); close(); }} label="Reference library">
      <div className="library">
        <div className="library-shelf" role="tablist" aria-label="Books">
          {BOOKS.map((b) => (
            <button
              key={b.id}
              role="tab"
              aria-selected={b.id === bookId}
              className={`spine spine-${b.spine} ${b.id === bookId ? "is-out" : ""}`}
              onClick={() => { sfx.open(); setBook(b.id); }}
            >
              <span>{b.title}</span>
            </button>
          ))}
        </div>
        <div className="library-book">
          <p className="eyebrow">Reference</p>
          <h2 className="hand">{book.title}</h2>
          {book.pages.map((p, i) => (
            <section key={i}>
              {p.text.map((t, j) => <p key={j}>{t}</p>)}
              {p.diagram && <DiagramView d={p.diagram} />}
            </section>
          ))}
          <div className="page-actions"><Button icon="close" onClick={close} title="Put the book back" /></div>
        </div>
      </div>
    </Overlay>
  );
}
