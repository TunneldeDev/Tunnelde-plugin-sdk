import "@shoelace-style/shoelace/dist/themes/light.css";
import "@shoelace-style/shoelace/dist/components/button/button.js";
import "@shoelace-style/shoelace/dist/components/card/card.js";
import "@shoelace-style/shoelace/dist/components/input/input.js";

type HostReact = typeof import("react");
type FrontendContext = {
  sdk: { react: HostReact };
  views: { register(id: string, component: (props: Record<string, never>) => unknown): void };
  commands: {
    register(id: string, handler: (input: Record<string, unknown>) => unknown): void;
  };
};

export function activate(context: FrontendContext) {
  const React = context.sdk.react;
  function DemoView() {
    const [name, setName] = React.useState("");
    const [count, setCount] = React.useState(0);
    const input = React.useRef<HTMLElement | null>(null);
    React.useEffect(() => {
      const element = input.current;
      if (!element) return;
      const onInput = (event: Event) => {
        setName((event.target as HTMLElement & { value: string }).value);
      };
      element.addEventListener("sl-input", onInput);
      return () => element.removeEventListener("sl-input", onInput);
    }, []);
    return React.createElement(
      "sl-card",
      { className: "demo-card" },
      React.createElement("h2", null, "Third-party UI library"),
      React.createElement("p", null, "Shoelace Web Components hosted in a React view."),
      React.createElement("sl-input", {
        ref: input,
        label: "Your name",
        value: name,
      }),
      React.createElement(
        "sl-button",
        { variant: "primary", onClick: () => setCount((value) => value + 1) },
        `Hello ${name || "there"} · ${count}`,
      ),
    );
  }
  context.views.register("main", DemoView);
  context.commands.register("hello", () => ({ text: "Hello from the shared UI runtime" }));
  context.commands.register("inspect-host", ({ host }) => {
    if (!host || typeof host !== "object") throw new Error("host is required");
    const { name, address, port } = host as { name?: unknown; address?: unknown; port?: unknown };
    if (typeof name !== "string" || typeof address !== "string" || typeof port !== "number")
      throw new Error("host details are incomplete");
    return { text: `${name}: ${address}:${port}` };
  });
}
