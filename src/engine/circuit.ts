import { inputCount, isGate, MAX_INPUTS, MIN_INPUTS, outputCount } from "./gates";
import type { Circuit, Component, ComponentKind, PinRef, Wire } from "./types";

export const emptyCircuit = (): Circuit => ({ components: [], wires: [] });

let counter = 0;
export const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;

export type ConnectCheck = { ok: true } | { ok: false; reason: string };

/** Is there a path of wires from component a to component b? */
function reaches(circuit: Circuit, a: string, b: string): boolean {
  const seen = new Set<string>();
  const stack = [a];
  while (stack.length) {
    const id = stack.pop()!;
    if (id === b) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const w of circuit.wires) if (w.from.component === id) stack.push(w.to.component);
  }
  return false;
}

/** Validates a new wire from an output pin to an input pin. */
export function canConnect(circuit: Circuit, from: PinRef, to: PinRef): ConnectCheck {
  const a = circuit.components.find((c) => c.id === from.component);
  const b = circuit.components.find((c) => c.id === to.component);
  if (!a || !b) return { ok: false, reason: "That part is no longer on the board." };
  if (from.pin < 0 || from.pin >= outputCount(a.kind)) return { ok: false, reason: "Wires start at an output pin." };
  if (to.pin < 0 || to.pin >= inputCount(b.kind, b.inputs)) return { ok: false, reason: "Wires end at an input pin." };
  if (a.id === b.id) return { ok: false, reason: "A part can't feed its own input." };
  if (circuit.wires.some((w) => w.to.component === to.component && w.to.pin === to.pin))
    return { ok: false, reason: "That input already has a wire. One input can only listen to one signal." };
  if (reaches(circuit, b.id, a.id)) return { ok: false, reason: "That would make a loop. Feedback loops come later!" };
  return { ok: true };
}

export function connect(circuit: Circuit, from: PinRef, to: PinRef): { circuit: Circuit; check: ConnectCheck } {
  const check = canConnect(circuit, from, to);
  if (!check.ok) return { circuit, check };
  const wire: Wire = { id: newId("w"), from: { ...from }, to: { ...to } };
  return { circuit: { ...circuit, wires: [...circuit.wires, wire] }, check };
}

export function addComponent(circuit: Circuit, kind: ComponentKind, x: number, y: number, extra: Partial<Component> = {}): { circuit: Circuit; component: Component } {
  const component: Component = { id: newId("c"), kind, x, y, ...(isGate(kind) && kind !== "NOT" ? { inputs: 2 } : {}), ...(kind === "INPUT" ? { value: 0 } : {}), ...extra };
  return { circuit: { ...circuit, components: [...circuit.components, component] }, component };
}

export function moveComponent(circuit: Circuit, id: string, x: number, y: number): Circuit {
  return { ...circuit, components: circuit.components.map((c) => (c.id === id ? { ...c, x, y } : c)) };
}

export function removeComponent(circuit: Circuit, id: string): Circuit {
  const c = circuit.components.find((k) => k.id === id);
  if (!c || c.locked) return circuit;
  return {
    components: circuit.components.filter((k) => k.id !== id),
    wires: circuit.wires.filter((w) => w.from.component !== id && w.to.component !== id),
  };
}

export function removeWire(circuit: Circuit, id: string): Circuit {
  return { ...circuit, wires: circuit.wires.filter((w) => w.id !== id) };
}

export function toggleInput(circuit: Circuit, id: string): Circuit {
  return { ...circuit, components: circuit.components.map((c) => (c.id === id && c.kind === "INPUT" ? { ...c, value: c.value === 1 ? 0 : 1 } : c)) };
}

/** Changes a gate's number of inputs; wires on removed pins are dropped. */
export function setInputCount(circuit: Circuit, id: string, n: number): Circuit {
  const c = circuit.components.find((k) => k.id === id);
  if (!c || !isGate(c.kind) || c.kind === "NOT") return circuit;
  const inputs = Math.min(MAX_INPUTS, Math.max(MIN_INPUTS, n));
  return {
    components: circuit.components.map((k) => (k.id === id ? { ...k, inputs } : k)),
    wires: circuit.wires.filter((w) => !(w.to.component === id && w.to.pin >= inputs)),
  };
}

export function setLabel(circuit: Circuit, id: string, label: string): Circuit {
  return { ...circuit, components: circuit.components.map((c) => (c.id === id ? { ...c, label: label.slice(0, 3).toUpperCase() } : c)) };
}
