/* ==========================================================================
   PEC 3 · charts.js
   Visualización narrativa con D3. Sin dependencias externas salvo d3.v7.
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.STORY_DATA;
  if (!DATA) return;

  // --- Formato español ------------------------------------------------------
  const locale = d3.formatLocale({
    decimal: ",",
    thousands: ".",
    grouping: [3],
    currency: ["", " €"],
    percent: "%",
    minus: "−",
    nan: "—"
  });
  const fmtNum = locale.format(",");
  const fmtDec = locale.format(",.1f");
  const fmtPct = (v) => (v == null || Number.isNaN(v) ? "—" : locale.format(".1f")(v * 100) + " %");
  const fmtPct0 = (v) => (v == null || Number.isNaN(v) ? "—" : locale.format(".0f")(v * 100) + " %");

  const state = { treatment: "full" };
  const T = () => state.treatment;

  const COLORS = {
    ink: "#1b1a17",
    muted: "#6f675c",
    line: "#d8d0c2",
    lineStrong: "#b9ae9c",
    accent: "#b4472f",
    teal: "#24655f",
    gold: "#b8862f",
    paper2: "#efe9de"
  };

  const SEGMENT_COLOR = (s) =>
    s === "Online TA" ? COLORS.teal : s === "Groups" ? COLORS.accent : COLORS.lineStrong;

  const LEAD_ORDER = ["0-7", "8-30", "31-90", "91-180", "181-365", ">365"];
  const LEAD_LABEL = {
    "0-7": "0–7",
    "8-30": "8–30",
    "31-90": "31–90",
    "91-180": "91–180",
    "181-365": "181–365",
    ">365": ">365"
  };

  // Orden fijo tomado de los datos publicados: así el cambio al depurar es
  // comparable fila a fila.
  const SEGMENT_ORDER = DATA.segments.full.map((d) => d.market_segment);

  // --- Tooltip --------------------------------------------------------------
  const tip = d3.select("#tooltip");
  function showTip(html, event) {
    tip.html(html).classed("is-visible", true);
    const pad = 14;
    const node = tip.node();
    const rect = node.getBoundingClientRect();
    let x = event.clientX + 18;
    let y = event.clientY + 18;
    if (x + rect.width > window.innerWidth - pad) x = event.clientX - rect.width - 18;
    if (y + rect.height > window.innerHeight - pad) y = event.clientY - rect.height - 18;
    tip.style("left", Math.max(pad, x) + "px").style("top", Math.max(pad, y) + "px");
  }
  function hideTip() {
    tip.classed("is-visible", false);
  }
  function row(label, value) {
    return `<div class="t-row"><span>${label}</span><span>${value}</span></div>`;
  }

  // --- Utilidades SVG -------------------------------------------------------
  function clearChart(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    el.innerHTML = "";
    return d3.select(el);
  }

  function svgBase(host, w, h) {
    return host
      .append("svg")
      .attr("viewBox", `0 0 ${w} ${h}`)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .attr("aria-hidden", "true")
      .attr("focusable", "false");
  }

  // =========================================================================
  // 1 · BARRAS POR CANAL
  // =========================================================================
  function drawSegments() {
    const host = clearChart("chart-segments");
    if (!host) return;

    const rows = DATA.segments[T()]
      .slice()
      .sort((a, b) => b.tasa - a.tasa);

    const W = 900;
    const m = { top: 26, right: 200, bottom: 54, left: 168 };
    const rowH = 54;
    const H = m.top + rows.length * rowH + m.bottom;
    const innerW = W - m.left - m.right;
    const innerH = rows.length * rowH;

    const svg = svgBase(host, W, H);

    const x = d3.scaleLinear().domain([0, 0.7]).range([0, innerW]);

    const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

    // rejilla
    const grid = g.append("g").attr("class", "grid");
    x.ticks(4).forEach((t) => {
      grid
        .append("line")
        .attr("x1", x(t))
        .attr("x2", x(t))
        .attr("y1", -8)
        .attr("y2", innerH);
    });

    // eje inferior
    const axis = g
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${innerH})`)
      .call(
        d3
          .axisBottom(x)
          .tickValues([0, 0.2, 0.4, 0.6])
          .tickFormat((d) => fmtPct0(d))
          .tickSize(4)
      );
    axis.select(".domain").remove();

    rows.forEach((d, i) => {
      const y = i * rowH;
      const color = SEGMENT_COLOR(d.market_segment);
      const gRow = g.append("g").attr("transform", `translate(0,${y})`);

      // etiqueta izquierda
      gRow
        .append("text")
        .attr("class", "label")
        .attr("x", -14)
        .attr("y", 17)
        .attr("text-anchor", "end")
        .style("font-weight", d.market_segment === "Online TA" ? 600 : 400)
        .text(d.market_segment);

      // pista
      gRow
        .append("rect")
        .attr("class", "bar-track")
        .attr("x", 0)
        .attr("y", 4)
        .attr("width", innerW)
        .attr("height", 22)
        .attr("rx", 3);

      // barra
      gRow
        .append("rect")
        .attr("x", 0)
        .attr("y", 4)
        .attr("height", 22)
        .attr("rx", 3)
        .attr("width", 0)
        .attr("fill", color)
        .transition()
        .duration(720)
        .ease(d3.easeCubicOut)
        .attr("width", Math.max(1.5, x(d.tasa)));

      // valor + contexto
      const end = Math.max(1.5, x(d.tasa));
      gRow
        .append("text")
        .attr("class", "value")
        .attr("x", end + 10)
        .attr("y", 19)
        .text(fmtPct(d.tasa));
      gRow
        .append("text")
        .attr("class", "sub")
        .attr("x", end + 10)
        .attr("y", 34)
        .text(`${fmtNum(d.n)} res. · ${fmtPct(d.cuota)} del total`);

      // zona de interacción
      gRow
        .append("rect")
        .attr("class", "hit")
        .attr("x", -m.left)
        .attr("y", 0)
        .attr("width", innerW + m.left)
        .attr("height", rowH)
        .on("mousemove", (event) =>
          showTip(
            `<strong>${d.market_segment}</strong>` +
              row("Tasa de cancelación", fmtPct(d.tasa)) +
              row("Reservas", fmtNum(d.n)) +
              row("Canceladas", fmtNum(d.canceladas)) +
              row("Cuota de cancelaciones", fmtPct(d.cuota)),
            event
          )
        )
        .on("mouseleave", hideTip);
    });
  }

  // =========================================================================
  // 2 · LÍNEAS DE ANTELACIÓN
  // =========================================================================
  function drawLead() {
    const host = clearChart("chart-lead");
    if (!host) return;

    const total = DATA.lead[T()];
    const byHotel = DATA.lead_hotel[T()];

    const W = 900;
    const H = 440;
    const m = { top: 34, right: 40, bottom: 82, left: 58 };
    const innerW = W - m.left - m.right;
    const innerH = H - m.top - m.bottom;

    const svg = svgBase(host, W, H);
    const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

    const x = d3.scalePoint().domain(LEAD_ORDER).range([0, innerW]);
    const y = d3.scaleLinear().domain([0, 0.7]).range([innerH, 0]);

    // rejilla + eje y
    y.ticks(4).forEach((t) => {
      g.append("line")
        .attr("class", "grid")
        .attr("x1", 0)
        .attr("x2", innerW)
        .attr("y1", y(t))
        .attr("y2", y(t));
    });
    const yAxis = g
      .append("g")
      .attr("class", "axis")
      .call(d3.axisLeft(y).ticks(4).tickFormat((d) => fmtPct0(d)).tickSize(4));
    yAxis.select(".domain").remove();

    // área total
    const area = d3
      .area()
      .x((d) => x(d.lead_bin))
      .y0(innerH)
      .y1((d) => y(d.tasa))
      .curve(d3.curveMonotoneX);
    g.append("path")
      .datum(total)
      .attr("d", area)
      .attr("fill", COLORS.ink)
      .attr("opacity", 0.045);

    const series = [
      {
        name: "Total",
        color: COLORS.ink,
        width: 2.6,
        data: total,
        radius: 5
      },
      {
        name: "City Hotel",
        color: COLORS.teal,
        width: 1.8,
        data: byHotel.filter((d) => d.hotel === "City Hotel"),
        radius: 3.8
      },
      {
        name: "Resort Hotel",
        color: COLORS.accent,
        width: 1.8,
        data: byHotel.filter((d) => d.hotel === "Resort Hotel"),
        radius: 3.8
      }
    ];

    const line = d3
      .line()
      .x((d) => x(d.lead_bin))
      .y((d) => y(d.tasa))
      .curve(d3.curveMonotoneX);

    series.forEach((s) => {
      g.append("path")
        .datum(s.data)
        .attr("fill", "none")
        .attr("stroke", s.color)
        .attr("stroke-width", s.width)
        .attr("stroke-linecap", "round")
        .attr("d", line);

      g.selectAll(`circle.${s.name.replace(/\s/g, "")}`)
        .data(s.data)
        .join("circle")
        .attr("cx", (d) => x(d.lead_bin))
        .attr("cy", (d) => y(d.tasa))
        .attr("r", s.radius)
        .attr("fill", s.color)
        .attr("stroke", "#fbf8f2")
        .attr("stroke-width", 1.5);
    });

    // etiquetas de los extremos (serie total)
    const first = total[0];
    const high = total.find((d) => d.lead_bin === "181-365") || total[total.length - 1];
    g.append("text")
      .attr("class", "value")
      .attr("x", x(first.lead_bin) + 8)
      .attr("y", y(first.tasa) - 12)
      .style("paint-order", "stroke")
      .style("stroke", "#fbf8f2")
      .style("stroke-width", "4px")
      .style("stroke-linejoin", "round")
      .text(fmtPct(first.tasa));
    g.append("text")
      .attr("class", "value")
      .attr("x", x(high.lead_bin))
      .attr("y", y(high.tasa) - 14)
      .attr("text-anchor", "middle")
      .style("paint-order", "stroke")
      .style("stroke", "#fbf8f2")
      .style("stroke-width", "4px")
      .style("stroke-linejoin", "round")
      .text(fmtPct(high.tasa));

    // eje x con n debajo
    LEAD_ORDER.forEach((bin) => {
      const d = total.find((z) => z.lead_bin === bin);
      g.append("text")
        .attr("class", "axis")
        .attr("x", x(bin))
        .attr("y", innerH + 24)
        .attr("text-anchor", "middle")
        .style("font-size", "11px")
        .style("fill", COLORS.muted)
        .text(LEAD_LABEL[bin]);
      g.append("text")
        .attr("class", "sub")
        .attr("x", x(bin))
        .attr("y", innerH + 42)
        .attr("text-anchor", "middle")
        .text(d ? fmtNum(d.n) : "");
    });
    g.append("text")
      .attr("class", "sub")
      .attr("x", innerW)
      .attr("y", innerH + 64)
      .attr("text-anchor", "end")
      .text("días de antelación · reservas por tramo");

    // bandas de interacción
    LEAD_ORDER.forEach((bin, i) => {
      const prev = i === 0 ? x(bin) - 40 : (x(LEAD_ORDER[i - 1]) + x(bin)) / 2;
      const next = i === LEAD_ORDER.length - 1 ? x(bin) + 40 : (x(bin) + x(LEAD_ORDER[i + 1])) / 2;
      const dTotal = total.find((z) => z.lead_bin === bin);
      const dCity = byHotel.find((z) => z.hotel === "City Hotel" && z.lead_bin === bin);
      const dResort = byHotel.find((z) => z.hotel === "Resort Hotel" && z.lead_bin === bin);

      g.append("rect")
        .attr("class", "hit")
        .attr("x", prev)
        .attr("y", 0)
        .attr("width", next - prev)
        .attr("height", innerH)
        .on("mousemove", (event) =>
          showTip(
            `<strong>${LEAD_LABEL[bin]} días</strong>` +
              row("Total", `${fmtPct(dTotal.tasa)} · ${fmtNum(dTotal.n)} res.`) +
              row("City Hotel", dCity ? fmtPct(dCity.tasa) : "—") +
              row("Resort Hotel", dResort ? fmtPct(dResort.tasa) : "—"),
            event
          )
        )
        .on("mouseleave", hideTip);
    });
  }

  // =========================================================================
  // 3 · BURBUJAS: VOLUMEN, TASA Y CANCELACIONES
  // =========================================================================
  function drawBubbles() {
    const host = clearChart("chart-bubbles");
    if (!host) return;

    const data = DATA.segments[T()].slice();
    const W = 900;
    const H = 510;
    const m = { top: 40, right: 160, bottom: 64, left: 64 };
    const innerW = W - m.left - m.right;
    const innerH = H - m.top - m.bottom;

    const svg = svgBase(host, W, H);
    const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

    const x = d3.scaleLog().domain([50, 80000]).range([0, innerW]);
    const y = d3.scaleLinear().domain([0, 0.7]).range([innerH, 0]);
    const maxCanc = d3.max(data, (d) => d.canceladas) || 1;
    const r = d3.scaleSqrt().domain([0, maxCanc]).range([3, 34]);

    // rejilla
    y.ticks(4).forEach((t) => {
      g.append("line")
        .attr("class", "grid")
        .attr("x1", 0)
        .attr("x2", innerW)
        .attr("y1", y(t))
        .attr("y2", y(t));
    });
    [100, 1000, 10000, 50000].forEach((t) => {
      g.append("line")
        .attr("class", "grid")
        .attr("x1", x(t))
        .attr("x2", x(t))
        .attr("y1", 0)
        .attr("y2", innerH);
    });

    const xAxis = g
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${innerH})`)
      .call(
        d3
          .axisBottom(x)
          .tickValues([100, 1000, 10000, 50000])
          .tickFormat((d) => fmtNum(d))
          .tickSize(4)
      );
    xAxis.select(".domain").remove();

    const yAxis = g
      .append("g")
      .attr("class", "axis")
      .call(d3.axisLeft(y).ticks(4).tickFormat((d) => fmtPct0(d)).tickSize(4));
    yAxis.select(".domain").remove();

    // etiquetas de ejes
    g.append("text")
      .attr("class", "sub")
      .attr("x", innerW)
      .attr("y", innerH + 44)
      .attr("text-anchor", "end")
      .text("reservas · escala logarítmica");
    g.append("text")
      .attr("class", "sub")
      .attr("transform", `translate(-46,0) rotate(-90)`)
      .attr("x", 0)
      .attr("y", 0)
      .attr("text-anchor", "end")
      .text("tasa de cancelación");

    // posición de etiquetas por canal
    const labelPos = {
      "Online TA": (d) => ({ dx: 0, dy: -r(d.canceladas) - 11, anchor: "middle" }),
      Groups: (d) => ({ dx: 0, dy: -r(d.canceladas) - 9, anchor: "middle" }),
      "Offline TA/TO": (d) => ({ dx: 0, dy: r(d.canceladas) + 16, anchor: "middle" }),
      Direct: (d) => ({ dx: 0, dy: -r(d.canceladas) - 9, anchor: "middle" }),
      Corporate: (d) => ({ dx: -r(d.canceladas) - 9, dy: 4, anchor: "end" }),
      Complementary: (d) => ({ dx: 0, dy: r(d.canceladas) + 15, anchor: "middle" }),
      Aviation: (d) => ({ dx: r(d.canceladas) + 8, dy: 4, anchor: "start" })
    };
    const fallbackPos = (d) => ({ dx: 0, dy: -r(d.canceladas) - 9, anchor: "middle" });

    const gBubbles = g.append("g");

    const bubbles = gBubbles
      .selectAll("circle")
      .data(data, (d) => d.market_segment)
      .join("circle")
      .attr("cx", (d) => x(d.n))
      .attr("cy", (d) => y(d.tasa))
      .attr("r", 0)
      .attr("fill", (d) => SEGMENT_COLOR(d.market_segment))
      .attr("fill-opacity", (d) =>
        d.market_segment === "Online TA" || d.market_segment === "Groups" ? 0.9 : 0.55
      )
      .attr("stroke", (d) =>
        d.market_segment === "Online TA" || d.market_segment === "Groups" ? COLORS.ink : "none"
      )
      .attr("stroke-width", 0.8)
      .style("cursor", "default");

    bubbles
      .transition()
      .duration(750)
      .ease(d3.easeCubicOut)
      .attr("r", (d) => r(d.canceladas));

    bubbles
      .on("mousemove", (event, d) =>
        showTip(
          `<strong>${d.market_segment}</strong>` +
            row("Reservas", fmtNum(d.n)) +
            row("Canceladas", fmtNum(d.canceladas)) +
            row("Tasa", fmtPct(d.tasa)) +
            row("Cuota de cancelaciones", fmtPct(d.cuota)),
          event
        )
      )
      .on("mouseleave", hideTip);

    gBubbles
      .selectAll("text")
      .data(data, (d) => d.market_segment)
      .join("text")
      .attr("class", "label")
      .attr("x", (d) => {
        const p = (labelPos[d.market_segment] || fallbackPos)(d);
        return x(d.n) + p.dx;
      })
      .attr("y", (d) => {
        const p = (labelPos[d.market_segment] || fallbackPos)(d);
        return y(d.tasa) + p.dy;
      })
      .attr("text-anchor", (d) => (labelPos[d.market_segment] || fallbackPos)(d).anchor)
      .style("font-weight", (d) =>
        d.market_segment === "Online TA" || d.market_segment === "Groups" ? 600 : 400
      )
      .style("paint-order", "stroke")
      .style("stroke", "#fbf8f2")
      .style("stroke-width", "3px")
      .style("stroke-linejoin", "round")
      .text((d) => d.market_segment);
  }

  // =========================================================================
  // 4 · SOLICITUDES ESPECIALES
  // =========================================================================
  function drawRequests() {
    const host = clearChart("chart-requests");
    if (!host) return;

    const data = DATA.requests[T()];
    const overall = DATA.kpis[T()].tasa;

    const W = 900;
    const H = 390;
    const m = { top: 36, right: 40, bottom: 66, left: 58 };
    const innerW = W - m.left - m.right;
    const innerH = H - m.top - m.bottom;

    const svg = svgBase(host, W, H);
    const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

    const x = d3
      .scalePoint()
      .domain(data.map((d) => String(d.peticiones)))
      .range([0, innerW]);
    const y = d3.scaleLinear().domain([0, 0.55]).range([innerH, 0]);
    const r = d3.scaleSqrt().domain([0, d3.max(data, (d) => d.n)]).range([4, 13]);

    y.ticks(4).forEach((t) => {
      g.append("line")
        .attr("class", "grid")
        .attr("x1", 0)
        .attr("x2", innerW)
        .attr("y1", y(t))
        .attr("y2", y(t));
    });
    const yAxis = g
      .append("g")
      .attr("class", "axis")
      .call(d3.axisLeft(y).ticks(4).tickFormat((d) => fmtPct0(d)).tickSize(4));
    yAxis.select(".domain").remove();

    // media de referencia
    g.append("line")
      .attr("x1", 0)
      .attr("x2", innerW)
      .attr("y1", y(overall))
      .attr("y2", y(overall))
      .attr("stroke", COLORS.muted)
      .attr("stroke-dasharray", "4 4")
      .attr("stroke-width", 1);
    g.append("text")
      .attr("class", "annot")
      .attr("x", innerW)
      .attr("y", y(overall) - 7)
      .attr("text-anchor", "end")
      .text(`media ${fmtPct(overall)}`);

    // línea de tendencia
    g.append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", COLORS.accent)
      .attr("stroke-width", 2)
      .attr("opacity", 0.45)
      .attr(
        "d",
        d3
          .line()
          .x((d) => x(String(d.peticiones)))
          .y((d) => y(d.tasa))
          .curve(d3.curveMonotoneX)
      );

    g.selectAll("line.stem")
      .data(data)
      .join("line")
      .attr("class", "stem")
      .attr("x1", (d) => x(String(d.peticiones)))
      .attr("x2", (d) => x(String(d.peticiones)))
      .attr("y1", innerH)
      .attr("y2", (d) => y(d.tasa))
      .attr("stroke", COLORS.accent)
      .attr("stroke-width", 1.2)
      .attr("opacity", 0.55);

    g.selectAll("circle")
      .data(data)
      .join("circle")
      .attr("cx", (d) => x(String(d.peticiones)))
      .attr("cy", (d) => y(d.tasa))
      .attr("r", (d) => r(d.n))
      .attr("fill", COLORS.accent)
      .attr("fill-opacity", 0.82)
      .attr("stroke", "#fbf8f2")
      .attr("stroke-width", 2)
      .style("cursor", "default")
      .on("mousemove", (event, d) =>
        showTip(
          `<strong>${d.peticiones === 5 ? "5 o más" : d.peticiones} solicitud${d.peticiones === 1 ? "" : "es"}</strong>` +
            row("Tasa de cancelación", fmtPct(d.tasa)) +
            row("Reservas", fmtNum(d.n)) +
            row("Canceladas", fmtNum(d.canceladas)),
          event
        )
      )
      .on("mouseleave", hideTip);

    // valores
    g.selectAll("text.value")
      .data(data)
      .join("text")
      .attr("class", "value")
      .attr("x", (d) => x(String(d.peticiones)))
      .attr("y", (d) => y(d.tasa) - r(d.n) - 8)
      .attr("text-anchor", "middle")
      .text((d) => fmtPct(d.tasa));

    // eje x
    data.forEach((d) => {
      g.append("text")
        .attr("class", "axis")
        .attr("x", x(String(d.peticiones)))
        .attr("y", innerH + 24)
        .attr("text-anchor", "middle")
        .style("font-size", "11px")
        .style("fill", COLORS.muted)
        .text(d.peticiones === 5 ? "5+" : String(d.peticiones));
      g.append("text")
        .attr("class", "sub")
        .attr("x", x(String(d.peticiones)))
        .attr("y", innerH + 42)
        .attr("text-anchor", "middle")
        .text(fmtNum(d.n));
    });
    g.append("text")
      .attr("class", "sub")
      .attr("x", innerW)
      .attr("y", innerH + 62)
      .attr("text-anchor", "end")
      .text("solicitudes especiales · reservas por grupo");
  }

  // =========================================================================
  // 5 · DEPÓSITO
  // =========================================================================
  function drawDeposit() {
    const host = clearChart("chart-deposit");
    if (!host) return;

    const order = ["Non Refund", "No Deposit", "Refundable"];
    const data = DATA.deposit[T()]
      .slice()
      .sort((a, b) => order.indexOf(a.deposit_type) - order.indexOf(b.deposit_type));

    const label = {
      "Non Refund": "No reembolsable",
      "No Deposit": "Sin depósito",
      Refundable: "Reembolsable"
    };

    const W = 900;
    const m = { top: 26, right: 160, bottom: 54, left: 190 };
    const rowH = 70;
    const H = m.top + data.length * rowH + m.bottom;
    const innerW = W - m.left - m.right;

    const svg = svgBase(host, W, H);
    const defs = svg.append("defs");
    const pattern = defs
      .append("pattern")
      .attr("id", "hatchMyth")
      .attr("width", 7)
      .attr("height", 7)
      .attr("patternTransform", "rotate(45)")
      .attr("patternUnits", "userSpaceOnUse");
    pattern.append("rect").attr("width", 7).attr("height", 7).attr("fill", COLORS.accent);
    pattern
      .append("line")
      .attr("x1", 0)
      .attr("y1", 0)
      .attr("x2", 0)
      .attr("y2", 7)
      .attr("stroke", "#f6e3dc")
      .attr("stroke-width", 3);

    const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);
    const x = d3.scaleLinear().domain([0, 1]).range([0, innerW]);

    [0, 0.25, 0.5, 0.75, 1].forEach((t) => {
      g.append("line")
        .attr("class", "grid")
        .attr("x1", x(t))
        .attr("x2", x(t))
        .attr("y1", 0)
        .attr("y2", data.length * rowH - 12);
    });

    data.forEach((d, i) => {
      const y = i * rowH;
      const isMyth = d.deposit_type === "Non Refund";
      const gRow = g.append("g").attr("transform", `translate(0,${y})`);

      gRow
        .append("text")
        .attr("class", "label")
        .attr("x", -14)
        .attr("y", 24)
        .attr("text-anchor", "end")
        .style("font-weight", isMyth ? 600 : 400)
        .text(label[d.deposit_type]);

      gRow
        .append("rect")
        .attr("class", "bar-track")
        .attr("x", 0)
        .attr("y", 8)
        .attr("width", innerW)
        .attr("height", 28)
        .attr("rx", 3);

      const bar = gRow
        .append("rect")
        .attr("x", 0)
        .attr("y", 8)
        .attr("height", 28)
        .attr("rx", 3)
        .attr("fill", isMyth ? "url(#hatchMyth)" : d.deposit_type === "No Deposit" ? COLORS.teal : COLORS.lineStrong)
        .attr("width", 0);
      bar
        .transition()
        .duration(720)
        .ease(d3.easeCubicOut)
        .attr("width", Math.max(1.5, x(d.tasa)));

      gRow
        .append("text")
        .attr("class", "value")
        .attr("x", Math.max(1.5, x(d.tasa)) + 12)
        .attr("y", 28)
        .text(fmtPct(d.tasa));
      gRow
        .append("text")
        .attr("class", "sub")
        .attr("x", Math.max(1.5, x(d.tasa)) + 12)
        .attr("y", 43)
        .text(`${fmtNum(d.n)} reservas`);

      gRow
        .append("rect")
        .attr("class", "hit")
        .attr("x", -m.left)
        .attr("y", 0)
        .attr("width", innerW + m.left)
        .attr("height", rowH)
        .on("mousemove", (event) =>
          showTip(
            `<strong>${label[d.deposit_type]}</strong>` +
              row("Tasa de cancelación", fmtPct(d.tasa)) +
              row("Reservas", fmtNum(d.n)) +
              row("Canceladas", fmtNum(d.canceladas)) +
              (isMyth ? row("Aviso", "valor no causal") : ""),
            event
          )
        )
        .on("mouseleave", hideTip);
    });

    // eje inferior
    g.append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${data.length * rowH - 12})`)
      .call(
        d3
          .axisBottom(x)
          .ticks(4)
          .tickFormat((d) => fmtPct0(d))
          .tickSize(4)
      )
      .select(".domain")
      .remove();
  }

  // =========================================================================
  // 6 · EXPLORADOR
  // =========================================================================
  function initExplorer() {
    const selSeg = document.getElementById("sel-segment");
    const selLead = document.getElementById("sel-lead");
    if (!selSeg || !selLead) return;

    selSeg.innerHTML = SEGMENT_ORDER.map(
      (s) => `<option value="${s}">${s}</option>`
    ).join("");
    selLead.innerHTML = LEAD_ORDER.map(
      (b) => `<option value="${b}">${LEAD_LABEL[b]} días</option>`
    ).join("");

    selSeg.value = "Online TA";
    selLead.value = "31-90";
    selSeg.addEventListener("change", updateExplorer);
    selLead.addEventListener("change", updateExplorer);
  }

  function updateExplorer() {
    const selSeg = document.getElementById("sel-segment");
    const selLead = document.getElementById("sel-lead");
    if (!selSeg || !selLead) return;

    const seg = selSeg.value;
    const lead = selLead.value;
    const rows = DATA.matrix[T()];
    const d = rows.find((r) => r.market_segment === seg && r.lead_bin === lead);

    const rateEl = document.getElementById("explorer-rate");
    const barEl = document.getElementById("explorer-bar");
    const detailEl = document.getElementById("explorer-detail");

    if (!d) {
      rateEl.textContent = "—";
      barEl.style.width = "0%";
      detailEl.textContent =
        "No hay suficientes reservas en esta combinación (menos de 30) para estimar una tasa fiable.";
      return;
    }

    rateEl.textContent = fmtPct(d.tasa);
    barEl.style.width = Math.min(100, d.tasa * 100) + "%";
    detailEl.innerHTML =
      `${fmtNum(d.n)} reservas · ${fmtNum(d.canceladas)} canceladas · ` +
      `${fmtPct(d.cuota)} de todas las cancelaciones del conjunto.`;
  }

  // =========================================================================
  // 7 · TEXTOS Y NÚMEROS QUE CAMBIAN CON EL TRATAMIENTO
  // =========================================================================
  function updateStatics() {
    const t = T();
    const k = DATA.kpis[t];

    d3.select('[data-kpi="tasa"]').text(fmtPct(k.tasa));
    d3.select('[data-kpi="canceladas"]').text(fmtNum(k.canceladas));

    const note = document.getElementById("hero-note");
    if (note) {
      note.innerHTML =
        t === "full"
          ? `Cifra calculada sobre las ${fmtNum(k.n)} filas publicadas. Al eliminar ${fmtNum(k.duplicadas)} duplicados exactos, la tasa baja al ${fmtPct(k.tasa_unica)}. La historia explica por qué esa diferencia importa.`
          : `Vista sin duplicados: ${fmtNum(k.n)} reservas y ${fmtNum(k.canceladas)} cancelaciones (${fmtPct(k.tasa)}). Con las filas publicadas, la tasa sería del ${fmtPct(DATA.kpis.full.tasa)}. Las conclusiones se comprueban en ambas versiones.`;
    }

    const hotels = DATA.hotels[t];
    hotels.forEach((h) => {
      const sel = `[data-hotel-rate="${h.hotel}"]`;
      d3.select(sel).text(fmtPct(h.tasa));
      d3.select(`[data-hotel-bar="${h.hotel}"]`).style("width", h.tasa * 100 + "%");
      d3.select(`[data-hotel-n="${h.hotel}"]`).text(fmtNum(h.n));
      d3.select(`[data-hotel-adr="${h.hotel}"]`).text(locale.format(",.0f")(h.adr_medio) + " €");
    });

    const dep = DATA.deposit[t].find((d) => d.deposit_type === "Non Refund");
    const depNote = document.getElementById("deposit-note");
    if (depNote && dep) {
      depNote.textContent =
        `Depósito no reembolsable: ${fmtNum(dep.n)} reservas, ${fmtNum(dep.canceladas)} canceladas. ` +
        (t === "full"
          ? "En la vista sin duplicados la tasa sigue siendo del 94,7 %, pero solo quedan 1.038 reservas."
          : "La tasa apenas cambia, pero el volumen se desploma: la mayor parte de estos registros eran duplicados.");
    }

    updateExplorer();
  }

  function updateAll() {
    updateStatics();
    drawSegments();
    drawLead();
    drawBubbles();
    drawRequests();
    drawDeposit();
  }

  // =========================================================================
  // 8 · INTERFAZ
  // =========================================================================
  function initToggle() {
    const buttons = document.querySelectorAll(".toggle__btn");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.treatment === state.treatment) return;
        state.treatment = btn.dataset.treatment;
        buttons.forEach((b) => {
          const active = b.dataset.treatment === state.treatment;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        updateAll();
      });
    });
  }

  function initScrollUI() {
    const bar = document.getElementById("progress-bar");
    const topbar = document.querySelector(".topbar");
    function onScroll() {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      if (bar) bar.style.width = Math.min(100, Math.max(0, p * 100)) + "%";
      if (topbar) topbar.classList.toggle("is-scrolled", window.scrollY > 8);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initReveal() {
    const targets = document.querySelectorAll(".section, .figure, .callout, .hotel-compare");
    targets.forEach((el) => el.classList.add("reveal"));
    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );
    targets.forEach((el) => io.observe(el));
  }

  // =========================================================================
  // Arranque
  // =========================================================================
  function init() {
    initToggle();
    initExplorer();
    initScrollUI();
    initReveal();
    updateAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
