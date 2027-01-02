import type {
  BuiltInLayerExtensionContext,
  ComputedScatterNodeModel,
  ScatterSeries,
  TooltipItemEntry,
} from "modern-charts/scatter";

export type ScatterXCrosshairOptions = {
  formatX: (value: number) => string;
  formatY: (value: number) => string;
};

export function createScatterXCrosshair({ formatX, formatY }: ScatterXCrosshairOptions) {
  let dispose: (() => void) | undefined;

  return (ctx: BuiltInLayerExtensionContext<ScatterSeries[], ComputedScatterNodeModel>) => {
    dispose?.();
    if (!ctx.isInteractive || !ctx.xScale) return;

    const rowsByX = new Map<number, TooltipItemEntry[]>();
    for (const series of ctx.data) {
      const color = series.color ?? ctx.colorScale(series.id);
      for (const point of series.data) {
        const { x, y } = point;
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        const pointLabel =
          typeof point.label === "string" && point.label.trim()
            ? point.label
            : series.id;
        const rows = rowsByX.get(x) ?? [];
        if (!rows.some(({ label, value }) => label === pointLabel && value === y)) {
          rows.push({ label: pointLabel, value: y, formattedValue: formatY(y), color });
        }
        rowsByX.set(x, rows);
      }
    }

    const slices = Array.from(rowsByX, ([x, items]) => ({
      x,
      position: Number(ctx.xScale(x)),
      items,
    })).filter(({ position }) => position >= 0 && position <= ctx.innerWidth);
    const [firstSlice] = slices;
    if (!firstSlice) return;

    const slicesByX = new Map(slices.map((slice) => [slice.x, slice]));
    const slicesByMark = new Map(ctx.items.map(({ item, mark }) => [mark, slicesByX.get(item.xValue)]));
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("class", "mc-scatter-x-crosshair");
    line.setAttribute("y1", "0");
    line.setAttribute("y2", String(ctx.innerHeight));
    line.setAttribute("stroke", ctx.theme.mutedTextColor);
    line.setAttribute("stroke-dasharray", "4 4");
    line.setAttribute("pointer-events", "none");
    line.setAttribute("aria-hidden", "true");
    line.setAttribute("visibility", "hidden");
    ctx.layerGroup.appendChild(line);

    const listeners = new AbortController();
    const { signal } = listeners;
    let activePosition: number | null = null;
    let activeTarget: EventTarget | null = null;

    const hide = () => {
      if (activePosition === null) return;
      activePosition = null;
      activeTarget = null;
      line.setAttribute("visibility", "hidden");
      ctx.hideTooltip();
    };

    const show = (slice: (typeof slices)[number], event: MouseEvent | FocusEvent) => {
      const pointer = event instanceof MouseEvent ? event : undefined;
      const anchor = !pointer && event.target instanceof Element
        ? event.target.getBoundingClientRect()
        : undefined;
      activePosition = slice.position;
      activeTarget = event.target;
      line.setAttribute("x1", String(slice.position));
      line.setAttribute("x2", String(slice.position));
      line.setAttribute("visibility", "visible");

      ctx.showTooltip(
        {
          title: formatX(slice.x),
          items: slice.items,
          source: pointer ? "pointer" : "keyboard",
          anchor,
        },
        pointer?.clientX ?? anchor?.left ?? 0,
        pointer?.clientY ?? anchor?.top ?? 0,
        { enabled: true, position: "follow" },
      );
    };

    const showNearestDate = (event: MouseEvent) => {
      const matrix = ctx.rootGroup.getScreenCTM();
      if (!matrix) return hide();
      const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      if (x < 0 || x > ctx.innerWidth || y < 0 || y > ctx.innerHeight) return hide();

      const slice = slices.reduce(
        (nearest, candidate) => Math.abs(candidate.position - x) < Math.abs(nearest.position - x)
          ? candidate
          : nearest,
        firstSlice,
      );
      if (slice.position !== activePosition || event.target !== activeTarget) {
        show(slice, event);
      }
    };

    ctx.svg.addEventListener("mousemove", showNearestDate, { signal });
    ctx.svg.addEventListener("click", showNearestDate, { signal });
    ctx.svg.addEventListener("mouseleave", hide, { signal });
    ctx.svg.addEventListener("focusin", (event) => {
      const slice = event.target instanceof SVGElement ? slicesByMark.get(event.target) : undefined;
      if (slice) show(slice, event);
      else hide();
    }, { signal });
    ctx.svg.addEventListener("focusout", hide, { signal });

    dispose = () => {
      listeners.abort();
      hide();
      line.remove();
    };
  };
}
