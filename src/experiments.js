function content(panel, title, intro, controls) {
  panel.innerHTML = "<h4>" + title + "</h4><p>" + intro + "</p>" + controls;
}
async function digest(input) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );
  return new Uint8Array(bytes);
}
const hex = (bytes) =>
  Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
export const labs = {
  "Base converter"(p) {
    content(
      p,
      "One integer, three representations.",
      "Choose the input base and inspect the same unsigned value in binary, decimal and hexadecimal.",
      '<label>Input base<select><option value="10">Decimal</option><option value="2">Binary</option><option value="16">Hexadecimal</option></select></label><label>Value<input value="42" maxlength="64" spellcheck="false"></label><output aria-live="polite"></output>',
    );
    const input = p.querySelector("input"),
      select = p.querySelector("select"),
      out = p.querySelector("output");
    function render() {
      const radix = select.value,
        s = input.value.trim(),
        valid = { 2: /^[01]+$/, 10: /^[0-9]+$/, 16: /^[\da-f]+$/i };
      if (!valid[radix].test(s)) {
        out.textContent = "Enter digits valid for the selected base.";
        return;
      }
      const n = BigInt({ 2: "0b", 10: "", 16: "0x" }[radix] + s);
      out.textContent =
        "BIN  " +
        n.toString(2) +
        "\nDEC  " +
        n +
        "\nHEX  " +
        n.toString(16).toUpperCase();
    }
    input.oninput = select.onchange = render;
    render();
  },
  "Hash avalanche"(p) {
    content(
      p,
      "Change a character. Compare 256 bits.",
      "SHA-256 maps each UTF-8 message to a fixed-length digest. Edit either message to measure the bits that change.",
      '<label>Message A<input maxlength="2048" value="system"></label><label>Message B<input maxlength="2048" value="System"></label><output aria-live="polite"></output>',
    );
    const inputs = [...p.querySelectorAll("input")],
      out = p.querySelector("output");
    let run = 0;
    async function render() {
      const id = ++run;
      try {
        const [a, b] = await Promise.all(inputs.map((i) => digest(i.value)));
        if (id !== run) return;
        let bits = 0;
        a.forEach((v, i) => {
          let diff = v ^ b[i];
          while (diff) {
            bits++;
            diff &= diff - 1;
          }
        });
        out.textContent =
          "A  " +
          hex(a) +
          "\nB  " +
          hex(b) +
          "\n\n" +
          bits +
          " / 256 bits differ";
      } catch {
        out.textContent =
          "Open this lab over HTTPS or localhost to enable browser hashing.";
      }
    }
    inputs.forEach((i) => (i.oninput = render));
    render();
  },
  "CTF practice"(p) {
    content(
      p,
      "Practice log.",
      "I use CTF challenges and TryHackMe guided labs to practice Linux, networking and debugging.",
      "<details><summary>Binary analysis</summary><p>I’m learning to inspect compiled programs using disassembly and GDB.</p></details><details><summary>CyberCamp 6.0</summary><p>I worked on decoding radio-frequency pulses during the hackathon.</p></details>",
    );
  },
  "Call stack"(p) {
    content(
      p,
      "Follow a function call.",
      "Step through a small program. Each call adds a frame, and each return removes the most recent one.",
      '<pre>main() → total(3) → double(3)</pre><output aria-live="polite"></output><div class="actions"><button>Step back</button><button>Step forward</button></div>',
    );
    const states = [
        "Program ready · stack empty",
        "main()",
        "total(n = 3)\nmain()",
        "double(n = 3)\ntotal(n = 3)\nmain()",
        "total(n = 3) · received 6\nmain()",
        "main() · received 6",
        "Program complete · stack empty",
      ],
      [back, next] = p.querySelectorAll("button");
    let step = 0;
    function render() {
      p.querySelector("output").textContent = states[step];
      back.disabled = step === 0;
      next.disabled = step === states.length - 1;
    }
    back.onclick = () => {
      step--;
      render();
    };
    next.onclick = () => {
      step++;
      render();
    };
    render();
  },
  "Instruction trace"(p) {
    content(
      p,
      "Read a small instruction sequence.",
      "Inspect a teaching CPU with one register. Step through its instructions and observe how the register changes.",
      '<pre></pre><output aria-live="polite"></output><div class="actions"><button>Execute instruction</button><button>Reset trace</button></div>',
    );
    const ops = [
        ["LOAD", 4],
        ["ADD", 3],
        ["MUL", 2],
        ["SUB", 1],
      ],
      [next, reset] = p.querySelectorAll("button");
    let pc = 0,
      r = 0;
    function render() {
      p.querySelector("pre").textContent = ops
        .map(([op, n], i) => (i === pc ? "→ " : "  ") + op + " " + n)
        .join("\n");
      p.querySelector("output").textContent =
        "R0 = " +
        r +
        " · " +
        (pc === ops.length ? "Finished" : "Next instruction " + (pc + 1));
      next.disabled = pc === ops.length;
    }
    next.onclick = () => {
      const [op, n] = ops[pc++];
      r = { LOAD: n, ADD: r + n, MUL: r * n, SUB: r - n }[op];
      render();
    };
    reset.onclick = () => {
      pc = 0;
      r = 0;
      render();
    };
    render();
  },
};
